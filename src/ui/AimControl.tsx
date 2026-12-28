import { limits } from '@/lib/preferences';
import { useAppStore } from '@/store/app-store';

export function AimControl() {
  const aim = useAppStore((s) => s.aimDeg);
  const set = useAppStore((s) => s.setThrow);
  const [min, max] = limits.aimDeg;
  const change = (a: number) =>
    set({ aimDeg: Math.min(max, Math.max(min, Math.round(a * 10) / 10)) });
  const direction =
    aim === 0 ? 'Straight' : Math.abs(aim).toFixed(1) + '° ' + (aim < 0 ? 'left' : 'right');
  return (
    <div className="aim-panel">
      <div className="readout">
        <label htmlFor="aim-angle">Aim</label>
        <button title="Center on basket" aria-label="Center on basket" onClick={() => change(0)}>
          {direction}{' '}
          <svg
            width="15"
            height="15"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="6" />
            <path d="M10 0v7m0 6v7M0 10h7m6 0h7" />
          </svg>
        </button>
      </div>
      <div className="aim-track">
        <button disabled={aim <= min} aria-label="Aim left" onClick={() => change(aim - 0.5)}>
          ‹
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
          onChange={(e) => change(e.target.valueAsNumber)}
        />
        <button disabled={aim >= max} aria-label="Aim right" onClick={() => change(aim + 0.5)}>
          ›
        </button>
      </div>
    </div>
  );
}
