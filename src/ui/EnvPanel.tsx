import { useAppStore } from '@/store/app-store';
import { Tooltip } from './Tooltip';
import { Slider } from './Slider';
import { Section } from './Section';

function windDirectionLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(deg / 45) % 8;
  return dirs[idx] ?? 'N';
}

function WindCompass({ heading }: { heading: number }) {
  return (
    <div className="relative w-8 h-8 rounded-full border border-white/15 bg-black/30 flex-shrink-0 flex items-center justify-center">
      <div
        className="absolute w-0.5 h-3 bg-emerald-400 bottom-1/2 left-1/2 origin-bottom rounded-full"
        style={{ transform: `translateX(-50%) rotate(${heading}deg)` }}
      />
      <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 text-[8px] font-semibold text-zinc-500">
        N
      </span>
    </div>
  );
}

export function EnvPanel() {
  const windSpeedMps = useAppStore((s) => s.windSpeedMps);
  const windHeadingDeg = useAppStore((s) => s.windHeadingDeg);
  const setEnvironment = useAppStore((s) => s.setThrow);

  const windSpeedKmh = Math.round(windSpeedMps * 3.6);
  const windDir = windDirectionLabel(windHeadingDeg);

  return (
    <Section title="Wind conditions" defaultOpen={false}>
      <Slider
        label="Wind"
        display={`${windSpeedMps.toFixed(1)} m/s · ${windSpeedKmh} km/h`}
        tooltip="Wind speed. Headwind adds lift to overstable discs. Tailwind reduces effective airspeed."
        min={0}
        max={15}
        step={0.5}
        value={windSpeedMps}
        onChange={(v) => setEnvironment({ windSpeedMps: v })}
      />

      <div>
        <div className="flex items-baseline justify-between gap-2 mb-1.5">
          <label className="text-[11px] font-medium text-zinc-400 flex items-center gap-1">
            Wind direction
            <Tooltip text="0° = headwind (into the throw), 90° = crosswind from right, 180° = tailwind, 270° = crosswind from left." />
          </label>
          <span className="text-[11px] font-semibold text-emerald-300 tabular whitespace-nowrap">
            from {windDir} · {windHeadingDeg}°
          </span>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={350}
            step={10}
            value={windHeadingDeg}
            onChange={(e) => setEnvironment({ windHeadingDeg: parseInt(e.target.value, 10) })}
            aria-label="Wind direction"
            className="flex-1"
          />
          <WindCompass heading={windHeadingDeg} />
        </div>
      </div>
    </Section>
  );
}
