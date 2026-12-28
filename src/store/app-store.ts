import { surfaceHeightM } from '@/scene/course';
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

type Flight = SimulationResult & { id: string; color: string; isSelected: boolean };
interface State extends Preferences {
  trajectories: Flight[];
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
  return { ...simulateThrow(s, surfaceHeightM), id: 'flight', color: '#34e897', isSelected: false };
}
const initial = loadPreferences();
export const useAppStore = create<State>((set, get) => ({
  ...initial,
  storageAvailable: true,
  trajectories: [flight(initial)],
  isAnimating: false,
  isLanded: false,
  currentAnimPosition: null,
  setCurrentAnimPosition: (currentAnimPosition) => set({ currentAnimPosition }),
  setCameraMode: (cameraMode) => set({ cameraMode }),
  setThrow: (values) => {
    const next = { ...get(), ...values };
    set({
      ...values,
      cameraMode: values.cameraMode ?? (next.cameraMode === 'goToDisc' ? 'orbit' : next.cameraMode),
      trajectories: [flight(next)],
      isAnimating: false,
      isLanded: false,
      currentAnimPosition: null,
      storageAvailable: savePreferences(next),
    });
  },
  reset: () => get().setThrow(defaults),
  launch: () =>
    set({
      trajectories: [flight(get())],
      cameraMode: get().cameraMode === 'goToDisc' ? 'orbit' : get().cameraMode,
      isAnimating: true,
      isLanded: false,
      currentAnimPosition: null,
    }),
  stopAnimation: () => set({ isAnimating: false, isLanded: true, currentAnimPosition: null }),
}));
