import { trees } from './environment/trees';
import { LAKE_LEVEL_M, terrainHeight } from './environment/terrainShape';
import { limits } from '@/lib/preferences';

export const TEE_X = -75;
export const BASKET_X = 75;
export const HOLE_M = BASKET_X - TEE_X;

/** The renderer uses world X, but simulation points start at the tee. */
export function surfaceHeightM(x: number, y: number) {
  return Math.max(LAKE_LEVEL_M, terrainHeight(TEE_X + x, y));
}

export function landingSurface(point: { x: number; y: number }) {
  return surfaceHeightM(point.x, point.y) === LAKE_LEVEL_M ? 'Water' : 'Ground';
}

/** Course axes in metres from the tee. Positive Y is right, independent of grip. */
export function aimAt(x: number, y: number) {
  if (x <= 0) return null;
  const [min, max] = limits.aimDeg;
  return Math.max(min, Math.min(max, Math.round((Math.atan2(y, x) * 1800) / Math.PI) / 10));
}

export function basketMiss(point: { x: number; y: number }) {
  const long = point.x - HOLE_M;
  const right = point.y;
  const describe = (m: number, negative: string, positive: string) =>
    Math.abs(m) < 0.05 ? '' : Math.abs(m).toFixed(1) + ' m ' + (m < 0 ? negative : positive);
  const offsets = [describe(long, 'short', 'long'), describe(right, 'left', 'right')];
  return {
    distance: Math.hypot(long, right),
    description: offsets.filter(Boolean).join(' · ') || 'At the pin',
  };
}

// The rendered trunks are tapered hexagonal cylinders. Use an average
// collision radius and the same top height, excluding leaf clusters.
export const courseContact = {
  isWater: (x: number, y: number) => landingSurface({ x, y }) === 'Water',
  trees: trees.map(({ x, z, h }) => ({
    x: x - TEE_X,
    y: z,
    radius: h * 0.014 * 0.78,
    height: h * 0.715 - 0.13,
  })),
};
