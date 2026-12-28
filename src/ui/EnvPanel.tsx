import { useAppStore } from '@/store/app-store';
import { Slider } from './Slider';

export function EnvPanel() {
  const wind = useAppStore((s) => s.windSpeedMps * (s.windHeadingDeg === 180 ? -1 : 1));
  const set = useAppStore((s) => s.setThrow);
  return (
    <Slider
      label="Wind"
      display={!wind ? 'Calm' : Math.abs(wind) + ' m/s ' + (wind < 0 ? 'tailwind' : 'headwind')}
      min={-15}
      max={15}
      step={0.5}
      value={wind}
      onChange={(value) =>
        set({ windSpeedMps: Math.abs(value), windHeadingDeg: value < 0 ? 180 : 0 })
      }
    />
  );
}
