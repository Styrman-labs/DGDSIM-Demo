import type { ThrowType } from '@/physics/types';

export const discs = [
  { name: 'Putter', speed: 3, glide: 3, turn: 0, fade: 1 },
  { name: 'Midrange', speed: 5, glide: 5, turn: -1, fade: 1 },
  { name: 'Fairway', speed: 8, glide: 6, turn: -2, fade: 2 },
  { name: 'Distance', speed: 12, glide: 5, turn: -1, fade: 3 },
] as const;

export const limits = {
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
  'orbit' | 'follow' | 'sideLeft' | 'sideRight' | 'overhead' | 'goToDisc' | 'goToThrower';
export type Preferences = Record<keyof typeof limits, number> & {
  throwType: ThrowType;
  spinLevel: 'low' | 'normal' | 'high';
  cameraMode: Camera;
};
export const defaults: Preferences = {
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
    if (['RHBH', 'RHFH', 'LHBH', 'LHFH'].includes(data.throwType)) next.throwType = data.throwType;
    if (['low', 'normal', 'high'].includes(data.spinLevel)) next.spinLevel = data.spinLevel;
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
    const data = Object.fromEntries(Object.keys(defaults).map((k) => [k, p[k as keyof Preferences]]));
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
