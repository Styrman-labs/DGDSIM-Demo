import { selectedMold } from '../data/catalog';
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
  diameterMm: [210, 220],
  altitudeM: [0, 3000],
  temperatureC: [-10, 40],
  humidityPct: [0, 100],
  speed: [1, 14],
  glide: [1, 7],
  turn: [-5, 1],
  fade: [0, 5],
  velocityMps: [10, 38],
  hyzerAngleDeg: [-90, 90],
  launchAngleDeg: [-5, 25],
  noseAngleDeg: [-5, 15],
  releaseHeightM: [0.3, 1.8],
  wobble: [0, 1],
  windSpeedMps: [0, 15],
  windHeadingDeg: [0, 350],
} as const;
export type Camera =
  'orbit' | 'follow' | 'sideLeft' | 'sideRight' | 'overhead' | 'goToDisc' | 'goToThrower';
export type Preferences = Record<keyof typeof limits, number> & {
  throwType: ThrowType;
  releaseMode: 'typical' | 'fixed';
  previewFlight: boolean;
  autoHeight: boolean;
  groundPhysics: boolean;
  moldId: string;
  useStudies: boolean;
  fieldFit: boolean;
  customDiameter: boolean;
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
  autoHeight: true,
  groundPhysics: false,
  moldId: '',
  useStudies: true,
  fieldFit: false,
  customDiameter: false,
  diameterMm: 212,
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
    for (const k of ['autoHeight', 'groundPhysics', 'useStudies', 'customDiameter'] as const) {
      if (typeof data[k] === 'boolean') next[k] = data[k];
    }
    if (typeof data.moldId === 'string') {
      next.moldId = selectedMold({ ...next, moldId: data.moldId })?.id ?? '';
      next.fieldFit = next.moldId === 'innova-wraith' && next.useStudies && data.fieldFit === true;
    }
    // Preserve deliberate height overrides saved before automatic height existed.
    if (data.autoHeight === undefined && next.releaseHeightM !== defaults.releaseHeightM)
      next.autoHeight = false;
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
export function loadPreferences() {
  try {
    return readPreferences(localStorage.getItem(key));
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
