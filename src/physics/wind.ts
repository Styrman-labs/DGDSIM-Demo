/**
 * Wind model for disc flight simulation.
 * Resolves wind into headwind/crosswind components and applies to relative airspeed.
 */

import type { Vec3, WindConfig } from './types';

/**
 * Decompose wind into headwind and crosswind components relative to throw direction.
 * Headwind: positive value means wind opposing throw (slows disc)
 * Crosswind: positive value means wind pushing right (RHBH), negative = left
 * @param windConfig Wind configuration (speed, direction)
 * @param throwHeadingDeg Throw direction in degrees (0=north, 90=east, etc.)
 * @returns Object with headwind and crosswind in m/s
 */
export function decomposeWind(
  windConfig: WindConfig,
  throwHeadingDeg: number,
): { headwind: number; crosswind: number } {
  const angle = ((windConfig.headingDeg - throwHeadingDeg) * Math.PI) / 180;
  return {
    headwind: windConfig.speedMps * Math.cos(angle),
    crosswind: -windConfig.speedMps * Math.sin(angle),
  };
}

/** Both input and result are in the frame aligned with throwHeadingDeg. */
export function applyWind(velocity: Vec3, windConfig: WindConfig, throwHeadingDeg: number): Vec3 {
  const { headwind, crosswind } = decomposeWind(windConfig, throwHeadingDeg);
  return { x: velocity.x + headwind, y: velocity.y - crosswind, z: velocity.z };
}

/**
 * Apply wind with gust factor turbulence.
 * Gust factor scales random perturbations to wind magnitude.
 * @param velocity Current velocity vector
 * @param windConfig Wind configuration with gustFactor (0–1)
 * @param throwHeadingDeg Reference throw heading
 * @param seed Pseudorandom seed for deterministic gusts (optional)
 * @returns Relative velocity with turbulence applied
 */
export function applyWindWithGusts(
  velocity: Vec3,
  windConfig: WindConfig,
  throwHeadingDeg: number,
  seed: number = 0,
): Vec3 {
  // For deterministic behavior, we can add a simple perturbation based on seed
  // In production, this would use a proper noise function
  const perturbationFactor = 1 + windConfig.gustFactor * Math.sin(seed) * 0.1;

  const adjustedWind: WindConfig = {
    ...windConfig,
    speedMps: windConfig.speedMps * perturbationFactor,
  };

  return applyWind(velocity, adjustedWind, throwHeadingDeg);
}

/**
 * Calculate apparent wind from disc velocity and air wind.
 * Returns magnitude of relative wind (useful for lift/drag calculations).
 * @param velocity Disc velocity in ground frame
 * @param windConfig Wind configuration
 * @param throwHeadingDeg Reference throw heading
 * @returns Magnitude of relative wind in m/s
 */
export function relativeWindSpeed(
  velocity: Vec3,
  windConfig: WindConfig,
  throwHeadingDeg: number,
): number {
  const relVel = applyWind(velocity, windConfig, throwHeadingDeg);
  return Math.sqrt(relVel.x * relVel.x + relVel.y * relVel.y + relVel.z * relVel.z);
}

/**
 * No-wind configuration (convenience constant).
 * @returns Wind config with no wind
 */
export function noWind(): WindConfig {
  return {
    speedMps: 0,
    headingDeg: 0,
    gustFactor: 0,
  };
}
