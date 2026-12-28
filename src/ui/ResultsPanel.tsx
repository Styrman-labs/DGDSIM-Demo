import { useState } from 'react';
import { showResult, useAppStore } from '@/store/app-store';
import { basketMiss, landingSurface } from '@/scene/course';

const views = [
  ['orbit', 'Tee', 'M2 19h20M12 19V9m0 0L3 5v8l9-4Z'],
  ['follow', 'Follow', 'M3 16Q12 2 21 9m-5-5 5 5-6 3M5 20q4-7 11-5'],
  [
    'goToDisc',
    'Go to disc',
    'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  ],
] as const;
const more = [
  ['goToThrower', 'Go to thrower'],
  ['sideLeft', 'Left side'],
  ['sideRight', 'Right side'],
  ['overhead', 'Overhead'],
  ['cottage', 'Cottage'],
] as const;

function Cameras() {
  const [open, toggle] = useState(false);
  const mode = useAppStore((s) => s.cameraMode);
  const setMode = useAppStore((s) => s.setCameraMode);
  function choose(key: Parameters<typeof setMode>[0]) {
    setMode(key);
    document.querySelector('canvas')?.focus({ preventScroll: true });
  }
  const landed = useAppStore((s) => s.isLanded);
  return (
    <nav
      aria-label="Camera views"
      className="glass cameras"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') toggle(false);
      }}
    >
      {views.map(([key, label, icon]) => (
        <button
          key={key}
          aria-pressed={mode === key}
          disabled={key === 'goToDisc' && !landed}
          onClick={() => {
            choose(key);
            toggle(false);
          }}
        >
          <svg
            width="17"
            height="17"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d={icon} />
          </svg>
          {label}
        </button>
      ))}
      <button aria-expanded={open} aria-label="More views" onClick={() => toggle(!open)}>
        {more.find(([key]) => key === mode)?.[1] ?? (mode === 'free' ? 'Free' : 'Views')}
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <path d={open ? 'M1 4L6 9L11 4' : 'M1 8L6 3L11 8'} />
        </svg>
      </button>
      {open && (
        <div className="glass views">
          {more.map(([key, label]) => (
            <button
              key={key}
              aria-pressed={mode === key}
              onClick={() => {
                choose(key);
                toggle(false);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </nav>
  );
}

export function ResultsPanel({ show3D }: { show3D: boolean }) {
  const result = useAppStore((s) => s.trajectories[0])!;
  const landed = useAppStore((s) => s.isLanded);
  const visible = useAppStore(showResult);
  const saved = useAppStore((s) => s.storageAvailable);
  const miss = basketMiss(result.landingPoint);
  return (
    <div className="hud">
      {visible && (
        <section className="glass result" role="status">
          <div>
            <span>{landed ? 'Carry' : 'Preview · carry'}</span>
            <strong>{result.totalDistanceM.toFixed(1)} m</strong>
          </div>
          <div>
            <span>
              {landingSurface(result.landingPoint)} · {result.hangTimeS.toFixed(1)} s
            </span>
            <b>{miss.distance.toFixed(1)} m to basket</b>
            <small>{miss.description}</small>
          </div>
        </section>
      )}
      {!saved && <p className="hint">Changes stay in this session.</p>}
      {show3D && (
        <>
          <p className="hint">
            WASD move <i>·</i> Space / Shift up &amp; down <i>·</i> Drag to look <i>·</i> Click to
            aim
          </p>
          <Cameras />
        </>
      )}
    </div>
  );
}
