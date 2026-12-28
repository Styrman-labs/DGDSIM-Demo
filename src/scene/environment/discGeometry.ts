import * as THREE from 'three';

import { DISC_RADIUS_M } from '@/physics/constants';

let cachedGeometry: THREE.LatheGeometry | null = null;

/**
 * Singleton lathe geometry for a real golf-disc profile: domed flight plate,
 * chamfered rim. Shared by every disc rendered in the scene so the shape is
 * built exactly once.
 */
export function getDiscGeometry(): THREE.LatheGeometry {
  if (cachedGeometry) return cachedGeometry;

  // Lathe profile points as (radius, height), bottom -> top.
  const profile: Array<[number, number]> = [
    [0.0, -0.011],
    [0.06, -0.0105],
    [0.105, -0.009],
    [0.126, -0.006],
    [0.134, -0.001],
    [0.135, 0.004], // rim edge
    [0.128, 0.009],
    [0.108, 0.0115],
    [0.06, 0.0125],
    [0.0, 0.014],
  ];
  const points = profile.map(([r, y]) => new THREE.Vector2((r * DISC_RADIUS_M) / 0.135, y));
  cachedGeometry = new THREE.LatheGeometry(points, 40);
  cachedGeometry.computeVertexNormals();
  return cachedGeometry;
}
