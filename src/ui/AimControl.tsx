import { limits } from '@/lib/preferences';
import { basketMiss, HOLE_M, landingSurface } from '@/scene/course';
import { useAppStore } from '@/store/app-store';

export function AimControl({ show3D, open }: { show3D: boolean; open: boolean }) {
  const aim = useAppStore((s) => s.aimDeg);
  const setThrow = useAppStore((s) => s.setThrow);
  const active = useAppStore((s) => s.isAnimating);
  const landed = useAppStore((s) => s.isLanded);
  const result = useAppStore((s) => s.trajectories[0])!;
  const [min, max] = limits.aimDeg;
  const change = (a: number) =>
    setThrow({ aimDeg: Math.min(max, Math.max(min, Math.round(a * 10) / 10)) });
  const direction =
    aim === 0 ? 'Straight' : Math.abs(aim).toFixed(1) + '° ' + (aim < 0 ? 'left' : 'right');
  const miss = basketMiss(result.landingPoint);
  if (active) return null;

  return (
    <div
      className={
        'aim-panel panel-glass absolute left-1/2 -translate-x-1/2 rounded-xl text-zinc-100 p-2 text-xs tabular w-72 max-w-[94vw] ' +
        (open ? 'max-[900px]:hidden' : '')
      }
    >
      <div className="flex items-center justify-between px-1">
        <label htmlFor="aim-angle" className="font-semibold">
          Aim <span className="text-amber-300 ml-1">{direction}</span>
        </label>
        <button className="text-emerald-300 hover:text-white py-1 px-2" onClick={() => change(0)}>
          Center on basket
        </button>
      </div>
      <div className="flex items-center gap-2">
        <button
          className="seg-btn w-10 h-8"
          disabled={aim <= min}
          aria-label="Aim left"
          onClick={() => change(aim - 0.5)}
        >
          ◀
        </button>
        <input
          id="aim-angle"
          type="range"
          aria-label="Aim angle"
          aria-valuetext={direction}
          min={min}
          max={max}
          step={0.1}
          value={aim}
          disabled={active}
          onChange={(e) => change(e.target.valueAsNumber)}
        />
        <button
          className="seg-btn w-10 h-8"
          disabled={aim >= max}
          aria-label="Aim right"
          onClick={() => change(aim + 0.5)}
        >
          ▶
        </button>
      </div>
      <div className="text-center text-[11px] mt-1" role="status">
        {landed ? (
          <>
            <strong className="text-emerald-300">{result.totalDistanceM.toFixed(1)} m carry</strong>
            {' · '}
            {result.contact && (
              <>{Math.hypot(result.landingPoint.x, result.landingPoint.y).toFixed(1)} m final · </>
            )}
            {miss.distance.toFixed(1)} m to basket
            <div className="text-zinc-200">
              {landingSurface(result.landingPoint)} · {miss.description}
            </div>
          </>
        ) : (
          <>
            Tap the {show3D ? 'fairway' : 'overhead plot'} to aim · Basket {HOLE_M} m
          </>
        )}
      </div>
    </div>
  );
}
