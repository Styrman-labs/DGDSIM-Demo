import { handHeightM } from './height';
import {
  airDensityFromConditions,
  getAeroCoefficients,
  massGramsToKg,
  simulate,
  type SimParams,
} from '../physics';
import type { Preferences } from './preferences';
import { releaseFor } from './release';

const radians = Math.PI / 180;
export function simulateThrow(s: Preferences, surfaceHeightM?: SimParams['surfaceHeightM']) {
  const coeffs = getAeroCoefficients(s, s);
  const release = releaseFor(s);
  return simulate(
    {
      velocity: release.velocityMps,
      hyzerRad: s.hyzerAngleDeg * radians,
      launchAngleRad: s.launchAngleDeg * radians,
      noseAngleRad: s.noseAngleDeg * radians,
      throwHeightM: handHeightM(s.throwType, release.style),
      spinMultiplier: release.spinMultiplier,
      spinRpm: release.spinRpm,
      throwType: s.throwType,
      wobble: s.wobble,
    },
    {
      coeffs,
      massKg: massGramsToKg(s.weightG),
      rho: airDensityFromConditions(s.altitudeM, s.temperatureC, s.humidityPct / 100),
      groundElevationM: 0,
      surfaceHeightM,
      wind: { speedMps: s.windSpeedMps, headingDeg: s.windHeadingDeg, gustFactor: 0 },
    },
    s.aimDeg,
  );
}
