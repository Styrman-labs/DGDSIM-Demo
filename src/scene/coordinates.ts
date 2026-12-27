import { Vector3 } from 'three';

export const TEE_X = -75;
export const BASKET_X = 75;

/** Physics points are relative to the tee: X downrange, Y lateral, Z up. */
export function toWorldPosition(point: { x: number; y: number; z: number }): Vector3 {
  return new Vector3(point.x + TEE_X, point.z, point.y);
}
