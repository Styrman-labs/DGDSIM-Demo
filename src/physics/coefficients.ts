import type { FlightNumbers, AeroCoefficients, ModifierParams } from './types';

// Generic golf-disc priors. Scales from Kamaruddin (2011), table 5.6 / fig. 5.9,
// adjusted for free flight. These are NOT measured curves for named molds.
// Angles in radians throughout. See docs/flight-model.md for fits and limits.
const profiles = [
  // speed, CL0 (glide 4), dCL/dα, CD0, d²CD/dα² / 2, dCm/dα (fade 2)
  [1, 0.165, 2.52, 0.083, 1.94, 0.11],
  [3, 0.157, 2.5, 0.072, 1.85, 0.12],
  [5, 0.126, 2.41, 0.061, 1.78, 0.15],
  [8, 0.119, 2.34, 0.05, 1.75, 0.19],
  [11, 0.095, 2.5, 0.045, 1.35, 0.15],
  [14, 0.091, 2.39, 0.041, 1.32, 0.16],
] as const;

function interpolate(speed: number, column: 1 | 2 | 3 | 4 | 5) {
  const s = Math.min(14, Math.max(1, speed));
  const i = profiles.findIndex((row) => row[0] >= s);
  const a = profiles[Math.max(0, i - 1)]!,
    b = profiles[i]!;
  return i === 0 ? b[column] : a[column] + ((b[column] - a[column]) * (s - a[0])) / (b[0] - a[0]);
}

export const speedToCD0 = (speed: number) => interpolate(speed, 3);
export const glideToCL0 = (glide: number, speed: number) =>
  interpolate(speed, 1) + 0.013 * (glide - 4);
export const turnToCM0 = (turn: number, speed = 8) =>
  -0.003 + turn * 0.004 - 0.0012 * Math.max(0, Math.min(3, speed - 8));
export const fadeToCMAlpha = (fade: number, speed = 8) =>
  interpolate(speed, 5) * (0.5 + 0.25 * fade);
export const massGramsToKg = (weightG: number) => weightG / 1000;

export function getAeroCoefficients(
  { speed, glide, turn, fade }: FlightNumbers,
  { pronouncedDome, wornIn, plasticType }: ModifierParams,
  calibrated: Partial<AeroCoefficients> = {},
): AeroCoefficients {
  // Wear tends to increase turn and soften the finish. Small offsets only:
  // a material label or dome alone does not determine a disc's stability.
  const wear = wornIn ? 1 : 0;
  // The study describes the reference disc. Apply each optional setup
  // adjustment only once, after replacing coefficients with available data.
  return {
    CL0: (calibrated.CL0 ?? glideToCL0(glide, speed)) + (pronouncedDome ? 0.009 : 0),
    CL_alpha: calibrated.CL_alpha ?? interpolate(speed, 2),
    CD0: (calibrated.CD0 ?? speedToCD0(speed)) + (pronouncedDome ? 0.001 : 0),
    CD_alpha: calibrated.CD_alpha ?? interpolate(speed, 4),
    CM0:
      (calibrated.CM0 ?? turnToCM0(turn, speed)) -
      0.0025 * wear -
      (plasticType === 'TPE' ? 0.0007 : 0),
    CM_alpha: (calibrated.CM_alpha ?? fadeToCMAlpha(fade, speed)) * (1 - 0.12 * wear),
  };
}

export function getNeutralCoefficients(): AeroCoefficients {
  return getAeroCoefficients(
    { speed: 5, glide: 4, turn: 0, fade: 1 },
    { weightG: 175, wornIn: false, pronouncedDome: false, plasticType: 'TPU' },
  );
}

/** Attached-flow fit near release, blended into a separated-flow approximation
 * past 15°. Avoid runaway linear lift and moment when a disc stalls or tumbles. */
export function polar(c: AeroCoefficients, alpha: number) {
  const sin = Math.sin(alpha);
  const blend = Math.min(1, Math.max(0, (Math.abs(alpha) - Math.PI / 12) / (Math.PI / 9)));
  const attached = 1 - blend * blend * (3 - 2 * blend);
  return {
    lift: attached * (c.CL0 + c.CL_alpha * alpha) + (1 - attached) * 1.2 * sin * Math.cos(alpha),
    // Minimum drag near -3 degrees. CD0 is the value at zero incidence.
    drag:
      attached * (c.CD0 + c.CD_alpha * alpha * (alpha + 0.1)) + (1 - attached) * 1.2 * sin * sin,
    moment: attached * (c.CM0 + c.CM_alpha * alpha),
  };
}
