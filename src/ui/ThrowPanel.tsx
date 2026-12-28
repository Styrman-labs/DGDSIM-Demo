import { releaseFor } from '@/lib/release';
import { athlete, releaseHeightFor } from '@/lib/height';
import { limits } from '@/lib/preferences';
import { useAppStore } from '@/store/app-store';
import { Tooltip } from './Tooltip';
import { Slider } from './Slider';
import { Section } from './Section';
import { SegGroup, SegItem } from './Seg';
import type { ThrowType } from '@/physics/types';

const THROW_TYPES: { value: ThrowType; label: string }[] = [
  { value: 'RHBH', label: 'RHBH' },
  { value: 'RHFH', label: 'RHFH' },
  { value: 'LHBH', label: 'LHBH' },
  { value: 'LHFH', label: 'LHFH' },
];
const standingHeight = (athlete.pelvis + athlete.neck + athlete.crown).toFixed(2);

export function ThrowPanel() {
  const velocityMps = useAppStore((s) => s.velocityMps);
  const hyzerAngleDeg = useAppStore((s) => s.hyzerAngleDeg);
  const launchAngleDeg = useAppStore((s) => s.launchAngleDeg);
  const noseAngleDeg = useAppStore((s) => s.noseAngleDeg);
  const releaseHeightM = useAppStore(releaseHeightFor);
  const autoHeight = useAppStore((s) => s.autoHeight);
  const groundPhysics = useAppStore((s) => s.groundPhysics);
  const spinLevel = useAppStore((s) => s.spinLevel);
  const throwType = useAppStore((s) => s.throwType);
  const wobble = useAppStore((s) => s.wobble);
  const setThrow = useAppStore((s) => s.setThrow);

  const typical = useAppStore((s) => s.releaseMode === 'typical');
  const speed = useAppStore((s) => releaseFor(s).velocityMps);
  const spin = useAppStore((s) => releaseFor(s).spinRpm);
  const style = useAppStore((s) => releaseFor(s).style);
  const backhand = throwType.endsWith('BH');
  const technique = {
    manual: 'Fixed release',
    standstill: backhand ? 'Standstill · fan grip' : 'Standstill flick',
    step: backhand ? 'One step · control grip' : 'One-step flick',
    drive: backhand ? 'Drive · power grip' : 'Forehand drive',
  }[style];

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

        <SegGroup>
          <SegItem active={typical} onClick={() => setThrow({ releaseMode: 'typical' })}>
            Typical shot
          </SegItem>
          <SegItem active={!typical} onClick={() => setThrow({ releaseMode: 'fixed' })}>
            Fixed speed
          </SegItem>
        </SegGroup>
        <Slider
          label={typical ? 'Drive speed' : 'Release speed'}
          display={`${velocityMps} m/s · ${Math.round(velocityMps * 2.237)} mph`}
          tooltip={
            typical
              ? 'Your distance drive sets the pace. Slower disc classes use a shorter motion and less speed.'
              : 'Keep the same release speed when switching discs.'
          }
          min={10}
          max={38}
          step={0.5}
          value={velocityMps}
          onChange={(v) => setThrow({ velocityMps: v })}
        />
        <div className="flex items-center justify-between text-[10px] text-zinc-200 tabular">
          <span>{technique}</span>
          <strong className="text-emerald-300">
            {speed.toFixed(1)} m/s · {Math.round(spin)} rpm
          </strong>
        </div>

        <Slider
          label="Hyzer"
          display={`${hyzerAngleDeg > 0 ? '+' : ''}${hyzerAngleDeg}°`}
          tooltip="Disc tilt at release. Positive = hyzer (left edge down for RHBH). Negative = anhyzer."
          min={limits.hyzerAngleDeg[0]}
          max={limits.hyzerAngleDeg[1]}
          step={1}
          value={hyzerAngleDeg}
          onChange={(v) => setThrow({ hyzerAngleDeg: v })}
        />

        <div>
          <SegGroup>
            <SegItem active={hyzerAngleDeg === 0} onClick={() => setThrow({ hyzerAngleDeg: 0 })}>
              Flat
            </SegItem>
            <SegItem active={hyzerAngleDeg === 10} onClick={() => setThrow({ hyzerAngleDeg: 10 })}>
              10° hyzer
            </SegItem>
            <SegItem
              active={
                groundPhysics && hyzerAngleDeg === -78 && launchAngleDeg === 0 && noseAngleDeg === 0
              }
              onClick={() =>
                setThrow({
                  hyzerAngleDeg: -78,
                  launchAngleDeg: 0,
                  noseAngleDeg: 0,
                  groundPhysics: true,
                })
              }
            >
              Roller
            </SegItem>
          </SegGroup>
          <p className="mt-1.5 text-[10px] leading-snug text-zinc-400">
            Roller sets −78° hyzer, zero launch and nose angles, and turns on ground physics.
          </p>
        </div>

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

        <div className="space-y-2">
          <Slider
            label="Release height"
            display={`${releaseHeightM.toFixed(2)} m`}
            tooltip={`The ${standingHeight} m thrower's hand sets the disc height above the fairway, including the 12 cm tee pad. Drag to override.`}
            min={limits.releaseHeightM[0]}
            max={limits.releaseHeightM[1]}
            step={0.01}
            value={releaseHeightM}
            onChange={(v) => setThrow({ releaseHeightM: v, autoHeight: false })}
          />
          <SegGroup>
            <SegItem active={autoHeight} onClick={() => setThrow({ autoHeight: true })}>
              Hand height
            </SegItem>
            <SegItem active={!autoHeight} onClick={() => setThrow({ autoHeight: false })}>
              Custom
            </SegItem>
          </SegGroup>
        </div>

        {/* Spin */}
        <div>
          <label className="text-[11px] font-medium text-zinc-400 flex items-center gap-1 mb-1.5">
            Spin
            <Tooltip text="Spin follows speed and throwing style. Set rpm to use your own measurement." />
          </label>
          <SegGroup>
            {(['low', 'normal', 'high', 'rpm'] as const).map((level) => (
              <SegItem
                key={level}
                active={spinLevel === level}
                onClick={() => setThrow({ spinLevel: level })}
              >
                {level === 'rpm' ? 'Set rpm' : level}
              </SegItem>
            ))}
          </SegGroup>
        </div>

        {spinLevel === 'rpm' && (
          <Slider
            label="Release spin"
            display={`${spin} rpm`}
            min={200}
            max={2200}
            step={10}
            value={spin}
            onChange={(spinRpm) => setThrow({ spinRpm })}
          />
        )}

        {/* Wobble */}
        <Slider
          label="Wobble (OAT)"
          display={wobble === 0 ? 'Clean' : `${(wobble * 100).toFixed(0)}%`}
          tooltip="A rough proxy for extra drag and spin loss just after release."
          min={0}
          max={1}
          step={0.05}
          value={wobble}
          onChange={(v) => setThrow({ wobble: v })}
        />
      </Section>
    </>
  );
}
