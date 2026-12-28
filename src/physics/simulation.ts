import type {
  Vec3,
  ThrowConfig,
  SimParams,
  SimulationResult,
  ThrowType,
  MotionState as State,
} from './types';
import { createContact } from './contact';
import { add, scale, unit, dot, cross } from './vector';
import { polar } from './coefficients';
import { decomposeWind } from './wind';
import {
  DISC_RADIUS_M,
  GRAVITY_MPS2,
  SIM_DT_S,
  MAX_SIM_ITERATIONS,
  SPIN_LOSS_PER_S,
  momentOfInertia,
} from './constants';

/** Local axes X forward, Y right, Z up. Spin positive clockwise from above. */
function spinSign(type: ThrowType) {
  return type === 'RHBH' || type === 'LHFH' ? 1 : -1;
}

export function estimateSpinRpm(
  velocity: number,
  type: ThrowType,
  multiplier: number,
  radius = DISC_RADIUS_M,
) {
  // TechDisc advance ratio ωR/v. An estimate for drives, not a spin constraint.
  return ((type.endsWith('BH') ? 0.5 : 0.3) * velocity * multiplier * 30) / (Math.PI * radius);
}

function release(c: ThrowConfig, radius: number): State {
  const sign = spinSign(c.throwType);
  const bank = c.hyzerRad * sign,
    nose = c.noseAngleRad,
    launch = c.launchAngleRad;
  const forward = { x: Math.cos(launch), y: 0, z: Math.sin(launch) };
  // Bank about the velocity, then tilt the leading edge. This keeps
  // -asin(n·forward) equal to the specified nose angle at any hyzer.
  const up = { x: -forward.z * Math.cos(bank), y: -Math.sin(bank), z: forward.x * Math.cos(bank) };
  const rpm = c.spinRpm ?? estimateSpinRpm(c.velocity, c.throwType, c.spinMultiplier, radius);
  return {
    p: { x: 0, y: 0, z: c.throwHeightM },
    v: scale(forward, c.velocity),
    n: add(scale(up, Math.cos(nose)), forward, -Math.sin(nose)),
    spin: (sign * rpm * Math.PI) / 30,
  };
}

function advance(s: State, k: State, dt: number): State {
  return {
    p: add(s.p, k.p, dt),
    v: add(s.v, k.v, dt),
    n: unit(add(s.n, k.n, dt)),
    spin: s.spin + k.spin * dt,
  };
}

function rk4(s: State, t: number, dt: number, derivative: (s: State, t: number) => State) {
  const a = derivative(s, t);
  const b = derivative(advance(s, a, dt / 2), t + dt / 2);
  const c = derivative(advance(s, b, dt / 2), t + dt / 2);
  const d = derivative(advance(s, c, dt), t + dt);
  const sum = (k: 'p' | 'v' | 'n') => add(add(add(a[k], b[k], 2), c[k], 2), d[k], 1);
  return advance(
    s,
    {
      p: sum('p'),
      v: sum('v'),
      n: sum('n'),
      spin: a.spin + 2 * b.spin + 2 * c.spin + d.spin,
    },
    dt / 6,
  );
}

/** Rotate the release into fixed course coordinates and integrate there.
 * Heading is clockwise from the tee-to-basket line, in degrees. */
export function simulate(
  config: ThrowConfig,
  params: SimParams,
  throwHeadingDeg = 0,
): SimulationResult {
  const { coeffs, massKg, rho, wind, groundElevationM: ground } = params;
  const radius = params.radiusM ?? DISC_RADIUS_M;
  const inertia = params.inertiaKgM2 ?? momentOfInertia(massKg, radius);
  const { headwind, crosswind } = decomposeWind(wind, 0);
  const air = { x: -headwind, y: crosswind, z: 0 };
  const area = Math.PI * radius ** 2;

  function derivative({ v, n, spin }: State, t: number): State {
    const gust = 1 + 0.1 * wind.gustFactor * Math.sin(t * 3);
    const relative = add(v, air, -gust);
    const direction = unit(relative);
    const qArea = 0.5 * rho * dot(relative, relative) * area;
    const incidence = Math.max(-1, Math.min(1, dot(n, direction)));
    const { lift, drag, moment } = polar(coeffs, -Math.asin(incidence));
    const liftAxis = unit(add(n, direction, -incidence));
    const wobble = config.wobble * Math.exp(-t / 0.8);
    const force = add(scale(liftAxis, lift), direction, -drag - 0.015 * wobble ** 2);
    const acceleration = scale(force, qArea / massKg);
    acceleration.z -= GRAVITY_MPS2;

    // Gyroscopic precession, not angular acceleration. A positive nose-up
    // moment moves the normal left for a clockwise disc. The axis follows
    // the instantaneous relative flow, even after the flight has curved.
    const torque = qArea * 2 * radius * moment;
    const rate = Math.abs(spin) < 1 ? 0 : torque / (inertia * spin);
    return {
      p: v,
      v: acceleration,
      n: scale(unit(cross(direction, n)), rate),
      spin: -spin * (SPIN_LOSS_PER_S + 0.03 * wobble),
    };
  }

  const heading = (throwHeadingDeg * Math.PI) / 180;
  const cos = Math.cos(heading),
    sin = Math.sin(heading);
  const toCourse = ({ x, y, z }: Vec3) => ({ x: cos * x - sin * y, y: sin * x + cos * y, z });
  const elevation = (p: Vec3) => params.surfaceHeightM?.(p.x, p.y) ?? ground;
  const contact =
    params.contact &&
    createContact(params.contact, elevation, radius, inertia / (massKg * radius * radius));
  let state = release(config, radius);
  state.v = toCourse(state.v);
  state.n = toCourse(state.n);
  const points = [state.p],
    normals = [state.n],
    spinRadPerSec = [state.spin];
  let maxHeightM = state.p.z,
    time = 0;
  let done = false;
  for (let i = 0; i < MAX_SIM_ITERATIONS && !done; i++) {
    // Resolve impact within a step and consume its remainder before sampling.
    // Playback expects exactly 5 ms between all but the last two samples.
    let remaining = SIM_DT_S;
    while (remaining > 1e-12) {
      if (contact && !contact.airborne) {
        state = contact.move(state, remaining);
        time += remaining;
        done = contact.stopped;
        break;
      }
      const next = rk4(state, time, remaining, derivative);
      const gap = next.p.z - elevation(next.p);
      const trunk = contact?.sweep(state.p, next.p);
      let dt = remaining;
      if (gap <= 0) {
        const clearance = state.p.z - elevation(state.p);
        let lo = 0,
          hi = remaining;
        dt = hi * Math.max(0, clearance / Math.max(1e-12, clearance - gap));
        for (let j = 0; j < 12; j++) {
          const sample = rk4(state, time, dt, derivative);
          const above = sample.p.z - elevation(sample.p);
          if (Math.abs(above) < 1e-6) break;
          if (above > 0) lo = dt;
          else hi = dt;
          dt = (lo + hi) / 2;
        }
      }
      if (contact && trunk && trunk.fraction * remaining <= dt) {
        // Use a minimum time increment for mutually overlapping trunks.
        dt = Math.min(remaining, Math.max(1e-4, trunk.fraction * remaining));
        state = contact.deflect(rk4(state, time, dt, derivative), trunk);
      } else if (gap <= 0) {
        state = rk4(state, time, dt, derivative);
        state.p.z = elevation(state.p);
        if (contact) state = contact.impact(state, time + dt);
        done = !contact || contact.stopped;
      } else {
        state = next;
      }
      time += dt;
      remaining -= dt;
      if (done) break;
    }
    points.push(state.p);
    normals.push(state.n);
    spinRadPerSec.push(state.spin);
    maxHeightM = Math.max(maxHeightM, state.p.z);
  }
  const first = contact?.result?.firstPoint ?? state.p;
  return {
    points,
    normals,
    spinRadPerSec,
    maxHeightM,
    hangTimeS: time,
    totalDistanceM: Math.hypot(first.x, first.y),
    lateralDriftM: state.p.y * cos - state.p.x * sin,
    landingPoint: state.p,
    ...(contact?.result && { contact: contact.result }),
  };
}
