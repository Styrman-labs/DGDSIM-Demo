import { create } from 'zustand';
import { airDensityFromConditions } from '@/physics/atmosphere';
import { getAeroCoefficients } from '@/physics/coefficients';
import { simulate } from '@/physics/simulation';
import type { SimulationResult, Vec3 } from '@/physics/types';
import {
  defaults,
  loadPreferences,
  savePreferences,
  type Camera,
  type Preferences,
} from '@/lib/preferences';

type Flight = SimulationResult & { id: string; color: string; isSelected: boolean };
interface State extends Preferences {
  trajectories: Flight[];
  isAnimating: boolean;
  currentAnimPosition: Vec3 | null;
  storageAvailable: boolean;
  setCurrentAnimPosition: (p: Vec3 | null) => void;
  setCameraMode: (mode: Camera) => void;
  setThrow: (values: Partial<Preferences>) => void;
  reset: () => void;
  launch: () => void;
  stopAnimation: () => void;
}

const radians = Math.PI / 180;
export function flight(s: Preferences): Flight {
  const coeffs = getAeroCoefficients(s, {
    weightG: 175,
    wornIn: false,
    pronouncedDome: false,
    plasticType: 'TPU',
  });
  const result = simulate(
    {
      velocity: s.velocityMps,
      hyzerRad: s.hyzerAngleDeg * radians,
      launchAngleRad: s.launchAngleDeg * radians,
      noseAngleRad: s.noseAngleDeg * radians,
      throwHeightM: s.releaseHeightM,
      spinMultiplier: { low: 0.6, normal: 1, high: 1.4 }[s.spinLevel],
      throwType: s.throwType,
      wobble: s.wobble,
    },
    {
      coeffs,
      massKg: 0.175,
      rho: airDensityFromConditions(100, 20, 0.5),
      groundElevationM: 0,
      wind: { speedMps: s.windSpeedMps, headingDeg: s.windHeadingDeg, gustFactor: 0 },
    },
    0,
  );
  return { ...result, id: 'flight', color: '#34e897', isSelected: false };
}
const initial = loadPreferences();
export const useAppStore = create<State>((set, get) => ({
  ...initial,
  storageAvailable: true,
  trajectories: [flight(initial)],
  isAnimating: false,
  currentAnimPosition: null,
  setCurrentAnimPosition: (currentAnimPosition) => set({ currentAnimPosition }),
  setCameraMode: (cameraMode) =>
    set({ cameraMode, storageAvailable: savePreferences({ ...get(), cameraMode }) }),
  setThrow: (values) => {
    const next = { ...get(), ...values };
    set({
      ...values,
      trajectories: [flight(next)],
      isAnimating: false,
      currentAnimPosition: null,
      storageAvailable: savePreferences(next),
    });
  },
  reset: () => get().setThrow(defaults),
  launch: () => set({ trajectories: [flight(get())], isAnimating: true, currentAnimPosition: null }),
  stopAnimation: () => set({ isAnimating: false, currentAnimPosition: null }),
}));
