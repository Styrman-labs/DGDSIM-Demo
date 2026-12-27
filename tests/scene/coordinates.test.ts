import { describe, expect, it } from 'vitest';
import { toWorldPosition, TEE_X, BASKET_X } from '@/scene/coordinates';

describe('flight coordinates', () => {
  it('places release at the tee and swaps altitude with lateral displacement', () => {
    expect(toWorldPosition({ x: 0, y: 3, z: 1.5 }).toArray()).toEqual([-75, 1.5, 3]);
  });
  it('places a 150m straight throw at the basket', () => {
    expect(toWorldPosition({ x: BASKET_X - TEE_X, y: 0, z: 0 }).toArray()).toEqual([75, 0, 0]);
  });
});
