import { defaults } from '@/lib/preferences';
import { flight } from '@/store/app-store';
import { surfaceHeightM } from '@/scene/course';
import { LAKE_LEVEL_M } from '@/scene/environment/terrainShape';
import { describe, expect, it } from 'vitest';
import { aimAt, basketMiss } from '@/scene/course';
import { toWorldPosition, TEE_X, BASKET_X } from '@/scene/coordinates';

describe('flight coordinates', () => {
  it('places release at the tee and swaps altitude with lateral displacement', () => {
    expect(toWorldPosition({ x: 0, y: 3, z: 1.5 }).toArray()).toEqual([-75, 1.5, 3]);
  });
  it('places a 150m straight throw at the basket', () => {
    expect(toWorldPosition({ x: BASKET_X - TEE_X, y: 0, z: 0 }).toArray()).toEqual([75, 0, 0]);
  });
});

describe('Fjällvik aim and scoring', () => {
  it('uses the tee as origin and mirrors clicks on either side of the basket', () => {
    expect(aimAt(150, 0)).toBe(0);
    expect(aimAt(75, 12)).toBe(9.1);
    expect(aimAt(150, -24)).toBe(-9.1);
    expect(aimAt(1, 100)).toBe(30);
    expect(aimAt(1, -100)).toBe(-30);
    expect(aimAt(-1, 1)).toBeNull();
    expect(aimAt(0, 0)).toBeNull();
  });

  it('separates basket offsets from radial carry and drift relative to aim', () => {
    expect(basketMiss({ x: 147, y: 4 })).toEqual({
      distance: 5,
      description: '3.0 m short · 4.0 m right',
    });
    expect(basketMiss({ x: 153, y: -4 })).toEqual({
      distance: 5,
      description: '3.0 m long · 4.0 m left',
    });
    expect(basketMiss({ x: 150, y: 0 })).toEqual({ distance: 0, description: 'At the pin' });
  });
});

describe('Course contact', () => {
  it('stops at the first hill or water crossing, including when aiming away from the basket', () => {
    for (const aimDeg of [-30, 30]) {
      const r = flight({ ...defaults, aimDeg });
      const { x, y, z } = r.landingPoint;
      expect(z).toBeCloseTo(surfaceHeightM(x, y), 6);
      if (aimDeg < 0) expect(z).toBe(LAKE_LEVEL_M);
      else expect(z).toBeGreaterThan(2);
      expect(r.points.slice(0, -1).every((p) => p.z > surfaceHeightM(p.x, p.y))).toBe(true);
    }
  });
});
