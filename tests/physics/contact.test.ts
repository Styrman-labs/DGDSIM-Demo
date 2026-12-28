import { describe, expect, it } from 'vitest';
import {
  getNeutralCoefficients,
  noWind,
  simulate,
  SIM_DT_S,
  type ContactEnvironment,
  type SimParams,
  type ThrowConfig,
} from '@/physics';

const rad = Math.PI / 180;
const launch: ThrowConfig = {
  velocity: 24,
  launchAngleRad: 8 * rad,
  noseAngleRad: 0,
  hyzerRad: 5 * rad,
  throwHeightM: 1.26,
  spinMultiplier: 1,
  throwType: 'RHBH',
  wobble: 0,
};
const roller = { ...launch, launchAngleRad: 0, hyzerRad: -78 * rad };
const grass: ContactEnvironment = { trees: [], isWater: () => false };
const params: SimParams = {
  coeffs: getNeutralCoefficients(),
  massKg: 0.175,
  rho: 1.2,
  wind: noWind(),
  groundElevationM: 0,
  contact: grass,
};

describe('Optional ground motion', () => {
  it('keeps carry and first contact while adding a bounce and a frictional slide', () => {
    const original = simulate(launch, { ...params, contact: undefined }, 14);
    const r = simulate(launch, params, 14);
    expect(original.contact).toBeUndefined();
    expect(r.contact!.firstPoint).toEqual(original.landingPoint);
    expect(r.contact!.firstTimeS).toBe(original.hangTimeS);
    expect(r.totalDistanceM).toBe(original.totalDistanceM);
    expect(r.contact!.skips).toBeGreaterThan(0);
    expect(r.contact!.slideM).toBeGreaterThan(0);
    expect(r.contact!.rollM).toBe(0);
    const after = r.points.slice(Math.ceil(original.hangTimeS / SIM_DT_S));
    expect(after.some((p) => p.z > 0.01)).toBe(true);
    expect(r.landingPoint.z).toBe(0);
    expect(r.landingPoint).toEqual(r.points.at(-1));
    expect(r.spinRadPerSec.at(-1)).toBe(0);
    expect(r.hangTimeS).toBeCloseTo((r.points.length - 1) * SIM_DT_S, 7);
    expect(r.lateralDriftM).toBeCloseTo(
      r.landingPoint.y * Math.cos(14 * rad) - r.landingPoint.x * Math.sin(14 * rad),
      7,
    );
  });

  it.each(['RHBH', 'LHBH', 'RHFH', 'LHFH'] as const)(
    'rolls on edge and stops for %s',
    (throwType) => {
      const r = simulate({ ...roller, throwType }, params);
      expect(r.contact!.rollM).toBeGreaterThan(30);
      expect(r.landingPoint.x).toBeGreaterThan(r.totalDistanceM);
      expect(r.normals).toHaveLength(r.points.length);
      expect(r.spinRadPerSec).toHaveLength(r.points.length);
      expect(r.points.every((p) => p.z >= 0)).toBe(true);
      expect(r.normals.every((n) => Math.abs(1 - Math.hypot(n.x, n.y, n.z)) < 1e-8)).toBe(true);
      expect(r.spinRadPerSec.every(Number.isFinite)).toBe(true);
      expect(r.spinRadPerSec.at(-1)).toBe(0);
      expect(r.hangTimeS).toBeLessThan(20);
      const first = Math.ceil(r.contact!.firstTimeS / SIM_DT_S);
      expect(Math.abs(r.spinRadPerSec[first + 200]!)).toBeLessThan(
        Math.abs(r.spinRadPerSec[first]!),
      );
    },
  );

  it('mirrors a roller and transfers less speed to the opposite spinning edge', () => {
    const a = simulate(roller, params);
    const b = simulate({ ...roller, throwType: 'LHBH' }, params);
    expect(a.landingPoint.x).toBeCloseTo(b.landingPoint.x, 6);
    expect(a.landingPoint.y).toBeCloseTo(-b.landingPoint.y, 6);
    const reverse = simulate({ ...roller, hyzerRad: -roller.hyzerRad }, params);
    expect(reverse.contact!.rollM).toBeGreaterThan(0);
    expect(reverse.contact!.rollM).toBeLessThan(a.contact!.rollM);
  });

  it('locks translation to spin without adding energy on a flat field', () => {
    // Drop a vertical, initially non-spinning wheel in a vacuum so the incoming
    // horizontal speed is known. Momentum about the contact gives v / (1 + k).
    const radiusM = 0.108;
    const k = 0.62;
    const r = simulate(
      { ...roller, hyzerRad: -90 * rad, spinRpm: 0 },
      { ...params, radiusM, rho: 0, inertiaKgM2: k * params.massKg * radiusM ** 2 },
    );
    const first = Math.ceil(r.contact!.firstTimeS / SIM_DT_S);
    const speed = r.spinRadPerSec[first]! * radiusM;
    expect(speed).toBeCloseTo(roller.velocity / (1 + k), 1);
    expect((1 + k) * speed ** 2).toBeLessThan(roller.velocity ** 2);
    for (const i of [first + 1, first + 100, first + 300]) {
      const travel = r.points[i]!.x - r.points[i - 1]!.x;
      expect(travel / SIM_DT_S).toBeCloseTo(r.spinRadPerSec[i]! * radiusM, 8);
    }
  });

  it('passes through vertical without a singular heading or a spin discontinuity', () => {
    const run = (angle: number) => simulate({ ...roller, hyzerRad: angle * rad }, params);
    const a = run(-89.999),
      b = run(-90),
      c = run(-90.001);
    for (const r of [a, b, c]) {
      expect(r.landingPoint.x).toBeCloseTo(b.landingPoint.x, 1);
      expect(r.landingPoint.y).toBeCloseTo(b.landingPoint.y, 1);
      expect(r.contact!.rollM).toBeGreaterThan(0);
    }
  });

  it('loses more rolling distance uphill and follows the actual surface', () => {
    const run = (grade: number) => {
      const r = simulate(roller, { ...params, surfaceHeightM: (x) => grade * x });
      expect(r.points.every((p) => p.z >= grade * p.x - 1e-6)).toBe(true);
      expect(r.landingPoint.z).toBeCloseTo(grade * r.landingPoint.x);
      return r.contact!.rollM;
    };
    expect(run(-0.06)).toBeGreaterThan(run(0));
    expect(run(0)).toBeGreaterThan(run(0.06));
  });

  it('stops in water both directly and when rolling into it', () => {
    const wet = (edge: number) =>
      simulate(roller, {
        ...params,
        contact: { ...grass, isWater: (x) => x >= edge },
      });
    const direct = wet(0);
    expect(direct.contact!.water).toBe(true);
    expect(direct.contact!.firstTimeS).toBe(direct.hangTimeS);
    expect(direct.contact!.firstPoint).toEqual(direct.landingPoint);
    expect(direct.contact!.rollM).toBe(0);
    const crossing = wet(25);
    expect(crossing.contact!.water).toBe(true);
    expect(crossing.contact!.rollM).toBeGreaterThan(0);
    expect(crossing.landingPoint.x).toBeGreaterThanOrEqual(25);
    expect(crossing.landingPoint.x).toBeLessThan(25.1);
  });
});

describe('Trunk sweeps in fixed course coordinates', () => {
  it('deflects an in-flight shot, clears a low stump and misses when aiming away', () => {
    const at = (height: number, aim = 0) =>
      simulate(
        launch,
        {
          ...params,
          contact: { ...grass, trees: [{ x: 5, y: 0, radius: 0.2, height }] },
        },
        aim,
      );
    const hit = at(6);
    expect(hit.contact!.treeHits).toBe(1);
    expect(hit.contact!.firstPoint.x).toBeLessThan(5);
    expect(hit.points.every((p) => Math.hypot(p.x - 5, p.y) >= 0.30599)).toBe(true);
    expect(at(0.1).contact!.treeHits).toBe(0);
    expect(at(6, 20).contact!.treeHits).toBe(0);
  });

  it('interrupts a roller after first contact without changing carry', () => {
    const clean = simulate(roller, params);
    const path = clean.points.find((p) => p.x > 20)!;
    const r = simulate(roller, {
      ...params,
      contact: { ...grass, trees: [{ x: path.x, y: path.y, radius: 0.2, height: 6 }] },
    });
    expect(r.contact!.treeHits).toBe(1);
    expect(r.totalDistanceM).toBe(clean.totalDistanceM);
    expect(r.contact!.rollM).toBeLessThan(clean.contact!.rollM);
    expect(r.landingPoint.x).toBeLessThan(path.x);
  });
});
