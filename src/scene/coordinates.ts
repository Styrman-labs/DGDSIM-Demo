import { Vector3 } from 'three';

import { TEE_X } from './course';
export { TEE_X, BASKET_X } from './course';

/** Physics points are relative to the tee: X downrange, Y lateral, Z up. */
export function toWorldPosition(point: { x: number; y: number; z: number }): Vector3 {
  return new Vector3(point.x + TEE_X, point.z, point.y);
}
