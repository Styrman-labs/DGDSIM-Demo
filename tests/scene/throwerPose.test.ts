import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { samplePose } from '@/scene/throwerPose';

describe('thrower poses', () => {
  it('interpolates the elbow halfway through the first backswing segment', () => {
    expect(samplePose('RHBH', 0.14, new Vector3())).toBeCloseTo(1.7, 8);
  });
  it('keeps both deliveries finite and normalized throughout playback', () => {
    const direction = new Vector3();
    for (const type of ['RHBH', 'RHFH', 'LHBH', 'LHFH'] as const) {
      for (const t of [0, 0.28, 0.5, 0.75, 0.85, 1, 2]) {
        const elbow = samplePose(type, t, direction);
        expect(direction.length()).toBeCloseTo(1, 8);
        expect(elbow).toBeGreaterThanOrEqual(0);
        expect(elbow).toBeLessThan(Math.PI);
      }
    }
  });
});
