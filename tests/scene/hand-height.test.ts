import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { athlete, handHeightM, TEE_SURFACE } from '@/lib/height';
import { defaults, discs, demoPreferences, readPreferences } from '@/lib/preferences';
import { releaseFor } from '@/lib/release';
import { simulateThrow } from '@/lib/flight';
import { createAthlete } from '@/scene/Athlete';
import { delivery, gripTilt, RELEASE } from '@/scene/kinematics';
import { throwerMirror } from '@/scene/throwerPose';

describe('Hand release', () => {
  it('uses the 1.77 m rig and ignores obsolete saved height overrides', () => {
    expect(athlete.pelvis + athlete.neck + athlete.crown).toBeCloseTo(1.77, 2);
    expect(handHeightM('RHBH', 'drive')).toBeGreaterThan(handHeightM('RHFH', 'drive'));
    const saved = demoPreferences(readPreferences('{"releaseHeightM":0.6}'));
    expect(simulateThrow(saved).points[0]!.z).toBeCloseTo(1.2115, 4);
  });

  it('hands off the tilted disc at the first flight sample for every demo profile', () => {
    const rig = createAthlete();
    try {
      for (const throwType of ['RHBH', 'LHBH', 'RHFH', 'LHFH'] as const) {
        for (const disc of discs) {
          for (const hyzerAngleDeg of [-30, 0, 10, 30]) {
            const p = { ...defaults, ...disc, throwType, hyzerAngleDeg, aimDeg: 24 };
            const result = simulateThrow(p);
            const point = result.points[0]!;
            const n = result.normals[0]!;
            const style = releaseFor(p).style;
            const aim = (p.aimDeg * Math.PI) / 180;
            const tilt = gripTilt(throwType, n, aim);
            rig.pose(throwType, RELEASE, undefined, tilt, style);
            const position = rig.disc.getWorldPosition(new Vector3());
            expect(position.x).toBeCloseTo(point.x, 8);
            expect(position.y).toBeCloseTo(point.z, 8);
            expect(position.z).toBeCloseTo(point.y, 8);
            const { hand, held } = delivery(throwType, RELEASE, undefined, style, tilt);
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
