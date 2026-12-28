import { describe, expect, it } from 'vitest';
import {
  airDensityFromConditions,
  decomposeWind,
  getAeroCoefficients,
  noWind,
  pressureAtAltitude,
  SIM_DT_S,
  simulate,
  type ThrowConfig,
} from '@/physics';
import { polar } from '@/physics/coefficients';
import { defaults, discs } from '@/lib/preferences';
import { tracks, generic, fitted, replay } from './field';

const rad = Math.PI / 180;
const launch: ThrowConfig = {
  velocity: 24,
  launchAngleRad: 8 * rad,
  noseAngleRad: 0,
  hyzerRad: 5 * rad,
  throwHeightM: 1.1,
  spinMultiplier: 1,
  throwType: 'RHBH',
  wobble: 0,
};
const params = {
  coeffs: generic,
  massKg: 0.175,
  rho: airDensityFromConditions(100, 20, 0.5),
  groundElevationM: 0,
  wind: noWind(),
};

describe('Force and release model', () => {
  it('uses the specific gas constant once in the troposphere pressure law', () => {
    expect(pressureAtAltitude(2000) / 100).toBeCloseTo(794.95, 0);
  });

  it('preserves nose angle at large hyzer, launch and aim', () => {
    const r = simulate(
      { ...launch, hyzerRad: 29 * rad, launchAngleRad: 25 * rad, noseAngleRad: -4 * rad },
      params,
      23,
    );
    const n = r.normals[0]!;
    const forward = n.x * Math.cos(23 * rad) + n.y * Math.sin(23 * rad);
    expect(-Math.asin(forward * Math.cos(25 * rad) + n.z * Math.sin(25 * rad)) / rad).toBeCloseTo(
      -4,
      8,
    );
    expect(r.normals).toHaveLength(r.points.length);
    expect(r.spinRadPerSec).toHaveLength(r.points.length);
    expect(r.normals.every((p) => Math.abs(Math.hypot(p.x, p.y, p.z) - 1) < 1e-8)).toBe(true);
  });

  it('uses measured spin when supplied, with slow decay in seconds', () => {
    const r = simulate({ ...launch, spinRpm: 1200, throwType: 'RHFH' }, params);
    expect(r.spinRadPerSec[0]).toBeCloseTo(-40 * Math.PI);
    expect(r.spinRadPerSec[200]! / r.spinRadPerSec[0]!).toBeCloseTo(Math.exp(-0.008), 8);
  });

  it('matches a vacuum parabola at the fractional final step', () => {
    const r = simulate(launch, { ...params, rho: 0 });
    const vz = launch.velocity * Math.sin(launch.launchAngleRad);
    const t = (vz + Math.sqrt(vz * vz + 2 * 9.81 * launch.throwHeightM)) / 9.81;
    expect(r.hangTimeS).toBeCloseTo(t, 5);
    expect(r.totalDistanceM).toBeCloseTo(t * 24 * Math.cos(launch.launchAngleRad), 4);
    expect(r.landingPoint.z).toBe(0);
    expect(r.points.at(-2)!.z).toBeGreaterThan(0);
    expect(r.hangTimeS).toBeGreaterThan((r.points.length - 2) * SIM_DT_S);
  });

  it('keeps drag positive and removes lift and precession at broadside incidence', () => {
    for (let a = -90; a <= 90; a++) expect(polar(generic, a * rad).drag).toBeGreaterThan(0);
    expect(polar(generic, Math.PI / 2).lift).toBeCloseTo(0);
    expect(polar(generic, Math.PI / 2).moment).toBeCloseTo(0);
  });

  it('rotates all samples with the aim when the wind rotates with it', () => {
    const wind = { speedMps: 3, headingDeg: 70, gustFactor: 0 };
    const a = simulate(launch, { ...params, wind });
    const b = simulate(launch, { ...params, wind: { ...wind, headingDeg: 96 } }, 26);
    expect(b.lateralDriftM).toBeCloseTo(a.lateralDriftM, 7);
    for (const i of [1, 100, a.points.length - 1]) {
      const p = a.points[i]!,
        q = b.points[i]!;
      expect(q.x).toBeCloseTo(p.x * Math.cos(26 * rad) - p.y * Math.sin(26 * rad), 7);
      expect(q.y).toBeCloseTo(p.x * Math.sin(26 * rad) + p.y * Math.cos(26 * rad), 7);
    }
    expect(decomposeWind(wind, 70).headwind).toBeCloseTo(3);
    expect(decomposeWind(wind, -20).crosswind).toBeCloseTo(-3);
    expect(simulate(launch, { ...params, wind }, 26).lateralDriftM).not.toBeCloseTo(
      a.lateralDriftM,
    );
  });

  it('permits a right turn followed by a left finish', () => {
    const r = simulate(launch, { ...params, coeffs: getAeroCoefficients(discs[2], defaults) });
    const peak = Math.max(...r.points.map((p) => p.y));
    expect(peak).toBeGreaterThan(2);
    expect(r.lateralDriftM).toBeLessThan(peak - 2);
  });

  it('stays near the equal-release wind tunnel study simulations, without a class distance bonus', () => {
    // Kamaruddin et al. simulated 49/54/63 m. Generic profiles, no exact mold match.
    for (const [index, reference] of [
      [0, 49],
      [1, 54],
      [3, 63],
    ] as const) {
      const r = simulate(
        {
          ...launch,
          velocity: 20,
          throwHeightM: 0,
          launchAngleRad: 15 * rad,
          hyzerRad: 0,
          spinRpm: (93.46 * 30) / Math.PI,
        },
        {
          ...params,
          rho: 1.225,
          radiusM: 0.107,
          massKg: 0.177,
          coeffs: getAeroCoefficients(discs[index], defaults),
        },
      );
      expect(Math.abs(r.totalDistanceM - reference)).toBeLessThan(6);
    }
  });
});

describe('Giljarhus et al. field regression (calibration data)', () => {
  it.each(tracks)('tracks the first four seconds and downrange endpoint of throw $id', (t) => {
    for (const coeffs of [generic, fitted]) {
      const r = replay(t, coeffs);
      expect(Math.abs(r.landingPoint.x - t.endX)).toBeLessThan(coeffs === generic ? 8 : 3);
      t.xy.forEach(([x, y], i) => {
        const p = r.points[Math.round((i + 1) / SIM_DT_S)]!;
        expect(Math.hypot(p.x - x, p.y - y)).toBeLessThan(coeffs === generic ? 7 : 3);
      });
    }
  });
});
