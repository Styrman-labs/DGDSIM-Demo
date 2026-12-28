import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { athlete, releaseHeightFor, TEE_SURFACE } from '@/lib/height';
import { defaults, readPreferences } from '@/lib/preferences';
import { releaseFor } from '@/lib/release';
import { simulateThrow } from '@/lib/flight';
import { createAthlete } from '@/scene/Athlete';
import { delivery, gripTilt, RELEASE } from '@/scene/kinematics';
import { throwerMirror } from '@/scene/throwerPose';

describe('Hand release', () => {
  it('uses an adult-sized rig and a lower forehand without changing the user override', () => {
    expect(athlete.pelvis + athlete.neck + athlete.crown).toBeCloseTo(1.77, 2);
    const p = { ...defaults, autoHeight: true, throwType: 'RHBH' as const };
    expect(releaseHeightFor(p)).toBeGreaterThan(releaseHeightFor({ ...p, throwType: 'RHFH' }));
    expect(releaseHeightFor({ ...p, speed: 3 })).toBeGreaterThan(
      releaseHeightFor({ ...p, speed: 12 }),
    );
    expect(releaseHeightFor({ ...p, releaseHeightM: 0.6 })).toBe(releaseHeightFor(p));
    expect(releaseHeightFor({ ...p, releaseHeightM: 0.6, autoHeight: false })).toBe(0.6);
  });

  it('keeps older custom heights while letting the old default follow the hand', () => {
    expect(releaseHeightFor(readPreferences('{"releaseHeightM":0.95}'))).toBe(0.95);
    expect(readPreferences('{"releaseHeightM":1.1}').autoHeight).toBe(true);
    expect(readPreferences('{"releaseHeightM":1.1,"autoHeight":false}').autoHeight).toBe(false);
  });

  it('starts the trajectory at the disc held by the animated thrower, including rollers', () => {
    const rig = createAthlete();
    try {
      for (const throwType of ['RHBH', 'LHBH', 'RHFH', 'LHFH'] as const) {
        for (const speed of [3, 5, 12]) {
          for (const [height, hyzerAngleDeg, launchAngleDeg, noseAngleDeg] of [
            [undefined, -78, 0, 0],
            [undefined, 10, 8, 2],
            [0.3, -90, -5, -5],
            [1.8, 90, 25, 15],
          ] as const) {
            const p = {
              ...defaults,
              throwType,
              speed,
              autoHeight: height === undefined,
              releaseHeightM: height ?? 0.5,
              hyzerAngleDeg,
              launchAngleDeg,
              noseAngleDeg,
              aimDeg: 24,
            };
            const result = simulateThrow(p);
            const point = result.points[0]!;
            const n = result.normals[0]!;
            const style = releaseFor(p).style;
            const aim = (p.aimDeg * Math.PI) / 180;
            const tilt = gripTilt(throwType, n, aim);
            rig.pose(throwType, RELEASE, height, tilt, style);
            const position = rig.disc.getWorldPosition(new Vector3());
            expect(position.x).toBeCloseTo(point.x, 8);
            expect(position.y).toBeCloseTo(point.z, 8);
            expect(position.z).toBeCloseTo(point.y, 8);
            const { hand, held } = delivery(throwType, RELEASE, height, style, tilt);
            expect(held.y + TEE_SURFACE).toBeCloseTo(point.z, 8);
            // The palm stays in the tilted disc plane during the grip.
            const normal = new Vector3(0, 1, 0).applyQuaternion(tilt);
            expect(hand.clone().sub(held).dot(normal)).toBeCloseTo(0, 8);
            normal.z *= throwerMirror(throwType);
            normal.applyAxisAngle(new Vector3(0, 1, 0), -aim);
            expect(normal.distanceTo(new Vector3(n.x, n.z, n.y))).toBeLessThan(1e-8);
          }
        }
      }
    } finally {
      rig.dispose();
    }
  });
});
