import { describe, expect, it } from 'vitest';
import { SIM_DT_S } from '@/physics/constants';
import { delivery, flightFraction, localRoll, RELEASE, TEE_SURFACE } from '@/scene/kinematics';
import { throwerMirror } from '@/scene/throwerPose';
import { terrainHeight } from '@/scene/environment/terrainShape';
import { createAthlete } from '@/scene/Athlete';

describe('Fjällvik', () => {
  it('keeps the full landing corridor on the physics plane', () => {
    for (let x = -95; x <= 105; x += 2) {
      for (let z = -16; z <= 16; z += 2) expect(terrainHeight(x, z)).toBe(0);
    }
    expect(terrainHeight(-22, -45)).toBeLessThan(0);
  });

  it('starts on sample zero after the windup and uses the RK4 sample interval', () => {
    expect(flightFraction(0, 201)).toBe(0);
    expect(flightFraction(RELEASE, 201)).toBe(0);
    expect(flightFraction(RELEASE + 100 * SIM_DT_S, 201)).toBeCloseTo(0.5);
    expect(flightFraction(RELEASE + 200 * SIM_DT_S, 201)).toBeCloseTo(1);
    expect(flightFraction(20, 201)).toBe(1);
  });

  it('plays the shortened ground contact step at the simulation time', () => {
    const duration = 100.4 * SIM_DT_S;
    expect(flightFraction(RELEASE + 100.2 * SIM_DT_S, 102, duration)).toBeCloseTo(100.5 / 101);
    expect(flightFraction(RELEASE + duration, 102, duration)).toBeCloseTo(1);
  });

  it('keeps the feet planted on a standstill and lengthens the stride for a drive', () => {
    for (const type of ['RHBH', 'RHFH'] as const) {
      const start = delivery(type, 0, 1.1, 'standstill');
      for (const t of [0.5, 0.7, RELEASE, 1.3, 1.7]) {
        const pose = delivery(type, t, 1.1, 'standstill');
        pose.legs.forEach((leg, i) =>
          expect(leg.ankle.distanceTo(start.legs[i]!.ankle)).toBeCloseTo(0),
        );
      }
      const lifts = (['standstill', 'step', 'drive'] as const).map((style) =>
        Math.max(...delivery(type, 0.64, 1.1, style).legs.map((leg) => leg.ankle.y)),
      );
      expect(lifts[0]!).toBeLessThan(lifts[1]!);
      expect(lifts[1]!).toBeLessThan(lifts[2]!);
    }
  });

  it('tilts the outside edge down for each combination of hand and grip', () => {
    for (const type of ['RHBH', 'LHBH', 'RHFH', 'LHFH'] as const) {
      const expected = type === 'RHBH' || type === 'LHFH' ? -1 : 1;
      expect(localRoll(type, 30) * throwerMirror(type)).toBeCloseTo((expected * Math.PI) / 6);
    }
  });

  it('reflects the entire rig and hands off exactly one disc at release', () => {
    const rig = createAthlete();
    try {
      for (const type of ['RHBH', 'LHBH', 'RHFH', 'LHFH'] as const) {
        const side = type.startsWith('L') ? -1 : 1;
        expect(throwerMirror(type)).toBe(side);
        rig.pose(type, 0, 1.3, 0);
        expect(rig.root.scale.z).toBe(side);
        expect(rig.root.position.y).toBe(TEE_SURFACE);
        expect(rig.disc.visible).toBe(true);
        for (let i = 3; i <= 18; i++) {
          const height = i / 10;
          rig.pose(type, RELEASE, height, 0);
          expect(rig.disc.visible).toBe(false);
          expect(rig.disc.position.x).toBeCloseTo(0, 6);
          expect(rig.disc.position.z).toBeCloseTo(0, 6);
          expect(rig.disc.position.y + TEE_SURFACE).toBeCloseTo(height, 6);
        }
      }
    } finally {
      rig.dispose();
    }
  });

  it.each([
    ['RHBH', 'standstill'],
    ['RHBH', 'step'],
    ['RHBH', 'drive'],
    ['RHFH', 'standstill'],
    ['RHFH', 'step'],
    ['RHFH', 'drive'],
  ] as const)('maintains bone lengths and continuous elbows through %s %s', (type, style) => {
    // Check each available height. A pole parallel to the arm can cause a sudden elbow flip.
    let maxError = 0,
      maxStep = 0;
    for (let i = 3; i <= 18; i++) {
      let prev = delivery(type, 0, i / 10, style);
      for (let ms = 0; ms <= 2150; ms += 5) {
        const p = delivery(type, ms / 1000, i / 10, style);
        maxStep = Math.max(
          maxStep,
          p.elbow.distanceTo(prev.elbow),
          p.freeElbow.distanceTo(prev.freeElbow),
        );
        maxError = Math.max(
          maxError,
          Math.abs(p.shoulder.distanceTo(p.elbow) - 0.325),
          Math.abs(p.elbow.distanceTo(p.hand) - 0.322),
          Math.abs(p.freeShoulder.distanceTo(p.freeElbow) - 0.325),
          Math.abs(p.freeElbow.distanceTo(p.freeHand) - 0.322),
        );
        for (const leg of p.legs) {
          maxError = Math.max(
            maxError,
            Math.abs(leg.hip.distanceTo(leg.knee) - 0.466),
            Math.abs(leg.knee.distanceTo(leg.ankle) - 0.45),
            0.087 - leg.ankle.y,
          );
        }
        prev = p;
      }
    }
    expect(maxError).toBeLessThan(1e-6);
    expect(maxStep).toBeLessThan(0.09);
  });
});
