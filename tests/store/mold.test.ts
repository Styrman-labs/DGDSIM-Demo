import { afterEach, describe, expect, it } from 'vitest';
import { catalog, selectMold, selectedMold } from '@/data/catalog';
import { geometry, studies, wraithFit } from '@/data/calibration';
import { resolveMold } from '@/lib/mold';
import { defaults, readPreferences } from '@/lib/preferences';
import { releaseFor } from '@/lib/release';
import { simulateThrow } from '@/lib/flight';
import { courseContact, TEE_X } from '@/scene/course';
import { trees } from '@/scene/environment/trees';
import { useAppStore } from '@/store/app-store';
import { getAeroCoefficients, momentOfInertia } from '@/physics';

const pick = (id: string) => ({ ...defaults, ...selectMold(catalog.find((d) => d.id === id)!) });
afterEach(() => useAppStore.setState(useAppStore.getInitialState(), true));

describe('Mold selection and evidence', () => {
  it('resolves unique, sourced catalog entries with consistent dimensions and no orphan calibrations', () => {
    const ids = new Set(catalog.map((m) => m.id));
    expect(ids.size).toBe(catalog.length);
    for (const id of [...geometry.keys(), ...studies.keys()]) expect(ids.has(id)).toBe(true);
    for (const m of catalog) {
      expect(new URL(m.source).protocol).toBe('https:');
      const p = pick(m.id);
      expect(readPreferences(JSON.stringify(p))).toEqual(p);
      const { dimensions: d, radiusM } = resolveMold(p);
      if (d) {
        expect(new URL(d.source ?? m.source).protocol).toBe('https:');
        expect(d.diameterMm).toBeGreaterThanOrEqual(210);
        expect(d.diameterMm).toBeLessThanOrEqual(220);
        expect(d.rimMm).toBeLessThan(d.diameterMm / 6);
        if (d.depthMm) expect(d.heightMm).toBeGreaterThan(d.depthMm);
        expect(radiusM).toBeCloseTo(d.diameterMm / 2000, 9);
      }
    }
  });
  it('keeps the catalog identity on reload, never infers it from numbers and drops stale IDs', () => {
    const p = { ...pick('innova-wraith'), fieldFit: true };
    expect(readPreferences(JSON.stringify(p))).toEqual(p);
    for (const q of [
      { ...p, turn: 0 },
      { ...p, moldId: 'unknown' },
      { ...p, moldId: '' },
    ]) {
      expect(selectedMold(q)).toBeUndefined();
      expect(resolveMold(q).coeffs).toEqual(getAeroCoefficients(q, q));
      const saved = readPreferences(JSON.stringify(q));
      expect(saved.moldId).toBe('');
      expect(saved.fieldFit).toBe(false);
    }
    expect(selectedMold(defaults)).toBeUndefined();
    expect(resolveMold(defaults).dimensions).toBeUndefined();
    expect(resolveMold(pick('innova-roc')).study).toBeUndefined();
  });
  it('keeps the Wraith field fit opt-in and applies setup changes once', () => {
    const p = pick('innova-wraith');
    expect(resolveMold(p).coeffs).not.toEqual(wraithFit);
    const fitted = { ...p, fieldFit: true };
    expect(resolveMold(fitted).coeffs).toEqual(wraithFit);
    expect(resolveMold({ ...fitted, wornIn: true }).coeffs.CM0).toBeCloseTo(wraithFit.CM0 - 0.0025);
    expect(resolveMold({ ...fitted, pronouncedDome: true }).coeffs.CL0).toBeCloseTo(
      wraithFit.CL0 + 0.009,
    );
    expect(resolveMold({ ...fitted, useStudies: false }).coeffs).toEqual(getAeroCoefficients(p, p));
  });
  it('uses the stated lift slope per radian while preserving generic pitching moment', () => {
    const p = pick('innova-aviar');
    const { coeffs } = resolveMold(p);
    expect(coeffs).toEqual({ ...getAeroCoefficients(p, p), CL_alpha: (0.044 * 180) / Math.PI });
  });
  it('uses diameter for inertia, rpm and the trajectory with a manual override', () => {
    const p = pick('latitude-fuse');
    const q = { ...p, customDiameter: true, diameterMm: 210 };
    expect(resolveMold(p).inertiaKgM2).toBeCloseTo(momentOfInertia(0.175, 0.1095), 9);
    expect(releaseFor(q).spinRpm / releaseFor(p).spinRpm).toBeCloseTo(219 / 210, 7);
    expect(simulateThrow(q).totalDistanceM).not.toBeCloseTo(simulateThrow(p).totalDistanceM);
    expect(releaseFor({ ...q, spinLevel: 'rpm', spinRpm: 880 }).spinRpm).toBe(880);
  });
  it('retains the CFD stability ordering in the published comparison setup', () => {
    function run(id: string) {
      return simulateThrow({
        ...pick(id),
        releaseMode: 'fixed',
        velocityMps: 26,
        autoHeight: false,
        releaseHeightM: 1.5,
        hyzerAngleDeg: 8,
        launchAngleDeg: 10,
        spinLevel: 'rpm',
        spinRpm: (26 * 5.2 * 30) / Math.PI,
      });
    }
    expect(run('innova-firebird').lateralDriftM).toBeLessThan(-5);
    expect(run('innova-roadrunner').lateralDriftM).toBeGreaterThan(5);
    expect(resolveMold(pick('innova-firebird')).inertiaKgM2).toBeCloseTo(0.175 * 0.007485, 9);
  });
  it('simulates every mold at flat and hyzer release, and a roller through to rest', () => {
    for (const mold of catalog) {
      const p = pick(mold.id);
      for (const hyzerAngleDeg of [0, 10, -78]) {
        const roller = hyzerAngleDeg === -78;
        const r = simulateThrow({
          ...p,
          hyzerAngleDeg,
          groundPhysics: roller,
          launchAngleDeg: roller ? 0 : 8,
        });
        expect(r.totalDistanceM).toBeGreaterThan(1);
        expect(r.landingPoint.z).toBeCloseTo(0);
        if (roller) expect(r.contact?.rollM).toBeGreaterThan(1);
        else expect(r.contact).toBeUndefined();
      }
    }
  });
  it('uses the same tree positions in both views and deflects from a course trunk', () => {
    expect(courseContact.trees.length).toBe(trees.length);
    const trunk = courseContact.trees.find((t) => t.x === 30 && t.y === 11)!;
    expect(trees.find((t) => t.x === trunk.x + TEE_X && t.z === trunk.y)).toBeDefined();
    // The flight turns right before the trunk, so aim slightly left of it.
    const p = { ...defaults, hyzerAngleDeg: 0, aimDeg: 18.8, launchAngleDeg: 3 };
    const f = simulateThrow({ ...p, groundPhysics: true }, () => 0, courseContact);
    expect(f.contact?.treeHits).toBeGreaterThan(0);
    expect(f.totalDistanceM).toBeLessThan(simulateThrow(p).totalDistanceM);
  });
  it('pins a preview for comparison and clears the reference on reset', () => {
    const store = useAppStore.getState();
    store.toggleReference();
    expect(useAppStore.getState().reference).toBeNull();
    store.setThrow({ ...pick('axiom-hex'), previewFlight: true, hyzerAngleDeg: 0 });
    store.toggleReference();
    store.setThrow({ hyzerAngleDeg: 10 });
    const { reference, trajectories } = useAppStore.getState();
    expect(reference?.label).toContain('Hex · 0°');
    expect(reference?.flight.totalDistanceM).not.toBeCloseTo(trajectories[0]!.totalDistanceM);
    store.reset();
    expect(useAppStore.getState().reference).toBeNull();
  });
});
