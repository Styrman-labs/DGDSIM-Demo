import { airDensityFromConditions, simulate, type SimParams } from '../physics';
import { resolveMold } from './mold';
import type { Preferences } from './preferences';
import { releaseHeightFor } from './height';
import { releaseFor } from './release';

const radians = Math.PI / 180;
export function simulateThrow(
  s: Preferences,
  surfaceHeightM?: SimParams['surfaceHeightM'],
  environment: SimParams['contact'] = { trees: [], isWater: () => false },
) {
  const { coeffs, massKg, radiusM, inertiaKgM2 } = resolveMold(s);
  const release = releaseFor(s);
  return simulate(
    {
      velocity: release.velocityMps,
      hyzerRad: s.hyzerAngleDeg * radians,
      launchAngleRad: s.launchAngleDeg * radians,
      noseAngleRad: s.noseAngleDeg * radians,
      throwHeightM: releaseHeightFor(s),
      spinMultiplier: release.spinMultiplier,
      spinRpm: release.spinRpm,
      throwType: s.throwType,
      wobble: s.wobble,
    },
    {
      coeffs,
      massKg,
      radiusM,
      inertiaKgM2,
      rho: airDensityFromConditions(s.altitudeM, s.temperatureC, s.humidityPct / 100),
      groundElevationM: 0,
      surfaceHeightM,
      contact: s.groundPhysics ? environment : undefined,
      wind: { speedMps: s.windSpeedMps, headingDeg: s.windHeadingDeg, gustFactor: 0 },
    },
    s.aimDeg,
  );
}
