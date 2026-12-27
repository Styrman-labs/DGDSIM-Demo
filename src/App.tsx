import { useState, useEffect, lazy, Suspense } from 'react';
import { FlightChart } from '@/scene/FlightChart';
import { MainPanel } from '@/ui/MainPanel';
import { SimControls } from '@/ui/SimControls';
import { ResultsPanel } from '@/ui/ResultsPanel';
import { HelpOverlay } from '@/ui/HelpOverlay';
import { useAppStore } from '@/store/app-store';

const Scene = lazy(() => import('@/scene/Scene').then((m) => ({ default: m.Scene })));
function supportsWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}
const show3D = supportsWebGL();
const compact = window.matchMedia('(width < 900px)');
type Overlay = 'controls' | 'results' | 'scene';
function initialOverlay(): Overlay {
  return compact.matches ? 'scene' : 'controls';
}

function App() {
  const trajectories = useAppStore((s) => s.trajectories);
  const isAnimating = useAppStore((s) => s.isAnimating);
  const stopAnimation = useAppStore((s) => s.stopAnimation);

  // The desktop panels would cover each other and the entire tee on a phone.
  const [overlay, setOverlay] = useState(initialOverlay);
  useEffect(() => {
    const resize = () => setOverlay(initialOverlay());
    compact.addEventListener('change', resize);
    return () => compact.removeEventListener('change', resize);
  }, []);

  const [showHelp, setShowHelp] = useState(false);

  return (
    <div className="flex h-dvh w-screen overflow-hidden bg-zinc-950 relative">
      <div className="flex-1 min-w-0 relative">
        {show3D ? (
          <Suspense
            fallback={
              <div className="grid h-full place-items-center text-emerald-200">Loading Fjällvik…</div>
            }
          >
            <Scene
              trajectories={trajectories}
              isAnimating={isAnimating}
              animatingTrajectory={trajectories[0]?.points}
              onAnimationComplete={stopAnimation}
            />
          </Suspense>
        ) : (
          <FlightChart />
        )}

        <div className="absolute top-4 left-4 select-none pointer-events-none">
          <div className="text-xl font-extrabold tracking-tight leading-none text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)]">
            DGDSIM
          </div>
          <div className="text-[9px] font-semibold mt-1 tracking-[0.3em] uppercase text-white/50 drop-shadow">
            Fjällvik · Flight demo
          </div>
        </div>
      </div>

      <MainPanel
        onToggleHelp={() => setShowHelp((s) => !s)}
        isOpen={overlay === 'controls'}
        setIsOpen={(open) => setOverlay(open ? 'controls' : 'scene')}
        onSimulate={() => {
          if (compact.matches) setOverlay('scene');
        }}
      />

      <div className="absolute bottom-4 left-4 z-10 pointer-events-none">
        <div
          className={
            overlay === 'results'
              ? 'mb-2 max-h-[75dvh] overflow-y-auto pointer-events-auto'
              : 'max-[900px]:hidden'
          }
        >
          <ResultsPanel show3D={show3D} />
        </div>
        {overlay !== 'controls' && (
          <button
            className="min-[900px]:hidden panel-glass rounded-xl px-4 py-3 text-white text-xs pointer-events-auto"
            aria-expanded={overlay === 'results'}
            onClick={() => setOverlay(overlay === 'results' ? 'scene' : 'results')}
          >
            {overlay === 'results' ? 'Hide results' : 'Results'}
          </button>
        )}
      </div>
      {overlay === 'scene' && (
        <div className="absolute bottom-4 right-4 min-[900px]:hidden">
          <SimControls />
        </div>
      )}

      {showHelp && <HelpOverlay show3D={show3D} onClose={() => setShowHelp(false)} />}
    </div>
  );
}

export default App;
