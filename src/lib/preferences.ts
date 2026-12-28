import type { ThrowType } from '@/physics/types';

export const discs = [
  { name: 'Putter', speed: 3, glide: 3, turn: 0, fade: 1 },
  { name: 'Midrange', speed: 5, glide: 5, turn: -1, fade: 1 },
  { name: 'Fairway', speed: 8, glide: 6, turn: -2, fade: 2 },
  { name: 'Distance', speed: 12, glide: 5, turn: -1, fade: 3 },
] as const;

export const limits = {
  aimDeg: [-30, 30],
  spinRpm: [200, 2200],
  weightG: [140, 180],
  altitudeM: [0, 3000],
  temperatureC: [-10, 40],
  humidityPct: [0, 100],
  speed: [1, 14],
  glide: [1, 7],
  turn: [-5, 1],
  fade: [0, 5],
  velocityMps: [10, 38],
  hyzerAngleDeg: [-30, 30],
  launchAngleDeg: [-5, 25],
  noseAngleDeg: [-5, 15],
  releaseHeightM: [0.3, 1.8],
  wobble: [0, 1],
  windSpeedMps: [0, 15],
  windHeadingDeg: [0, 350],
} as const;
export type Camera =
  | 'free'
  | 'cottage'
  | 'orbit'
  | 'follow'
  | 'sideLeft'
  | 'sideRight'
  | 'overhead'
  | 'goToDisc'
  | 'goToThrower';
export type Preferences = Record<keyof typeof limits, number> & {
  throwType: ThrowType;
  releaseMode: 'typical' | 'fixed';
  previewFlight: boolean;
  wornIn: boolean;
  pronouncedDome: boolean;
  plasticType: 'TPU' | 'TPE';
  spinLevel: 'low' | 'normal' | 'high' | 'rpm';
  cameraMode: Camera;
};
export const defaults: Preferences = {
  aimDeg: 0,
  releaseMode: 'typical',
  previewFlight: false,
  wornIn: false,
  pronouncedDome: false,
  plasticType: 'TPU',
  weightG: 175,
  altitudeM: 100,
  temperatureC: 20,
  humidityPct: 50,
  speed: 8,
  glide: 6,
  turn: -2,
  fade: 2,
  velocityMps: 24,
  hyzerAngleDeg: 5,
  launchAngleDeg: 8,
  noseAngleDeg: 0,
  releaseHeightM: 1.1,
  wobble: 0,
  windSpeedMps: 0,
  windHeadingDeg: 0,
  throwType: 'RHBH',
  spinLevel: 'normal',
  spinRpm: 1100,
  cameraMode: 'orbit',
};
export const key = 'dgdsim-demo:preferences:1';
export function readPreferences(raw: string | null): Preferences {
  const next = { ...defaults };
  if (!raw) return next;
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return next;
    for (const k of Object.keys(limits) as Array<keyof typeof limits>) {
      const [lo, hi] = limits[k];
      if (Number.isFinite(data[k]) && data[k] >= lo && data[k] <= hi) next[k] = data[k];
    }
    // Existing visitors set an absolute release speed before typical shots existed.
    if (data.releaseMode === 'fixed' || data.releaseMode === 'typical')
      next.releaseMode = data.releaseMode;
    else if (data.releaseMode === undefined && data.velocityMps === next.velocityMps)
      next.releaseMode = 'fixed';
    if (typeof data.previewFlight === 'boolean') next.previewFlight = data.previewFlight;
    if (typeof data.wornIn === 'boolean') next.wornIn = data.wornIn;
    if (typeof data.pronouncedDome === 'boolean') next.pronouncedDome = data.pronouncedDome;
    if (data.plasticType === 'TPU' || data.plasticType === 'TPE')
      next.plasticType = data.plasticType;
    if (['RHBH', 'RHFH', 'LHBH', 'LHFH'].includes(data.throwType)) next.throwType = data.throwType;
    if (['low', 'normal', 'high', 'rpm'].includes(data.spinLevel)) next.spinLevel = data.spinLevel;
    if (
      ['orbit', 'follow', 'sideLeft', 'sideRight', 'overhead', 'goToDisc', 'goToThrower'].includes(
        data.cameraMode,
      )
    )
      next.cameraMode = data.cameraMode;
  } catch {
    return next;
  }
  return next;
}
// Only restore controls that visitors can see in the portfolio build. Keep the
// full preferences parser and solver independent from the product surface.
export function demoPreferences(p: Preferences): Preferences {
  const match = discs.find(
    (d) => d.speed === p.speed && d.glide === p.glide && d.turn === p.turn && d.fade === p.fade,
  );
  return {
    ...defaults,
    ...(match && { speed: match.speed, glide: match.glide, turn: match.turn, fade: match.fade }),
    aimDeg: p.aimDeg,
    velocityMps: p.velocityMps,
    hyzerAngleDeg: p.hyzerAngleDeg,
    windHeadingDeg: p.windHeadingDeg === 180 ? 180 : 0,
    windSpeedMps: p.windSpeedMps,
    previewFlight: p.previewFlight,
  };
}
export function loadPreferences() {
  try {
    return demoPreferences(readPreferences(localStorage.getItem(key)));
  } catch {
    return { ...defaults };
  }
}
export function savePreferences(p: Preferences) {
  try {
    const data = Object.fromEntries(
      Object.keys(defaults).map((k) => [k, p[k as keyof Preferences]]),
    );
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
