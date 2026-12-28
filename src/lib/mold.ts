import { selectedMold } from '../data/catalog';
import { geometry, studies, wraithFit } from '../data/calibration';
import { DISC_DIAMETER_M, momentOfInertia } from '../physics/constants';
import { getAeroCoefficients, massGramsToKg } from '../physics/coefficients';
import type { Preferences } from './preferences';

export function diameterFor(p: Preferences) {
  if (p.customDiameter) return p.diameterMm;
  const mold = selectedMold(p);
  return (mold && geometry.get(mold.id)?.diameterMm) ?? DISC_DIAMETER_M * 1000;
}

/** One resolution path for the solver and the data panel. Unrecognized or
 * edited ratings never inherit a named disc's aerodynamic calibration. */
export function resolveMold(p: Preferences) {
  const mold = selectedMold(p);
  const dimensions = mold && geometry.get(mold.id);
  const study = mold && studies.get(mold.id);
  const active = p.useStudies ? study : undefined;
  const field = !!active && mold?.id === 'innova-wraith' && p.fieldFit;
  const radiusM = diameterFor(p) / 2000;
  const massKg = massGramsToKg(p.weightG);
  const inertiaKgM2 = active?.specificInertia
    ? massKg * active.specificInertia * (radiusM / 0.1055) ** 2
    : momentOfInertia(massKg, radiusM);
  const coeffs = getAeroCoefficients(p, p, field ? wraithFit : active?.coeffs);
  const method = field
    ? 'Three-throw fit'
    : active?.kind === 'cfd'
      ? 'CFD fit'
      : active
        ? 'Tunnel lift slope'
        : 'Ratings model';
  return { mold, dimensions, study, active, method, field, coeffs, massKg, radiusM, inertiaKgM2 };
}
