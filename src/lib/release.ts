import { diameterFor } from './mold';
import { estimateSpinRpm } from '../physics/simulation';
import type { Preferences } from './preferences';

// These are shot choices, not properties of the mold. A player can also
// drive a putter or power down a driver using the fixed-speed setting.
export function releaseFor(p: Preferences) {
  const fixed = p.releaseMode === 'fixed';
  const style = fixed ? 'manual' : p.speed < 4 ? 'standstill' : p.speed < 7 ? 'step' : 'drive';
  // Interpolate pace across editable ratings without speed jumps at class boundaries.
  const pace =
    p.speed <= 3
      ? 0.76
      : p.speed <= 5
        ? 0.76 + 0.06 * (p.speed - 3)
        : p.speed <= 8
          ? 0.88 + 0.02 * (p.speed - 5)
          : Math.min(1, 0.94 + 0.015 * (p.speed - 8));
  const velocityMps = p.velocityMps * (fixed ? 1 : pace);
  const spinMultiplier = { low: 0.75, normal: 1, high: 1.25, rpm: 1 }[p.spinLevel];
  const spinRpm =
    p.spinLevel === 'rpm'
      ? p.spinRpm
      : estimateSpinRpm(velocityMps, p.throwType, spinMultiplier, diameterFor(p) / 2000);
  return { style, velocityMps, spinMultiplier, spinRpm } as const;
}
