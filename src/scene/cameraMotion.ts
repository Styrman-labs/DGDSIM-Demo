import { MathUtils, Vector3 } from 'three';
import { LAKE_LEVEL_M, terrainHeight } from './environment/terrainShape';

// Keep the observer inside the shore and wooded perimeter. Height is absolute,
// so a ridge never drags the observer back down on the other side.
export const cameraBounds = { minX: -98, maxX: 112, minZ: -72, maxZ: 68, ceiling: 225 };
export function constrainCamera(p: Vector3) {
  const b = cameraBounds;
  p.x = MathUtils.clamp(p.x, b.minX, b.maxX);
  p.z = MathUtils.clamp(p.z, b.minZ, b.maxZ);
  const surface = Math.max(LAKE_LEVEL_M, terrainHeight(p.x, p.z));
  p.y = MathUtils.clamp(p.y, surface + 0.65, b.ceiling);
  return p;
}

export const movementKeys = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'Space',
  'KeyE',
  'KeyQ',
  'ShiftLeft',
  'ShiftRight',
]);

// Use the horizontal heading even when looking straight down at the course.
export function fly(position: Vector3, yaw: number, keys: ReadonlySet<string>, dt: number) {
  const down = (key: string) => Number(keys.has(key));
  const f = down('KeyW') - down('KeyS');
  const r = down('KeyD') - down('KeyA');
  const u =
    Math.max(down('Space'), down('KeyE')) -
    Math.max(down('ShiftLeft'), down('ShiftRight'), down('KeyQ'));
  const stride =
    (Math.min(dt, 0.1) * MathUtils.clamp(9 + position.y * 0.65, 9, 64)) /
    Math.max(1, Math.hypot(f, r, u));
  const horizontalStride = stride * 1.5;
  position.x += (r * Math.cos(yaw) - f * Math.sin(yaw)) * horizontalStride;
  position.z -= (r * Math.sin(yaw) + f * Math.cos(yaw)) * horizontalStride;
  position.y += u * stride;
  return constrainCamera(position);
}
