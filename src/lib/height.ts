import type { ThrowType } from '../physics/types';
import type { Preferences } from './preferences';
import { releaseFor } from './release';

// Shared by the animated skeleton and the WebGL-free simulator. Distances
// are metres. The standing rig is 1.77 m from the sole to the crown.
export const athlete = {
  pelvis: 0.935,
  neck: 0.592,
  crown: 0.244,
  shoulder: 0.485,
  plantDrop: 0.065,
  leanRad: 0.12,
} as const;
export const TEE_SURFACE = 0.12;
export type Footwork = ReturnType<typeof releaseFor>['style'];

/** Vertical target of the held disc in the release pose. These are animation
 * choices, not measurements of a player's technique. The solver's origin
 * is the fairway, so add the raised pad once. */
export function handHeightM(type: ThrowType, style: Footwork) {
  const shoulder =
    athlete.pelvis - athlete.plantDrop + athlete.shoulder * Math.cos(athlete.leanRad);
  const drop = type.endsWith('FH') ? 0.38 : 0.26;
  const shorterReach = style === 'standstill' ? 0.05 : style === 'step' ? 0.025 : 0;
  return TEE_SURFACE + shoulder - drop + shorterReach;
}

export function releaseHeightFor(p: Preferences): number {
  return p.autoHeight ? handHeightM(p.throwType, releaseFor(p).style) : p.releaseHeightM;
}
