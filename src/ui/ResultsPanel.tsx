import { showResult, useAppStore } from '@/store/app-store';
import { basketMiss, HOLE_M, landingSurface } from '@/scene/course';
import { SegItem } from './Seg';
const views = [
  ['orbit', 'Orbit'],
  ['sideLeft', 'Side L'],
  ['sideRight', 'Side R'],
  ['follow', 'Follow'],
  ['overhead', 'Top'],
] as const;

export function ResultsPanel({ show3D }: { show3D: boolean }) {
  const result = useAppStore((s) => s.trajectories[0])!;
  const mode = useAppStore((s) => s.cameraMode),
    setMode = useAppStore((s) => s.setCameraMode);
  const saved = useAppStore((s) => s.storageAvailable);
  const reset = useAppStore((s) => s.reset);
  const landed = useAppStore((s) => s.isLanded);
  const visible = useAppStore(showResult);
  const active = useAppStore((s) => s.isAnimating);
  const drift = result.lateralDriftM;
  const miss = basketMiss(result.landingPoint);
  return (
    <div className="panel-glass rounded-xl p-3 w-64 pointer-events-auto space-y-2.5 text-zinc-200">
      {show3D && (
        <>
          <div className="grid grid-cols-2 gap-1">
            <SegItem
              active={landed && mode === 'goToDisc'}
              disabled={!landed}
              onClick={() => setMode('goToDisc')}
            >
              Go to disc
            </SegItem>
            <SegItem active={mode === 'goToThrower'} onClick={() => setMode('goToThrower')}>
              Go to thrower
            </SegItem>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {views.map(([key, label]) => (
              <SegItem
                key={key}
                active={mode === key || (key === 'follow' && !landed && mode === 'goToDisc')}
                onClick={() => setMode(key)}
              >
                {label}
              </SegItem>
            ))}
          </div>
        </>
      )}
      {!visible ? (
        <div className="text-center rounded-lg border border-white/10 bg-white/5 py-3 text-xs">
          <div className="text-amber-200 font-semibold mb-1">Basket · {HOLE_M} m</div>
          {active ? 'Throw in progress…' : 'The dashed line shows your aim.'}
        </div>
      ) : (
        <>
          <div className="text-center rounded-lg border border-white/10 bg-white/5 py-2">
            <div className="text-[10px] tracking-widest uppercase">
              {landed ? 'Carry' : 'Preview · carry'}
            </div>
            <strong className="block text-2xl tabular text-emerald-300">
              {result.totalDistanceM.toFixed(1)} m
            </strong>
            <div className="text-[11px] text-zinc-300">
              {Math.round(result.totalDistanceM * 3.281)} ft ·{' '}
              {Math.abs(drift) < 0.05
                ? 'On aim line'
                : Math.abs(drift).toFixed(1) + ' m ' + (drift > 0 ? 'right' : 'left') + ' of aim'}
            </div>
          </div>
          <div className="text-center text-[11px]">
            <strong className="block text-white text-sm">
              {miss.distance.toFixed(1)} m to basket
            </strong>
            {landingSurface(result.landingPoint)} · {miss.description}
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-center">
            {[
              ['Max height', result.maxHeightM.toFixed(1) + ' m'],
              ['Hang time', result.hangTimeS.toFixed(2) + ' s'],
            ].map(([label, value]) => (
              <div key={label} className="border border-white/10 rounded-lg py-2">
                <div className="text-[9px] tracking-wide uppercase">{label}</div>
                <strong className="tabular text-sm text-white">{value}</strong>
              </div>
            ))}
          </div>
        </>
      )}
      <div className="flex justify-between items-center gap-2 text-[10px]">
        <span className="text-zinc-300">
          {saved ? 'Settings saved on this device' : 'Storage unavailable · session only'}
        </span>
        <button className="seg-btn" onClick={reset}>
          Reset
        </button>
      </div>
    </div>
  );
}
