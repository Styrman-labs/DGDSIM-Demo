import type { Vec3, ThrowConfig, SimParams, SimulationResult, ThrowType } from './types';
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

type State = { p: Vec3; v: Vec3; n: Vec3; spin: number };

const add = (a: Vec3, b: Vec3, k: number): Vec3 => ({
  x: a.x + b.x * k,
  y: a.y + b.y * k,
  z: a.z + b.z * k,
});
const scale = (a: Vec3, k: number): Vec3 => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const length = (a: Vec3) => Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
const unit = (a: Vec3) => scale(a, 1 / Math.max(1e-10, length(a)));
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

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

/** Integrate in aim-relative coordinates and return the path in fixed course
 * coordinates. Heading is clockwise from the tee-to-basket line, in degrees. */
export function simulate(
  config: ThrowConfig,
  params: SimParams,
  throwHeadingDeg = 0,
): SimulationResult {
  const { coeffs, massKg, rho, wind, groundElevationM: ground } = params;
  const radius = params.radiusM ?? DISC_RADIUS_M;
  const inertia = params.inertiaKgM2 ?? momentOfInertia(massKg, radius);
  const { headwind, crosswind } = decomposeWind(wind, throwHeadingDeg);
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
  let state = release(config, radius);
  const points = [toCourse(state.p)],
    normals = [toCourse(state.n)],
    spinRadPerSec = [state.spin];
  let maxHeightM = state.p.z,
    time = 0;
  let clearance = state.p.z - elevation(points[0]!);
  for (let i = 0; i < MAX_SIM_ITERATIONS; i++) {
    const next = rk4(state, time, SIM_DT_S, derivative);
    const nextPoint = toCourse(next.p);
    const gap = nextPoint.z - elevation(nextPoint);
    const contact = gap <= 0;
    // Refine only the crossing step. The final sample may be fractional and
    // must use the same time for position, disc attitude and spin.
    if (contact) {
      let lo = 0,
        hi = SIM_DT_S;
      let dt = hi * Math.max(0, clearance / Math.max(1e-12, clearance - gap));
      for (let j = 0; j < 12; j++) {
        const sample = rk4(state, time, dt, derivative);
        const point = toCourse(sample.p);
        const above = point.z - elevation(point);
        if (Math.abs(above) < 1e-6) break;
        if (above > 0) lo = dt;
        else hi = dt;
        dt = (lo + hi) / 2;
      }
      state = rk4(state, time, dt, derivative);
      state.p.z = elevation(toCourse(state.p));
      time += dt;
    } else {
      state = next;
      clearance = gap;
      time += SIM_DT_S;
    }
    points.push(contact ? toCourse(state.p) : nextPoint);
    normals.push(toCourse(state.n));
    spinRadPerSec.push(state.spin);
    maxHeightM = Math.max(maxHeightM, state.p.z);
    if (contact) break;
  }
  return {
    points,
    normals,
    spinRadPerSec,
    maxHeightM,
    hangTimeS: time,
    totalDistanceM: Math.hypot(state.p.x, state.p.y),
    lateralDriftM: state.p.y,
    landingPoint: points[points.length - 1]!,
  };
}
