import { useState } from 'react';
import { discs, limits } from '@/lib/preferences';
import { useAppStore } from '@/store/app-store';
import { Section } from './Section';
import { Slider } from './Slider';

const fields = ['speed', 'glide', 'turn', 'fade'] as const;
export function DiscSelector() {
  const speed = useAppStore((s) => s.speed),
    glide = useAppStore((s) => s.glide),
    turn = useAppStore((s) => s.turn),
    fade = useAppStore((s) => s.fade);
  const values = { speed, glide, turn, fade };
  const set = useAppStore((s) => s.setThrow);
  const [edit, setEdit] = useState(false);
  const chosen = discs.find((d) => fields.every((k) => values[k] === d[k]));
  return (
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
  );
}
