import { fbm2, smoothstep } from './noise';

export const LAKE_LEVEL_M = -0.52;
export const CORRIDOR_HALF_WIDTH = 16;
export function terrainHeight(x: number, z: number) {
  // The simulator's origin and landing plane must remain level.
  const edge = Math.max(Math.abs(z) - CORRIDOR_HALF_WIDTH, x - 105, -95 - x);
  if (edge <= 0) return 0;
  const n = fbm2(x * 0.017, z * 0.017, 8, 4);
  const ridge = fbm2(x * 0.057, z * 0.057, 22, 3);
  const cove = smoothstep(0, 9, -z - 16) * (1 - smoothstep(56, 100, Math.abs(x + 22)));
  return (
    smoothstep(0, 28, edge) * (2 + 10 * n + 2 * ridge) +
    smoothstep(0, 4, edge) * (0.8 * ridge - 0.24) -
    cove * (2 + smoothstep(0, 24, edge) * 13) -
    smoothstep(140, 179, Math.hypot(x, z)) * 18
  );
}
