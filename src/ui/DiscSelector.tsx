import { useState } from 'react';
import { catalog, selectMold, selectedMold, ratingFields as fields } from '@/data/catalog';
import { geometry, studies } from '@/data/calibration';
import { diameterFor } from '@/lib/mold';
import { discs, limits } from '@/lib/preferences';
import { useAppStore } from '@/store/app-store';
import { Section } from './Section';
import { SegGroup, SegItem } from './Seg';
import { Slider } from './Slider';

const brands = [...new Set(catalog.map((m) => m.brand))];
export function DiscSelector({ onData }: { onData: () => void }) {
  const mold = useAppStore(selectedMold);
  const study = mold && studies.get(mold.id);
  const dims = mold && geometry.get(mold.id);
  const useStudies = useAppStore((s) => s.useStudies);
  const fieldFit = useAppStore((s) => s.fieldFit);
  const diameter = useAppStore(diameterFor);
  const customDiameter = useAppStore((s) => s.customDiameter);
  const ground = useAppStore((s) => s.groundPhysics);
  const level =
    !study || !useStudies
      ? 'Ratings model'
      : fieldFit
        ? 'Three-throw fit'
        : study.kind === 'cfd'
          ? 'CFD fit'
          : 'Tunnel lift slope';
  const speed = useAppStore((s) => s.speed),
    glide = useAppStore((s) => s.glide),
    turn = useAppStore((s) => s.turn),
    fade = useAppStore((s) => s.fade);
  const weight = useAppStore((s) => s.weightG);
  const dome = useAppStore((s) => s.pronouncedDome);
  const worn = useAppStore((s) => s.wornIn);
  const plastic = useAppStore((s) => s.plasticType);
  const values = { speed, glide, turn, fade };
  const set = useAppStore((s) => s.setThrow);
  const [edit, setEdit] = useState(false);
  const chosen = mold ? undefined : discs.find((d) => fields.every((k) => values[k] === d[k]));
  return (
    <>
      <Section title="Disc">
        <select
          aria-label="Select a disc mold"
          className="w-full rounded-lg bg-zinc-800 border border-white/10 px-2.5 py-2 text-sm text-white focus-visible:outline-emerald-300"
          value={mold?.id ?? ''}
          onChange={(event) => {
            const selected = catalog.find((m) => m.id === event.target.value);
            if (selected) {
              set(selectMold(selected));
              setEdit(false);
            } else set({ moldId: '', customDiameter: false, fieldFit: false });
          }}
        >
          <option value="">Choose a mold ({catalog.length})</option>
          {brands.map((brand) => (
            <optgroup key={brand} label={brand}>
              {catalog
                .filter((m) => m.brand === brand)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} · {m.speed} / {m.glide} / {m.turn} / {m.fade}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-semibold text-white">
            {mold ? (
              <>
                <span className="block font-normal text-xs text-zinc-300">{mold.brand}</span>
                {mold.name}
              </>
            ) : (
              (chosen?.name ?? 'Custom')
            )}
            {chosen?.name === 'Fairway' || chosen?.name === 'Distance' ? ' driver' : ''}
          </h2>
          <button
            aria-expanded={edit}
            className="text-xs text-emerald-300 hover:text-white"
            onClick={() => setEdit(!edit)}
          >
            {edit ? 'Done' : 'Edit ratings'}
          </button>
        </div>
        <div className="grid grid-cols-4 text-center gap-1">
          {fields.map((k) => (
            <div key={k} className="rounded-lg bg-white/5 py-1.5">
              <div className="text-[9px] tracking-wide uppercase text-zinc-300">{k}</div>
              <div className="text-white font-bold tabular">{values[k]}</div>
            </div>
          ))}
        </div>
        <button
          className="group w-full text-left text-xs leading-relaxed rounded-lg bg-black/20 py-2 px-2.5 border border-white/10 hover:border-emerald-300/60"
          onClick={onData}
          aria-label="Simulation data and sources"
        >
          <span className="flex justify-between gap-2">
            <strong className="text-emerald-200">{level}</strong>
            <span className="text-emerald-300">Sources ↗</span>
          </span>
          <span className="block text-zinc-300">
            {dims ? (dims.heightMm ? '4/4' : '2/4') + ' dimensions listed' : 'No mold dimensions'} ·{' '}
            {diameter} mm{customDiameter ? ' manual' : dims ? '' : ' assumed'}
          </span>
          <span className="block text-zinc-300">Estimated flight · actual results vary</span>
        </button>
        {study && (
          <div>
            <SegGroup>
              <SegItem
                active={!useStudies}
                onClick={() => set({ useStudies: false, fieldFit: false })}
              >
                Ratings
              </SegItem>
              <SegItem
                active={useStudies && !fieldFit}
                onClick={() => set({ useStudies: true, fieldFit: false })}
              >
                {study.kind === 'cfd' ? 'CFD fit' : 'Tunnel lift'}
              </SegItem>
            </SegGroup>
            {mold?.id === 'innova-wraith' && (
              <>
                <button
                  type="button"
                  className="seg-btn w-full mt-1"
                  aria-pressed={fieldFit}
                  data-active={fieldFit}
                  onClick={() => set({ useStudies: true, fieldFit: !fieldFit })}
                >
                  Experimental · Star Wraith fit
                </button>
                {fieldFit && (
                  <p className="text-[11px] mt-1 text-amber-200">
                    Only three throws in a 4.8 m/s tailwind. May turn too much in calm air.
                  </p>
                )}
              </>
            )}
          </div>
        )}
        {mold?.id === 'mvp-glitch' && weight > 154 && (
          <p className="text-amber-200 text-xs">
            MVP lists 140–154 g. Your setting is {weight} g. Adjust weight in Disc setup.
          </p>
        )}
        {edit && mold && (
          <p className="text-xs text-zinc-300">
            Changing ratings switches to a custom profile and clears the mold calibration.
          </p>
        )}
        {edit &&
          fields.map((k) => (
            <Slider
              key={k}
              label={'Disc ' + k}
              min={limits[k][0]}
              max={limits[k][1]}
              step={0.5}
              value={values[k]}
              display={String(values[k])}
              onChange={(v) => set({ [k]: v, moldId: '', fieldFit: false })}
            />
          ))}
        <div className="grid grid-cols-2 gap-1.5">
          {discs.map((d) => (
            <button
              type="button"
              className="seg-btn"
              key={d.name}
              aria-pressed={chosen === d}
              data-active={chosen === d}
              onClick={() =>
                set({
                  moldId: '',
                  fieldFit: false,
                  customDiameter: false,
                  speed: d.speed,
                  glide: d.glide,
                  turn: d.turn,
                  fade: d.fade,
                })
              }
            >
              {d.name}
            </button>
          ))}
        </div>
      </Section>
      <Section
        title={`Disc setup · ${weight} g${worn ? ' · worn' : ''}${dome ? ' · dome' : ''} · ${plastic}`}
        defaultOpen={false}
      >
        <Slider
          label="Weight"
          min={140}
          max={180}
          step={1}
          value={weight}
          display={`${weight} g`}
          onChange={(weightG) => set({ weightG })}
        />
        <div className="space-y-2">
          <Slider
            label="Diameter"
            min={limits.diameterMm[0]}
            max={limits.diameterMm[1]}
            step={0.5}
            value={diameter}
            display={diameter + ' mm'}
            onChange={(diameterMm) => set({ diameterMm, customDiameter: true })}
          />
          <button
            type="button"
            disabled={!customDiameter}
            className="text-xs text-emerald-300 disabled:text-zinc-300"
            onClick={() => set({ customDiameter: false })}
          >
            {customDiameter ? 'Restore ' : ''}
            {dims ? 'Listed diameter' : 'Assumed diameter'} · {dims?.diameterMm ?? 212} mm
          </button>
        </div>
        <SegGroup>
          <SegItem active={!worn} onClick={() => set({ wornIn: false })}>
            New
          </SegItem>
          <SegItem active={worn} onClick={() => set({ wornIn: true })}>
            Beat-in
          </SegItem>
        </SegGroup>
        <SegGroup>
          <SegItem active={!dome} onClick={() => set({ pronouncedDome: false })}>
            Standard top
          </SegItem>
          <SegItem active={dome} onClick={() => set({ pronouncedDome: true })}>
            More dome
          </SegItem>
        </SegGroup>
        <SegGroup>
          {(['TPU', 'TPE'] as const).map((type) => (
            <SegItem
              key={type}
              active={plastic === type}
              onClick={() => set({ plasticType: type })}
            >
              {type} plastic
            </SegItem>
          ))}
        </SegGroup>
        <p className="text-[11px] leading-relaxed text-zinc-300">
          Weight, wear, dome and plastic carry over between discs. Wear, dome and plastic effects
          are estimates.
        </p>
      </Section>
      <div className="px-4 py-3 border-b border-white/10 space-y-1.5">
        <SegGroup>
          <SegItem active={!ground} onClick={() => set({ groundPhysics: false })}>
            Flight only
          </SegItem>
          <SegItem active={ground} onClick={() => set({ groundPhysics: true })}>
            Ground physics
          </SegItem>
        </SegGroup>
        <p className="text-[11px] leading-relaxed text-zinc-300">
          {ground
            ? 'Includes estimated skips, slides, rolls and tree trunk hits. Water stops the disc.'
            : 'Ends at first ground or water contact. Ignores trees.'}
        </p>
      </div>
    </>
  );
}
