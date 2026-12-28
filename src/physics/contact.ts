import { GRAVITY_MPS2 as g } from './constants';
import type { ContactEnvironment, ContactResult, Vec3, MotionState as State } from './types';
import { add, scale, unit, dot, cross, length } from './vector';

type Tree = ContactEnvironment['trees'][number];
type Elevation = (p: Vec3) => number;
const gravity = { x: 0, y: 0, z: -g };
const tangent = (v: Vec3, n: Vec3) => add(v, n, -dot(v, n));

// A disc sweeps a cylinder of its own radius in plan view. Bucket trunks
// along the fairway so each integration step checks only a local subset.
function trunkSweep(trees: readonly Tree[], radius: number, elevation: Elevation) {
  const bucket = (x: number) => Math.floor(x / 4);
  const rows = new Map<number, Tree[]>();
  for (const tree of trees) {
    const reach = tree.radius + radius;
    for (let k = bucket(tree.x - reach); k <= bucket(tree.x + reach); k++) {
      if (!rows.has(k)) rows.set(k, []);
      rows.get(k)!.push(tree);
    }
  }
  return (a: Vec3, b: Vec3) => {
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < 1e-14) return;
    let hit: { fraction: number; normal: Vec3; x: number; y: number } | undefined;
    for (let k = bucket(Math.min(a.x, b.x)); k <= bucket(Math.max(a.x, b.x)); k++) {
      for (const tree of rows.get(k) ?? []) {
        const x = a.x - tree.x,
          y = a.y - tree.y;
        const r = tree.radius + radius;
        if (Math.abs(y) > r + Math.abs(dy)) continue;
        const toward = -(x * dx + y * dy);
        if (toward <= 0) continue;
        const discriminant = toward * toward - d2 * (x * x + y * y - r * r);
        if (discriminant < 0) continue;
        const f = Math.max(0, (toward - Math.sqrt(discriminant)) / d2);
        if (f > 1 || (hit && f >= hit.fraction)) continue;
        const z = a.z + f * (b.z - a.z);
        if (z > tree.height + elevation({ x: tree.x, y: tree.y, z: 0 })) continue;
        const normal = unit({ x: x + f * dx, y: y + f * dy, z: 0 });
        const outside = r + 1e-5;
        hit = {
          fraction: f,
          normal,
          x: tree.x + normal.x * outside,
          y: tree.y + normal.y * outside,
        };
      }
    }
    return hit;
  };
}

/**
 * Reduced-order contact on one grass surface. Restitution, friction and
 * alignment thresholds are estimates, with no material-specific calibration.
 * Positions use the flight solver's point-contact convention at impact.
 */
export function createContact(
  env: ContactEnvironment,
  elevation: Elevation,
  radius: number,
  inertiaRatio: number, // I / (m R²)
) {
  const sweep = trunkSweep(env.trees, radius, elevation);
  let mode: 'air' | 'roll' | 'slide' | 'rest' = 'air';
  let treeHits = 0;
  let result: ContactResult | undefined;

  function surfaceNormal(p: Vec3) {
    const h = 0.1;
    return unit({
      x: elevation({ ...p, x: p.x - h }) - elevation({ ...p, x: p.x + h }),
      y: elevation({ ...p, y: p.y - h }) - elevation({ ...p, y: p.y + h }),
      z: 2 * h,
    });
  }

  function rest(s: State, water = false) {
    mode = 'rest';
    result!.water = water;
    const p = { ...s.p, z: elevation(s.p) };
    const up = surfaceNormal(p);
    return { p, v: { x: 0, y: 0, z: 0 }, n: scale(up, dot(up, s.n) < 0 ? -1 : 1), spin: 0 };
  }

  function deflect(s: State, hit: NonNullable<ReturnType<typeof sweep>>): State {
    treeHits++;
    if (result) result.treeHits = treeHits;
    // Lose tangential speed to bark and reverse only the inward component.
    const vn = dot(s.v, hit.normal);
    const v = add(scale(tangent(s.v, hit.normal), 0.64), hit.normal, -0.29 * vn);
    const p = { x: hit.x, y: hit.y, z: s.p.z };
    p.z = Math.max(p.z, elevation(p));
    if (mode === 'roll') mode = 'slide';
    return { ...s, p, v, spin: s.spin * 0.68 };
  }

  function impact(s: State, time: number): State {
    result ??= {
      firstTimeS: time,
      firstPoint: s.p,
      treeHits,
      water: false,
      skips: 0,
      rollM: 0,
      slideM: 0,
    };
    if (env.isWater(s.p.x, s.p.y)) return rest(s, true);
    const up = surfaceNormal(s.p);
    const normalSpeed = Math.max(0, -dot(s.v, up));
    const along = tangent(s.v, up);
    const speed = length(along);
    const flatness = Math.abs(dot(s.n, up));
    const axleTrack = unit(cross(s.n, up));
    const forward = dot(along, axleTrack);

    // A steeply banked disc arriving edge-on can roll. Conserve angular
    // momentum about the rim as translation and signed spin lock together.
    // Backspin can consume most of the available speed at this transition.
    if (flatness < 0.52 && Math.abs(forward) > 0.83 * speed) {
      const rolling = (forward + inertiaRatio * radius * s.spin) / (1 + inertiaRatio);
      if (Math.abs(rolling) > 1.5) {
        mode = 'roll';
        return { ...s, v: scale(axleTrack, rolling), spin: rolling / radius };
      }
    }

    // A glancing impact retains more tangential momentum than a steep
    // landing. The reduced normal impulse starts the next aerodynamic arc.
    const incidence = normalSpeed / Math.max(0.01, length(s.v));
    const rebound = normalSpeed * 0.4 * (1 - incidence) * flatness;
    const outgoing = Math.max(0, 0.83 * speed - 0.5 * (normalSpeed + rebound));
    if (rebound > 0.55 && outgoing > 3) {
      result.skips++;
      return { ...s, v: add(scale(unit(along), outgoing), up, rebound), spin: 0.82 * s.spin };
    }
    mode = 'slide';
    if (outgoing < 0.15) return rest(s);
    return { ...s, v: scale(unit(along), outgoing), spin: 0.66 * s.spin };
  }

  function move(s: State, dt: number): State {
    const up = surfaceNormal(s.p);
    const along = tangent(s.v, up);
    const speed = length(along);
    const direction = unit(along);
    const side = cross(up, direction);
    const downhill = tangent(gravity, up);
    // A tilted roller that can no longer balance on its rim falls over.
    if (mode === 'roll' && Math.abs(dot(s.n, side)) < 0.72) mode = 'slide';
    const rolling = mode === 'roll';
    let v: Vec3, n: Vec3, spin: number;
    if (rolling) {
      // Approximate a banked wheel in quasi-steady turn. The axle follows
      // the turn, and gravity does work against both translation and spin.
      const lean = dot(s.n, up) / dot(s.n, side);
      const turn = (dot(downhill, side) - g * up.z * lean) / (1 + inertiaRatio);
      const drag = 0.13 * g * up.z + 0.005 * speed * speed;
      const acceleration = dot(downhill, direction) / (1 + inertiaRatio) - drag;
      const nextSpeed = Math.max(0, speed + acceleration * dt);
      const track = unit(add(direction, side, (turn * dt) / Math.max(1, speed)));
      v = scale(track, nextSpeed);
      const sign = Math.sign(s.spin);
      n = scale(unit(add(cross(up, track), up, lean)), sign);
      spin = (sign * nextSpeed) / radius;
      if (nextSpeed < 1.2) mode = 'slide';
    } else {
      // Kinetic friction opposes sliding and cannot reverse it in one step.
      const free = add(along, downhill, dt);
      const drag = 0.58 * g * up.z + 0.02 * speed * speed;
      v = scale(unit(free), Math.max(0, length(free) - drag * dt));
      const target = scale(up, dot(s.n, up) < 0 ? -1 : 1);
      n = unit(add(s.n, target, 12 * dt));
      spin = s.spin * Math.exp(-3.5 * dt);
    }
    const p = add(s.p, v, dt);
    // Ease from point contact to a rolling rim and back down as it falls.
    const supported = result!.rollM + (rolling ? length(v) * dt : 0);
    const lift = radius * Math.sqrt(Math.max(0, 1 - dot(n, up) ** 2));
    p.z = elevation(p) + lift * Math.min(1, supported / (4 * radius));
    let next = { p, v, n, spin };
    const trunk = sweep(s.p, p);
    if (trunk) {
      next = deflect(next, trunk);
      next.p.z = elevation(next.p) + (p.z - elevation(p));
    }
    const distance = Math.hypot(next.p.x - s.p.x, next.p.y - s.p.y);
    if (rolling) result!.rollM += distance;
    else result!.slideM += distance;
    if (env.isWater(next.p.x, next.p.y)) return rest(next, true);
    return length(next.v) < 0.15 ? rest(next) : next;
  }

  return {
    sweep,
    deflect,
    impact,
    move,
    get airborne() {
      return mode === 'air';
    },
    get stopped() {
      return mode === 'rest';
    },
    get result() {
      return result;
    },
  };
}
