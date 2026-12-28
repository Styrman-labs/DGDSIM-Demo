import { selectedMold } from '@/data/catalog';
import { diameterFor } from '@/lib/mold';
import { courseContact, surfaceHeightM } from '@/scene/course';
import { create } from 'zustand';
import { simulateThrow } from '@/lib/flight';
import type { SimulationResult, Vec3 } from '@/physics/types';
import {
  defaults,
  loadPreferences,
  savePreferences,
  type Camera,
  type Preferences,
} from '@/lib/preferences';

type Flight = SimulationResult & {
  id: string;
  color: string;
  isSelected: boolean;
  diameterMm: number;
};
interface State extends Preferences {
  trajectories: Flight[];
  reference: { flight: Flight; label: string } | null;
  toggleReference: () => void;
  isAnimating: boolean;
  isLanded: boolean;
  currentAnimPosition: Vec3 | null;
  storageAvailable: boolean;
  setCurrentAnimPosition: (p: Vec3 | null) => void;
  setCameraMode: (mode: Camera) => void;
  setThrow: (values: Partial<Preferences>) => void;
  reset: () => void;
  launch: () => void;
  stopAnimation: () => void;
}

export function showResult(s: State) {
  return s.isLanded || (s.previewFlight && !s.isAnimating);
}

export function flight(s: Preferences): Flight {
  return {
    ...simulateThrow(s, surfaceHeightM, courseContact),
    diameterMm: diameterFor(s),
    id: 'flight',
    color: '#34e897',
    isSelected: false,
  };
}
const initial = loadPreferences();
export const useAppStore = create<State>((set, get) => ({
  ...initial,
  storageAvailable: true,
  trajectories: [flight(initial)],
  reference: null,
  toggleReference: () => {
    const s = get();
    if (s.reference) return set({ reference: null });
    if (!showResult(s)) return;
    const label =
      (selectedMold(s)?.name ?? [s.speed, s.glide, s.turn, s.fade].join('/')) +
      ' · ' +
      s.hyzerAngleDeg +
      '° · ' +
      s.throwType;
    set({ reference: { flight: s.trajectories[0]!, label } });
  },
  isAnimating: false,
  isLanded: false,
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
      isLanded: false,
      currentAnimPosition: null,
      storageAvailable: savePreferences(next),
    });
  },
  reset: () => {
    set({ reference: null });
    get().setThrow(defaults);
  },
  launch: () =>
    set({
      trajectories: [flight(get())],
      isAnimating: true,
      isLanded: false,
      currentAnimPosition: null,
    }),
  stopAnimation: () => set({ isAnimating: false, isLanded: true, currentAnimPosition: null }),
}));
