import { Vector3, MathUtils } from 'three';
import type { ThrowType } from '@/physics/types';

type PoseKey = { readonly t: number; readonly dir: [number, number, number]; readonly elbow: number };
const BH_KEYS: PoseKey[] = [
  { t: 0.0, dir: [0.62, -0.34, 0.71], elbow: 1.9 }, // disc held at the chest
  { t: 0.28, dir: [-0.68, -0.16, -0.72], elbow: 1.5 }, // compact backswing
  { t: 0.5, dir: [-0.92, -0.08, 0.38], elbow: 1.0 }, // elbow leads, disc trails
  { t: 0.72, dir: [0.1, 0.04, 0.99], elbow: 0.5 }, // whipping past the front
  { t: 0.85, dir: [0.9, 0.16, 0.4], elbow: 0.12 }, // release: arm extended
  { t: 1.0, dir: [0.8, 0.34, -0.5], elbow: 0.35 }, // follow through across
];

const FH_KEYS: PoseKey[] = [
  { t: 0.0, dir: [-0.66, -0.28, -0.69], elbow: 1.6 }, // arm trailing ~45deg behind
  { t: 0.45, dir: [-0.3, -0.1, 0.95], elbow: 1.05 }, // elbow pivots, disc hugs the body
  { t: 0.75, dir: [0.42, 0.02, 0.91], elbow: 0.35 }, // extending downrange
  { t: 0.88, dir: [0.74, 0.1, 0.67], elbow: 0.15 }, // release
  { t: 1.0, dir: [0.85, 0.26, 0.47], elbow: 0.3 },
];


const BACKHAND = { yaw: 0, torsoFrom: 0.3, torsoTo: -0.34, headYaw: 0.55, keys: BH_KEYS };
const FOREHAND = { yaw: Math.PI / 4, torsoFrom: 0.16, torsoTo: -0.2, headYaw: 0.25, keys: FH_KEYS };
export const STANCES = { RHBH: BACKHAND, LHBH: BACKHAND, RHFH: FOREHAND, LHFH: FOREHAND } satisfies Record<ThrowType, typeof BACKHAND>;

/** Mirror the whole rig across the flight line, including its stance and head. */
export function throwerMirror(type: ThrowType): 1 | -1 {
  return type === 'LHBH' || type === 'LHFH' ? -1 : 1;
}

/** Write into the frame's scratch vector; no per-frame vector allocation. */
export function samplePose(type: ThrowType, t: number, direction: Vector3): number {
  const keys = STANCES[type].keys;
  let a = keys[0];
  if (!a) return 0;
  for (const b of keys) {
    if (b === a) continue;
    if (t <= b.t) {
      const u = MathUtils.smoothstep(t, a.t, b.t);
      direction.set(
        MathUtils.lerp(a.dir[0], b.dir[0], u),
        MathUtils.lerp(a.dir[1], b.dir[1], u),
        MathUtils.lerp(a.dir[2], b.dir[2], u),
      ).normalize();
      return MathUtils.lerp(a.elbow, b.elbow, u);
    }
    a = b;
  }
  direction.set(...a.dir).normalize();
  return a.elbow;
}
