import type { AeroCoefficients } from '../physics/types';

// Independent, sparse table. Only explicit IDs in the catalog can activate a
// record. All lengths are mm. A missing source uses the manufacturer's listing
// linked on the catalog row. Reviewed 2026-12-28. See docs/calibration.md.
interface Geometry {
  diameterMm: number;
  rimMm: number;
  heightMm?: number;
  depthMm?: number;
  source?: string;
}
function size(
  diameterMm: number,
  rimMm: number,
  heightMm?: number,
  depthMm?: number,
  source?: string,
): Geometry {
  return { diameterMm, rimMm, heightMm, depthMm, source };
}
function innova(slug: string, diameter: number, rim: number) {
  return size(
    diameter,
    rim,
    undefined,
    undefined,
    'https://www.innovadiscs.com/disc/' + slug + '/',
  );
}
function shop(slug: string, diameter: number, rim: number, height: number, depth: number) {
  return size(diameter, rim, height, depth, 'https://infinitediscs.com/' + slug);
}
export const geometry = new Map<string, Geometry>([
  ['innova-aviar', innova('aviar', 212, 9)],
  ['innova-roc', innova('roc', 217, 12)],
  ['innova-teebird', innova('teebird', 212, 17)],
  ['innova-wraith', innova('wraith', 211, 21)],
  ['innova-firebird', innova('firebird', 211, 19)],
  ['innova-roadrunner', innova('roadrunner', 211, 18)],
  ['innova-destroyer', innova('destroyer', 211, 22)],
  ['innova-leopard', innova('leopard', 212, 16)],
  ['innova-mako3', innova('mako3', 217, 12)],
  ['innova-sidewinder', innova('sidewinder', 211, 18)],
  ['axiom-envy', size(211, 10)],
  ['axiom-proxy', size(211, 10)],
  ['axiom-hex', size(214, 13)],
  ['axiom-pyro', size(215, 14.5)],
  ['axiom-paradox', size(215, 13)],
  ['axiom-crave', size(211, 16.5)],
  ['axiom-rhythm', size(212, 17)],
  ['axiom-insanity', size(211, 18.5)],
  ['axiom-virus', size(211, 18.5)],
  ['axiom-time-lapse', size(212, 22)],
  ['mvp-watt', size(212, 9)],
  ['mvp-glitch', size(212, 7)],
  ['mvp-reactor', size(214, 13)],
  ['mvp-uplink', size(215, 13)],
  ['mvp-detour', size(216, 12.5)],
  ['mvp-relay', size(211, 16)],
  ['mvp-volt', size(211, 18)],
  ['mvp-tesla', size(211, 18.5)],
  ['mvp-trail', size(212, 20)],
  ['mvp-wave', size(211, 21)],
  ['discmania-p2', size(212, 11, 21, 16)],
  ['discmania-p1', size(212, 11, 20, 15)],
  ['discmania-md1', size(217, 13, 21, 14)],
  ['discmania-md3', size(218, 14, 20, 14)],
  ['discmania-fd', size(212, 17, 18, 11)],
  ['discmania-fd1', size(212, 18, 17, 11)],
  ['discmania-essence', size(210, 18, 18, 12)],
  ['discmania-cd1', size(212, 19, 17, 11)],
  ['discmania-dd3', size(211, 23, 19, 11)],
  ['discmania-cloudbreaker', size(211, 23, 18, 12)],
  ['latitude-pure', size(212, 10, 18, 14)],
  ['latitude-compass', size(216, 13, 23, 13)],
  ['latitude-fuse', size(219, 13, 21, 13)],
  ['latitude-river', size(215, 18, 19, 12)],
  ['latitude-explorer', size(212, 18, 17, 11)],
  ['latitude-diamond', size(211, 18, 14, 11)],
  ['latitude-saint', size(212, 19, 19, 12)],
  ['latitude-grace', size(211, 22, 16, 11)],
  ['discraft-buzzz', shop('discraft-buzzz', 217, 12, 19, 13)],
  ['discraft-flick', shop('discraft-flick', 211, 21, 13, 11)],
  ['discraft-zone', shop('discraft-zone', 211, 12, 20, 13)],
  ['discraft-luna', shop('discraft-luna/super-soft-blend', 211, 11, 20, 14)],
  ['discraft-heat', shop('discraft-heat', 211, 19, 21, 12)],
  ['discraft-comet', shop('discraft-comet', 218, 12, 21, 13)],
  ['discraft-undertaker', shop('discraft-undertaker', 211, 20, 19, 12)],
  ['discraft-force', shop('discraft-force', 211, 23, 17, 12)],
  ['discraft-zeus', shop('discraft-zeus', 211, 23, 16, 12)],
  ['kastaplast-berg', shop('kastaplast-berg', 211, 9, 20, 14)],
  ['kastaplast-falk', shop('kastaplast-falk', 211, 19, 18, 11)],
  ['kastaplast-svea', shop('kastaplast-svea', 219, 13, 21, 13)],
  ['kastaplast-reko', shop('kastaplast-reko', 212, 10, 18, 14)],
  ['kastaplast-lots', shop('kastaplast-lots/k1', 211, 19, 15, 11)],
]);

export const tunnelUrl =
  'https://pure.manchester.ac.uk/ws/portalfiles/portal/54511821/FULL_TEXT.PDF#page=111';
export const paperUrl = 'https://doi.org/10.1007/s12283-022-00390-5';
export const cfdUrl =
  'https://github.com/kegiljarhus/shotshaper/tree/c99e7a511b48f1290e7d6e34676785d5830b8522/shotshaper/discs';

interface Study {
  kind: 'tunnel' | 'cfd';
  coeffs: Partial<AeroCoefficients>;
  specificInertia?: number; // axial I / mass (m²) for the 211 mm model
  note: string;
}
// Kamaruddin (2011) tables 4.1 and 5.6. Stationary, not spinning.
// Use only lift slopes where the historical dimensions match the reference.
// The pitching moment in the tunnel does not transfer cleanly to free flight.
function slope(perDegree: number, note: string): Study {
  return { kind: 'tunnel', coeffs: { CL_alpha: (perDegree * 180) / Math.PI }, note };
}
// Independent least squares on the author's simulated angles −4°…12°.
// These are derived parameters for this solver, not wind tunnel measurements.
function cfd(
  specificInertia: number,
  [CL0, CL_alpha, CD0, CD_alpha, CM0, CM_alpha]: [number, number, number, number, number, number],
  note: string,
): Study {
  return {
    kind: 'cfd',
    specificInertia,
    coeffs: { CL0, CL_alpha, CD0, CD_alpha, CM0, CM_alpha },
    note,
  };
}
export const studies = new Map<string, Study>([
  ['innova-aviar', slope(0.044, 'Historical Aviar sample. The exact variant was not identified.')],
  [
    'discraft-buzzz',
    slope(
      0.041,
      'The thesis labels this sample “Buzz”. Its dimensions match the Buzzz listing. The identification is inferred.',
    ),
  ],
  ['discraft-flick', slope(0.038, 'Stationary Flick sample. Run and plastic are unknown.')],
  [
    'innova-wraith',
    {
      ...slope(0.04, 'Stationary Wraith sample. The optional Star fit uses three tracked throws.'),
      specificInertia: 0.007465,
    },
  ],
  [
    'innova-firebird',
    cfd(
      0.007485,
      [0.0816, 2.70321, 0.04781, 1.87786, -0.01146, 0.33041],
      'Modeled after a Star Firebird. Exact run unknown.',
    ),
  ],
  [
    'innova-roadrunner',
    cfd(
      0.007616,
      [0.11544, 2.69071, 0.05209, 1.93156, -0.02239, 0.29842],
      'The study’s Star profile has a slightly different rim from the current product listing.',
    ),
  ],
  [
    'innova-teebird',
    cfd(
      0.007577,
      [0.08431, 2.69304, 0.04759, 1.83963, -0.01401, 0.27569],
      'The computed profile is 211 mm across. The product listing is 212 mm.',
    ),
  ],
]);

// Fit to the three throws used in the regression fixture. Only available by
// explicit selection on the named Wraith, never by matching its four ratings.
export const wraithFit: AeroCoefficients = {
  CL0: 0.166,
  CL_alpha: 2.21,
  CD0: 0.0407,
  CD_alpha: 1.77,
  CM0: -0.01735,
  CM_alpha: 0.294,
};
