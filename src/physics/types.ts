/**
 * Shared physics types and interfaces for disc flight simulation.
 * All types are plain TypeScript with no React dependencies.
 */

/** 3D vector */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Integrator state. Position and velocity are SI, spin is signed rad/s. */
export type MotionState = { p: Vec3; v: Vec3; n: Vec3; spin: number };

/** Manufacturer flight ratings, meaningful mainly within a product line */
export interface FlightNumbers {
  /** Speed: 1–14 (higher generally means a sharper, lower-drag rim) */
  speed: number;
  /** Glide: 1–7 (higher = more lift) */
  glide: number;
  /** Turn: -5 to +1 (negative = understable/high-speed turn) */
  turn: number;
  /** Fade: 0–5 (higher = more stability/low-speed fade) */
  fade: number;
}

/** Aerodynamic coefficients for the attached-flow regime (radians) */
export interface AeroCoefficients {
  /** Lift coefficient at zero angle of attack */
  CL0: number;
  /** Lift coefficient slope (dCL/dα) */
  CL_alpha: number;
  /** Drag coefficient at zero angle of attack (parasitic drag) */
  CD0: number;
  /** Quadratic drag coefficient (half d²CD/dα²) */
  CD_alpha: number;
  /** Pitching moment coefficient at zero angle of attack */
  CM0: number;
  /** Pitching moment coefficient slope (dCM/dα) */
  CM_alpha: number;
}

/**
 * Throw type determines spin direction and handedness.
 * RHBH = Right Hand Backhand (clockwise spin from above)
 * RHFH = Right Hand Forehand/Sidearm (counter-clockwise spin)
 * LHBH = Left Hand Backhand (counter-clockwise spin)
 * LHFH = Left Hand Forehand (clockwise spin)
 */
export type ThrowType = 'RHBH' | 'RHFH' | 'LHBH' | 'LHFH';

/**
 * Plastic type affects disc stability and wear characteristics.
 * TPE (thermoplastic elastomer) = softer, base plastics (DX, Pro-D, Electron, K1 Soft)
 * TPU (thermoplastic urethane) = harder, premium plastics (Star, ESP, Neutron, K1)
 */
export type PlasticType = 'TPE' | 'TPU';

/** Physical modifiers that affect flight behavior */
export interface ModifierParams {
  /** Weight in grams (default 175) */
  weightG: number;
  /** Pronounced dome, a small lift and drag adjustment */
  pronouncedDome: boolean;
  /** Worn-in shifts the pitching moment */
  wornIn: boolean;
  /** Plastic type affects stability and wear behavior */
  plasticType: PlasticType;
}

/** Wind configuration */
export interface WindConfig {
  /** Wind speed, meters per second */
  speedMps: number;
  /** Wind direction in degrees: 0=headwind, 90=crosswind from right, 180=tailwind */
  headingDeg: number;
  /** Gust factor for turbulence (0–1; 0 = steady, 1 = gusting) */
  gustFactor: number;
}

/** Throw configuration */
export interface ThrowConfig {
  /** Initial velocity magnitude, m/s */
  velocity: number;
  /** Hyzer (positive) / anhyzer (negative) angle in radians; 0 = flat */
  hyzerRad: number;
  /** Launch angle above horizontal, radians — trajectory of the throw */
  launchAngleRad: number;
  /**
   * Nose angle in radians — disc pitch RELATIVE to the flight path.
   * Positive = nose up (disc stalls, balloons), Negative = nose down (disc stays fast).
   * 0 = disc plane aligned with flight trajectory.
   * This is separate from launchAngleRad. The resulting initial AoA = noseAngleRad.
   */
  noseAngleRad: number;
  /** Release height above ground, meters (0.5–1.6 typical) */
  throwHeightM: number;
  /** Spin rate multiplier (e.g. 0.5 = less, 1 = normal, 1.5 = more) */
  spinMultiplier: number;
  /** Optional measured magnitude in rpm overrides the estimated spin. */
  spinRpm?: number;
  /** Throw type: determines spin direction (RHBH, RHFH, LHBH, LHFH) */
  throwType: ThrowType;
  /**
   * Off-axis torque / wobble factor (0–1).
   * 0 = perfectly clean release (no wobble)
   * 1 = maximum wobble (very poor release, significant OAT)
   * Wobble approximates additional early drag and spin loss.
   */
  wobble: number;
}

/** Fixed course coordinates in metres. Height is measured from the local ground. */
export interface ContactEnvironment {
  isWater: (x: number, y: number) => boolean;
  trees: readonly { x: number; y: number; radius: number; height: number }[];
}

export interface ContactResult {
  firstPoint: Vec3;
  firstTimeS: number;
  skips: number;
  /** Horizontal path lengths, excluding time airborne between bounces. */
  rollM: number;
  slideM: number;
  treeHits: number;
  water: boolean;
}

/** Simulation parameters combining aerodynamics, mass, and environment */
export interface SimParams {
  /** Aerodynamic coefficients */
  coeffs: AeroCoefficients;
  /** Disc mass in kilograms */
  massKg: number;
  /** Optional geometry and axial inertia for independently measured discs. */
  radiusM?: number;
  inertiaKgM2?: number;
  /** Air density in kg/m³ */
  rho: number;
  /** Wind configuration */
  wind: WindConfig;
  /** Ground elevation at landing zone, meters above tee (positive = uphill) */
  groundElevationM: number;
  /** Optional surface height in the fixed course frame, overriding the plane. */
  surfaceHeightM?: (x: number, y: number) => number;
  /** Omit to end the flight at first ground or water contact and ignore obstacles. */
  contact?: ContactEnvironment;
}

/** Complete flight simulation result */
export interface SimulationResult {
  /** Array of (x, y, z) positions along flight path, meters */
  points: Vec3[];
  /** Unit normals (same course frame as points) and signed spin at each sample. */
  normals: Vec3[];
  spinRadPerSec: number[];
  /** Horizontal carry from release to first contact, meters */
  totalDistanceM: number;
  /** Maximum height reached, meters */
  maxHeightM: number;
  /** Final lateral drift from intended heading, meters (positive = right of aim) */
  lateralDriftM: number;
  /** Time to the last sample, including ground motion when enabled. */
  hangTimeS: number;
  /** First ground/water contact and motion after it, when enabled. */
  contact?: ContactResult;
  /** Final position (x, y, z), after any ground travel. */
  landingPoint: Vec3;
}
