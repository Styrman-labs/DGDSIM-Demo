import { clamp, fbm2, smoothstep } from './noise';

export const LAKE_LEVEL_M = -0.52;
export const CORRIDOR_HALF_WIDTH = 16;
// A dry headland with a level building pad, an approach to the front steps
// and a feathered bank. Shared by terrain, vegetation, camera and solver.
export const cabin = { x: -36, z: -24, y: 0.94, yaw: -1.02 };
export const yardRadius = (x: number, z: number) => Math.hypot(x - cabin.x, z - cabin.z);
export function terrainHeight(x: number, z: number) {
  // The simulator's origin and landing plane must remain level.
  const edge = Math.max(Math.abs(z) - CORRIDOR_HALF_WIDTH, x - 105, -95 - x);
  if (edge <= 0) return 0;
  const n = fbm2(x * 0.017, z * 0.017, 8, 4);
  const ridge = fbm2(x * 0.057, z * 0.057, 22, 3);
  const cove = smoothstep(0, 9, -z - 16) * (1 - smoothstep(56, 100, Math.abs(x + 22)));
  const wild =
    smoothstep(0, 28, edge) * (2 + 10 * n + 2 * ridge) +
    smoothstep(0, 4, edge) * (0.8 * ridge - 0.24) -
    cove * (2 + smoothstep(0, 24, edge) * 13) -
    smoothstep(140, 179, Math.hypot(x, z)) * 18;
  const yard = (1 - smoothstep(8.5, 17, yardRadius(x, z))) * smoothstep(0, 1.9, edge);
  return wild + (cabin.y * smoothstep(0, 2.9, edge) - wild) * yard;
}

// The trail leaves the steps and bends back towards the tee along the bank.
// Also used to keep rocks, grasses and trees off the path.
export function trailDistance(x: number, z: number) {
  const t = clamp((-x - 39.5) / 35.5, 0, 1);
  const mid = -21.85 + 18.9 * t + 1.9 * Math.sin(t * Math.PI);
  const trail = Math.hypot(x + 39.5 + 35.5 * t, z - mid);
  if (x > -73 || z < -5 || z > 1) return trail;
  // Join the near corner of the tee instead of stopping in the rough.
  const dx = x + 75,
    dz = z + 2.95;
  const along = clamp((-2.32 * dx + 2.18 * dz) / (2.32 ** 2 + 2.18 ** 2), 0, 1);
  return Math.min(trail, Math.hypot(dx + 2.32 * along, dz - 2.18 * along));
}
