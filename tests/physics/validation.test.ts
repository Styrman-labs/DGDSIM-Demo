import { describe, it, expect } from 'vitest';
import { simulate } from '@/physics/simulation';
import { getAeroCoefficients } from '@/physics/coefficients';
import { airDensityFromConditions } from '@/physics/atmosphere';
import type { FlightNumbers, ModifierParams, WindConfig, ThrowConfig, SimParams } from '@/physics/types';

/**
 * Behavioral validation tests: physical properties that must hold for the
 * simulator to be considered valid. These encode mirror symmetry, wind
 * direction semantics and gyroscopic sanity.
 */

function makeParams(flight: FlightNumbers, wind?: WindConfig): SimParams {
  const modifiers: ModifierParams = { weightG: 175, pronouncedDome: false, wornIn: false, plasticType: 'TPU' };
  const coeffs = getAeroCoefficients(flight, modifiers);
  const rho = airDensityFromConditions(100, 20, 0.5);
  return {
    coeffs,
    massKg: 0.175,
    rho,
    wind: wind ?? { speedMps: 0, headingDeg: 0, gustFactor: 0 },
    groundElevationM: 0,
  };
}

function makeThrow(overrides: Partial<ThrowConfig> = {}): ThrowConfig {
  return {
    velocity: 24,
    hyzerRad: 0.087,
    launchAngleRad: 0.14,
    noseAngleRad: 0,
    throwHeightM: 1.0,
    spinMultiplier: 1.0,
    throwType: 'RHBH',
    wobble: 0,
    ...overrides,
  };
}

describe('Physics validation', () => {
  it('atmosphere: sea-level density at 15C dry is ~1.225 kg/m^3', () => {
    const rho = airDensityFromConditions(0, 15, 0);
    expect(rho).toBeGreaterThan(1.20);
    expect(rho).toBeLessThan(1.25);
  });

  it('mirror symmetry: LHBH mirrors RHBH lateral drift (gyro term must use |spin|)', () => {
    const flight: FlightNumbers = { speed: 9, glide: 5, turn: -1, fade: 2 };
    const rhbh = simulate(makeThrow({ throwType: 'RHBH' }), makeParams(flight));
    const lbhb = simulate(makeThrow({ throwType: 'LHBH' }), makeParams(flight));

    // Same distance ballpark, mirrored lateral drift.
    expect(lbhb.totalDistanceM).toBeGreaterThan(10);
    expect(Math.abs(rhbhbMirror(rhbh.lateralDriftM) - lbhb.lateralDriftM)).toBeLessThan(1.0);
    expect(Math.abs(rhbh.totalDistanceM - lbhb.totalDistanceM)).toBeLessThan(2.0);
  });

  it('forehand produces a sane flight (no gyroscopic blowup)', () => {
    const flight: FlightNumbers = { speed: 9, glide: 5, turn: -1, fade: 2 };
    const fh = simulate(makeThrow({ throwType: 'RHFH' }), makeParams(flight));
    expect(fh.totalDistanceM).toBeGreaterThan(10);
    expect(fh.hangTimeS).toBeLessThan(15);
  });

  it('wind from the right pushes the disc left of throw line (FROM convention)', () => {
    const flight: FlightNumbers = { speed: 7, glide: 5, turn: 0, fade: 1 };
    const calm = simulate(makeThrow(), makeParams(flight));
    // Heading 90 deg = wind FROM east; throwing north -> pushed west (left).
    const windy = simulate(makeThrow(), makeParams(flight, { speedMps: 8, headingDeg: 90, gustFactor: 0 }));

    expect(windy.landingPoint.y).toBeLessThan(calm.landingPoint.y - 2);
  });

  it('pure headwind shortens the flight', () => {
    const flight: FlightNumbers = { speed: 9, glide: 5, turn: 0, fade: 2 };
    const calm = simulate(makeThrow(), makeParams(flight));
    // Heading 0 deg = FROM north; throwing north -> pure headwind.
    const headwind = simulate(makeThrow(), makeParams(flight, { speedMps: 6, headingDeg: 0, gustFactor: 0 }));

    expect(headwind.totalDistanceM).toBeLessThan(calm.totalDistanceM * 0.95);
  });
});

function rhbhbMirror(drift: number): number {
  return -drift;
}
