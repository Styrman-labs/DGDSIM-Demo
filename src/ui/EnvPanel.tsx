import { airDensityFromConditions } from '@/physics/atmosphere';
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
  const altitude = useAppStore((s) => s.altitudeM);
  const temp = useAppStore((s) => s.temperatureC);
  const humidity = useAppStore((s) => s.humidityPct);
  const density = airDensityFromConditions(altitude, temp, humidity / 100);
  const setEnvironment = useAppStore((s) => s.setThrow);

  const windSpeedKmh = Math.round(windSpeedMps * 3.6);
  const windDir = windDirectionLabel(windHeadingDeg);

  return (
    <>
      <Section title="Wind conditions" defaultOpen={false}>
        <Slider
          label="Wind"
          display={`${windSpeedMps.toFixed(1)} m/s · ${windSpeedKmh} km/h`}
          tooltip="Wind stays fixed on the course as you aim. A headwind increases airspeed and can cause more turn."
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
              <Tooltip text="0° blows from the basket to the tee. 90° blows from the right when facing the basket." />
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
        <p className="text-[11px] text-zinc-300">North points from the tee to the basket.</p>
      </Section>
      <Section title={`Air density · ${density.toFixed(3)} kg/m³`} defaultOpen={false}>
        <Slider
          label="Altitude"
          min={0}
          max={3000}
          step={50}
          value={altitude}
          display={`${altitude} m`}
          onChange={(altitudeM) => setEnvironment({ altitudeM })}
        />
        <Slider
          label="Temperature"
          min={-10}
          max={40}
          step={1}
          value={temp}
          display={`${temp} °C`}
          onChange={(temperatureC) => setEnvironment({ temperatureC })}
        />
        <Slider
          label="Relative humidity"
          min={0}
          max={100}
          step={5}
          value={humidity}
          display={`${humidity}%`}
          onChange={(humidityPct) => setEnvironment({ humidityPct })}
        />
      </Section>
    </>
  );
}
