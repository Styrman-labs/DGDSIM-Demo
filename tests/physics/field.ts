import { getAeroCoefficients, simulate, type AeroCoefficients } from '../../src/physics';

// Giljarhus et al., Table 1, plus the authors' launch setup and overhead tracks.
// One-second observations in the fixed field axes, sign flipped to right-positive.
// Use only the first four seconds so sliding/landing cannot inflate the score.
// See docs/flight-model.md for attribution, assumptions and sources of error.
export const tracks = [
  {
    id: 1,
    launch: 15.5,
    hyzer: 21.8,
    nose: 0,
    speed: 24.7,
    spin: 138,
    aim: 31.6,
    endX: 89.7,
    xy: [
      [18.82, 10.11],
      [37.03, 16.95],
      [54.06, 20.1],
      [69.64, 18.79],
    ],
  },
  {
    id: 6,
    launch: 12.3,
    hyzer: 14.7,
    nose: 0.8,
    speed: 24.2,
    spin: 128.5,
    aim: 9.6,
    endX: 87.0,
    xy: [
      [20.95, 3.266],
      [39.99, 4.677],
      [56.97, 3.262],
      [71.81, -1.775],
    ],
  },
  {
    id: 15,
    launch: 5.2,
    hyzer: -0.7,
    nose: 0,
    speed: 24.5,
    spin: 147.7,
    aim: -8,
    endX: 106.6,
    xy: [
      [22.66, -2.838],
      [43.7, -4.139],
      [62.38, -3.875],
      [78.56, -3.199],
    ],
  },
] as const;

export const generic = getAeroCoefficients(
  { speed: 11, glide: 5, turn: -1, fade: 3 },
  { weightG: 175, wornIn: false, pronouncedDome: false, plasticType: 'TPU' },
);

// Effective coefficients fitted to *these* throws. Do not treat this fit as
// independent validation, or apply it to every disc with the same ratings.
export const fitted: AeroCoefficients = {
  CL0: 0.166,
  CL_alpha: 2.21,
  CD0: 0.0407,
  CD_alpha: 1.77,
  CM0: -0.01735,
  CM_alpha: 0.294,
};

export function replay(t: (typeof tracks)[number], coeffs: AeroCoefficients) {
  const d = Math.PI / 180;
  return simulate(
    {
      velocity: t.speed,
      launchAngleRad: t.launch * d,
      hyzerRad: t.hyzer * d,
      noseAngleRad: t.nose * d,
      throwHeightM: 1.5,
      spinRpm: (t.spin * 30) / Math.PI,
      spinMultiplier: 1,
      throwType: 'RHBH',
      wobble: 0,
    },
    {
      coeffs,
      massKg: 0.175,
      radiusM: 0.1055,
      inertiaKgM2: 0.001306,
      rho: 1.225,
      wind: { speedMps: 4.8, headingDeg: 180, gustFactor: 0 },
      groundElevationM: 0,
    },
    t.aim,
  );
}
