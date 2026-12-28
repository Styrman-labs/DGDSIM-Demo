import { useState } from 'react';
import { discs, limits } from '@/lib/preferences';
import { useAppStore } from '@/store/app-store';
import { Section } from './Section';
import { SegGroup, SegItem } from './Seg';
import { Slider } from './Slider';

const fields = ['speed', 'glide', 'turn', 'fade'] as const;
export function DiscSelector() {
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
  const chosen = discs.find((d) => fields.every((k) => values[k] === d[k]));
  return (
    <>
      <Section title="Disc">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">
            {chosen?.name ?? 'Custom'}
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
              onChange={(v) => set({ [k]: v })}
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
              onClick={() => set({ speed: d.speed, glide: d.glide, turn: d.turn, fade: d.fade })}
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
          Setup carries over between discs. Wear, dome and plastic effects are estimates.
        </p>
      </Section>
    </>
  );
}
