import { useAppStore } from '@/store/app-store';
import { Tooltip } from './Tooltip';
import { Slider } from './Slider';
import { Section } from './Section';
import { SegGroup, SegItem } from './Seg';
import type { ThrowType } from '@/physics/types';

function speedLabel(mps: number): string {
  if (mps <= 14) return 'Youth / casual';
  if (mps <= 18) return 'Recreational';
  if (mps <= 22) return 'Intermediate';
  if (mps <= 26) return 'Advanced';
  if (mps <= 30) return 'Club / semi-pro';
  return 'Pro / elite';
}

const THROW_TYPES: { value: ThrowType; label: string }[] = [
  { value: 'RHBH', label: 'RHBH' },
  { value: 'RHFH', label: 'RHFH' },
  { value: 'LHBH', label: 'LHBH' },
  { value: 'LHFH', label: 'LHFH' },
];

export function ThrowPanel() {
  const velocityMps = useAppStore((s) => s.velocityMps);
  const hyzerAngleDeg = useAppStore((s) => s.hyzerAngleDeg);
  const launchAngleDeg = useAppStore((s) => s.launchAngleDeg);
  const noseAngleDeg = useAppStore((s) => s.noseAngleDeg);
  const releaseHeightM = useAppStore((s) => s.releaseHeightM);
  const spinLevel = useAppStore((s) => s.spinLevel);
  const throwType = useAppStore((s) => s.throwType);
  const wobble = useAppStore((s) => s.wobble);
  const setThrow = useAppStore((s) => s.setThrow);

  const velocityMph = Math.round(velocityMps * 2.237);

  return (
    <>
      <Section title="Throw" defaultOpen>
        {/* Throw type */}
        <div>
          <label className="text-[11px] font-medium text-zinc-400 flex items-center gap-1 mb-1.5">
            Throw type
            <Tooltip text="Determines spin direction. Forehand and lefty backhand reverse the turn/fade curve." />
          </label>
          <SegGroup>
            {THROW_TYPES.map((t) => (
              <SegItem
                key={t.value}
                active={throwType === t.value}
                onClick={() => setThrow({ throwType: t.value })}
                title={t.label}
              >
                {t.label}
              </SegItem>
            ))}
          </SegGroup>
        </div>

        {/* Speed */}
        <Slider
          label="Speed"
          display={`${velocityMps} m/s · ${velocityMph} mph`}
          tooltip="Initial disc release speed. Higher speed activates the disc's high-speed turn characteristics."
          min={10}
          max={38}
          step={0.5}
          value={velocityMps}
          onChange={(v) => setThrow({ velocityMps: v })}
        />
        <div className="text-[10px] text-emerald-400/80 -mt-1 font-medium">
          {speedLabel(velocityMps)}
        </div>

        <Slider
          label="Hyzer"
          display={`${hyzerAngleDeg > 0 ? '+' : ''}${hyzerAngleDeg}°`}
          tooltip="Disc tilt at release. Positive = hyzer (left edge down for RHBH). Negative = anhyzer."
          min={-30}
          max={30}
          step={1}
          value={hyzerAngleDeg}
          onChange={(v) => setThrow({ hyzerAngleDeg: v })}
        />

        <Slider
          label="Launch angle"
          display={`${launchAngleDeg}°`}
          tooltip="Trajectory angle above horizontal at release. Sets the direction the disc travels."
          min={-5}
          max={25}
          step={1}
          value={launchAngleDeg}
          onChange={(v) => setThrow({ launchAngleDeg: v })}
        />
      </Section>
      <Section title="Advanced throw" defaultOpen={false}>
        <Slider
          label="Nose angle"
          display={`${noseAngleDeg > 0 ? '+' : ''}${noseAngleDeg}°`}
          tooltip="Disc pitch relative to flight path. Nose up (+) = stalls/balloons. Nose down (−) = disc stays fast."
          min={-5}
          max={15}
          step={0.5}
          value={noseAngleDeg}
          onChange={(v) => setThrow({ noseAngleDeg: v })}
        />

        <Slider
          label="Release height"
          display={`${releaseHeightM.toFixed(1)} m`}
          tooltip="Height of the disc at the moment of release."
          min={0.3}
          max={1.8}
          step={0.1}
          value={releaseHeightM}
          onChange={(v) => setThrow({ releaseHeightM: v })}
        />

        {/* Spin */}
        <div>
          <label className="text-[11px] font-medium text-zinc-400 flex items-center gap-1 mb-1.5">
            Spin
            <Tooltip text="Spin rate multiplier. Higher spin = more gyroscopic stability = disc holds its line longer before fading." />
          </label>
          <SegGroup>
            {(['low', 'normal', 'high'] as const).map((level) => (
              <SegItem
                key={level}
                active={spinLevel === level}
                onClick={() => setThrow({ spinLevel: level })}
              >
                {level}
              </SegItem>
            ))}
          </SegGroup>
        </div>

        {/* Wobble */}
        <Slider
          label="Wobble (OAT)"
          display={wobble === 0 ? 'Clean' : `${(wobble * 100).toFixed(0)}% off-axis`}
          tooltip="Off-axis torque from a bad release. Bleeds spin energy faster, reducing stability and distance."
          min={0}
          max={1}
          step={0.05}
          value={wobble}
          onChange={(v) => setThrow({ wobble: v })}
        />
        {wobble > 0.4 && (
          <div className="text-[10px] text-amber-400/90 -mt-1">
            Heavy wobble — significantly reduces distance
          </div>
        )}
      </Section>
    </>
  );
}
