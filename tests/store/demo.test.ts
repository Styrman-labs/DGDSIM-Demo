import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  defaults,
  discs,
  key,
  loadPreferences,
  readPreferences,
  savePreferences,
} from '@/lib/preferences';
import { flight, useAppStore } from '@/store/app-store';

afterEach(() => {
  vi.unstubAllGlobals();
  useAppStore.setState(useAppStore.getInitialState(), true);
});
describe('Guest demo', () => {
  it('runs without storage or a network service', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('disabled');
      },
      setItem: () => {
        throw new Error('disabled');
      },
    });
    expect(loadPreferences()).toEqual(defaults);
    useAppStore.getState().setThrow({ velocityMps: 21 });
    const state = useAppStore.getState();
    expect(state.storageAvailable).toBe(false);
    expect(state.trajectories[0]?.totalDistanceM).toBeGreaterThan(0);
  });
  it('restores a custom disc, camera, wind and grip, excluding runtime data', () => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k),
      setItem: (k: string, v: string) => data.set(k, v),
    });
    const input = {
      ...defaults,
      throwType: 'LHFH' as const,
      velocityMps: 27,
      speed: 9.5,
      windSpeedMps: 4,
      cameraMode: 'follow' as const,
    };
    expect(savePreferences({ ...useAppStore.getState(), ...input })).toBe(true);
    expect(loadPreferences()).toEqual(input);
    expect(Object.keys(JSON.parse(data.get(key)!)).sort()).toEqual(Object.keys(defaults).sort());
  });
  it('ignores malformed and out-of-range data', () => {
    expect(readPreferences('{')).toEqual(defaults);
    expect(
      readPreferences(
        JSON.stringify({
          speed: -8,
          glide: 99,
          launch: 'hi',
          wobble: null,
          windHeadingDeg: 999,
          throwType: 'abc',
          cameraMode: 'xx',
        }),
      ),
    ).toEqual(defaults);
  });
  it('simulates all profiles and grips', () => {
    for (const d of discs)
      for (const type of ['RHBH', 'LHBH', 'RHFH', 'LHFH'] as const) {
        const result = flight({ ...defaults, ...d, throwType: type });
        expect(result.totalDistanceM).toBeGreaterThan(1);
        expect(result.landingPoint.z).toBeLessThanOrEqual(0);
      }
  });
  it('replaces the flight and cancels playback when settings change', () => {
    const store = useAppStore.getState();
    store.launch();
    store.launch();
    expect(useAppStore.getState().trajectories).toHaveLength(1);
    expect(useAppStore.getState().isAnimating).toBe(true);
    store.setThrow({ hyzerAngleDeg: -14 });
    expect(useAppStore.getState().isAnimating).toBe(false);
    store.reset();
    expect(useAppStore.getState().hyzerAngleDeg).toBe(defaults.hyzerAngleDeg);
  });
});
