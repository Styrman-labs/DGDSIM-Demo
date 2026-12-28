import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  defaults,
  discs,
  key,
  loadPreferences,
  readPreferences,
  savePreferences,
} from '@/lib/preferences';
import { flight, showResult, useAppStore } from '@/store/app-store';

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
  it('restores only visible demo options and ignores stale hidden overrides', () => {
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
    expect(readPreferences(data.get(key)!)).toEqual(input);
    expect(loadPreferences()).toEqual({ ...defaults, velocityMps: 27, windSpeedMps: 4 });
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

describe('Shot setup and gameplay', () => {
  it('previews on request, hides the prediction during playback and leaves the real result visible', () => {
    const actions = useAppStore.getState();
    expect(showResult(useAppStore.getState())).toBe(false);
    actions.setThrow({ previewFlight: true });
    expect(showResult(useAppStore.getState())).toBe(true);
    expect(useAppStore.getState().isLanded).toBe(false);
    actions.launch();
    expect(showResult(useAppStore.getState())).toBe(false);
    actions.stopAnimation();
    expect(showResult(useAppStore.getState())).toBe(true);
  });
  it('splits the contribution of technique from equal-speed aerodynamics', () => {
    const typical = discs.map((d) => flight({ ...defaults, ...d }));
    const fixed = discs.map((d) => flight({ ...defaults, ...d, releaseMode: 'fixed' }));
    expect(new Set(fixed.map((f) => f.spinRadPerSec[0])).size).toBe(1);
    expect(typical[0]!.spinRadPerSec[0]!).toBeLessThan(typical[1]!.spinRadPerSec[0]!);
    expect(typical[3]!.totalDistanceM - typical[0]!.totalDistanceM).toBeGreaterThan(35);
    expect(fixed[3]!.totalDistanceM - fixed[0]!.totalDistanceM).toBeGreaterThan(15);
    expect(fixed[0]!.totalDistanceM).toBeGreaterThan(typical[0]!.totalDistanceM);
    expect(fixed[3]!.totalDistanceM).toBeCloseTo(typical[3]!.totalDistanceM);
    expect((fixed[0]!.spinRadPerSec[0]! * 30) / Math.PI).toBeCloseTo(1081, 0);
    expect(flight({ ...defaults, throwType: 'RHFH' }).spinRadPerSec[0]!).toBeCloseTo(
      -0.6 * typical[2]!.spinRadPerSec[0]!,
    );
  });
  it('preserves legacy absolute speeds and rejects invalid modifiers', () => {
    const p = readPreferences('{"velocityMps":23,"spinRpm":0,"wornIn":"yes","aimDeg":60}');
    expect(p).toEqual({ ...defaults, releaseMode: 'fixed', velocityMps: 23 });
    const edited = {
      ...defaults,
      aimDeg: -7.4,
      wornIn: true,
      pronouncedDome: true,
      weightG: 166,
      altitudeM: 1500,
      spinLevel: 'rpm',
      spinRpm: 950,
    };
    expect(readPreferences(JSON.stringify(edited))).toEqual(edited);
  });
  it('applies wear, dome, actual mass and air conditions to the trajectory', () => {
    const base = flight(defaults);
    expect(flight({ ...defaults, wornIn: true }).lateralDriftM).toBeGreaterThan(base.lateralDriftM);
    expect(flight({ ...defaults, pronouncedDome: true }).maxHeightM).toBeGreaterThan(
      base.maxHeightM,
    );
    expect(flight({ ...defaults, weightG: 150 }).maxHeightM).not.toBeCloseTo(base.maxHeightM);
    expect(flight({ ...defaults, altitudeM: 2000 }).maxHeightM).toBeLessThan(base.maxHeightM);
    expect(flight({ ...defaults, spinLevel: 'rpm', spinRpm: 900 }).spinRadPerSec[0]).toBeCloseTo(
      30 * Math.PI,
    );
  });
  it('shows results only at contact and clears the old shot on the next aim or throw', () => {
    const actions = useAppStore.getState();
    actions.launch();
    expect(useAppStore.getState().isLanded).toBe(false);
    actions.stopAnimation();
    expect(useAppStore.getState().isLanded).toBe(true);
    actions.launch();
    expect(useAppStore.getState().isLanded).toBe(false);
    actions.stopAnimation();
    actions.setThrow({ aimDeg: 5 });
    expect(useAppStore.getState().isLanded).toBe(false);
    expect(useAppStore.getState().isAnimating).toBe(false);
  });
});
