import { useMemo } from 'react';
import { Tooltip } from './Tooltip';

export function Slider({
  label,
  tooltip,
  min,
  max,
  step,
  value,
  display,
  onChange,
}: {
  label: string;
  tooltip?: string;
  min: number;
  max: number;
  step: number;
  value: number;
  /** Formatted value shown on the right, e.g. "24 m/s · 54 mph". */
  display?: string;
  onChange: (v: number) => void;
}) {
  // Filled track painted as a gradient so no extra DOM is needed.
  const fill = useMemo(() => {
    const pct = ((value - min) / (max - min)) * 100;
    return `linear-gradient(to right, #34d399 ${pct}%, rgba(255,255,255,0.12) ${pct}%)`;
  }, [value, min, max]);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <label className="text-[11px] font-medium text-zinc-400 flex items-center gap-1">
          <span>{label}</span>
          {tooltip && <Tooltip text={tooltip} />}
        </label>
        {display && (
          <span className="text-[11px] font-semibold text-emerald-300 tabular whitespace-nowrap">
            {display}
          </span>
        )}
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ background: fill }}
        aria-label={label}
      />
    </div>
  );
}
