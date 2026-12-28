import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { cameraBounds, constrainCamera, fly } from '@/scene/cameraMotion';
import {
  cabin,
  terrainHeight,
  LAKE_LEVEL_M,
  trailDistance,
} from '@/scene/environment/terrainShape';
import { useAppStore } from '@/store/app-store';

describe('Fjällvik camera', () => {
  it('moves relative to yaw at the same speed on diagonals and at different frame rates', () => {
    const initial = new Vector3(-73, 2, 0);
    const step = (yaw: number, frames: number, ...keys: string[]) => {
      const p = initial.clone();
      for (let i = 0; i < frames; i++) fly(p, yaw, new Set(keys), 1 / frames);
      return p.sub(initial);
    };
    const f = step(-Math.PI / 2, 60, 'KeyW');
    expect(f.x).toBeCloseTo(15.45);
    expect(f.z).toBeCloseTo(0);
    expect(step(-Math.PI / 2, 30, 'KeyD').z).toBeCloseTo(f.x);
    expect(step(-Math.PI / 2, 30, 'KeyA').z).toBeCloseTo(-f.x);
    expect(step(0, 120, 'KeyS').z).toBeCloseTo(f.x);
    expect(step(0, 60, 'KeyD', 'KeyW').length()).toBeCloseTo(f.x);
    expect(step(0, 60, 'Space').y).toBeGreaterThan(0);
    expect(step(0, 60, 'ShiftLeft').y).toBeLessThan(0);
  });
  it('speeds up WASD even at altitude without changing vertical controls', () => {
    const p = new Vector3(0, 150, 0);
    fly(p, 0, new Set(['KeyW']), 0.1);
    expect(p.z).toBeCloseTo(-9.6);
    fly(p, 0, new Set(['Space']), 0.1);
    expect(p.y).toBeCloseTo(156.4);
  });
  it('limits movement above the land, water and perimeter even after long idle frames', () => {
    const p = new Vector3(-33, 0, -52);
    expect(constrainCamera(p).y).toBeCloseTo(LAKE_LEVEL_M + 0.65);
    expect(constrainCamera(p.set(cabin.x, -100, cabin.z)).y).toBeCloseTo(cabin.y + 0.65);
    expect(constrainCamera(p.set(500, 500, -500)).toArray()).toEqual([
      cameraBounds.maxX,
      cameraBounds.ceiling,
      cameraBounds.minZ,
    ]);
    expect(constrainCamera(p.set(-500, 2, 500)).x).toBe(cameraBounds.minX);
    expect(p.z).toBe(cameraBounds.maxZ);
    expect(fly(p.set(0, 2, 0), 0, new Set(['KeyW']), 90).length()).toBeLessThan(3);
  });
  it('changing viewpoint never re-simulates, clears a result or moves the thrower', () => {
    const store = useAppStore.getState();
    store.launch();
    store.stopAnimation();
    const flight = useAppStore.getState().trajectories;
    for (const mode of [
      'goToDisc',
      'follow',
      'sideLeft',
      'sideRight',
      'goToThrower',
      'cottage',
      'overhead',
      'free',
    ] as const) {
      store.setCameraMode(mode);
      expect(useAppStore.getState().trajectories).toBe(flight);
      expect(useAppStore.getState().isLanded).toBe(true);
    }
    store.setCameraMode('goToDisc');
    store.launch();
    expect(useAppStore.getState().cameraMode).toBe('orbit');
    store.reset();
  });
});

describe('Cottage site', () => {
  it('keeps the foundation, stairs and fence grounded on a dry level clearing', () => {
    for (let x = -2.1; x <= 3.81; x += 0.1)
      for (let z = -3.1; z <= 4.2; z += 0.1) {
        if (x > 2.1 && z > 3) continue;
        const u = cabin.x + x * Math.cos(cabin.yaw) + z * Math.sin(cabin.yaw);
        const v = cabin.z - x * Math.sin(cabin.yaw) + z * Math.cos(cabin.yaw);
        expect(terrainHeight(u, v)).toBeCloseTo(cabin.y, 4);
      }
  });
  it('keeps a dry, continuous route between tee and front steps', () => {
    for (let i = 0; i <= 100; i++) {
      const t = i / 100,
        x = -39.5 - 35.5 * t,
        z = -21.85 + 18.9 * t + 1.9 * Math.sin(t * Math.PI);
      expect(trailDistance(x, z)).toBeCloseTo(0);
      for (const dz of [-0.7, 0, 0.7])
        expect(terrainHeight(x, z + dz)).toBeGreaterThan(LAKE_LEVEL_M + 0.1);
    }
  });
});
