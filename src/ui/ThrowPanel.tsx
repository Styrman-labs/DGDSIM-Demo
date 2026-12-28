import { releaseFor } from '@/lib/release';
import { useAppStore } from '@/store/app-store';
import { Slider } from './Slider';

export function ThrowPanel() {
  const velocity = useAppStore((s) => s.velocityMps);
  const bank = useAppStore((s) => s.hyzerAngleDeg);
  const release = useAppStore((s) => releaseFor(s).velocityMps);
  const set = useAppStore((s) => s.setThrow);
  return (
    <>
      <Slider
        label="Drive speed"
        display={velocity + ' m/s'}
        min={10}
        max={38}
        step={1}
        value={velocity}
        onChange={(velocityMps) => set({ velocityMps })}
      />
      <p className="release-note">Right-hand backhand · {release.toFixed(1)} m/s release</p>
      <Slider
        label="Release angle"
        display={bank === 0 ? 'Flat' : Math.abs(bank) + '° ' + (bank < 0 ? 'anhyzer' : 'hyzer')}
        min={-30}
        max={30}
        step={1}
        value={bank}
        onChange={(hyzerAngleDeg) => set({ hyzerAngleDeg })}
      />
    </>
  );
}
