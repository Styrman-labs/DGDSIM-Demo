import { useState, useEffect, lazy, Suspense } from 'react';
import { FlightChart } from '@/scene/FlightChart';
import { MainPanel } from '@/ui/MainPanel';
import { ResultsPanel } from '@/ui/ResultsPanel';
import { HelpOverlay } from '@/ui/HelpOverlay';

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

function App() {
  const [controls, setControls] = useState(!compact.matches);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const resize = () => setControls(!compact.matches);
    compact.addEventListener('change', resize);
    return () => compact.removeEventListener('change', resize);
  }, []);

  return (
    <main
      className="relative h-dvh w-screen overflow-hidden bg-[#102322] text-white"
      data-controls={controls}
      data-view={show3D ? 'course' : 'plot'}
    >
      {show3D ? (
        <Suspense
          fallback={
            <div className="grid h-full place-items-center text-amber-100">Loading Fjällvik…</div>
          }
        >
          <Scene />
        </Suspense>
      ) : (
        <FlightChart />
      )}
      <header className="wordmark">
        <svg viewBox="0 0 46 36" width="46" height="36" fill="none" aria-hidden="true">
          <circle cx="27" cy="12" r="10" fill="#ffb745" />
          <path d="M1 30 14 12 23 23 28 17 42 30" stroke="#142b2e" strokeWidth="7" />
          <path d="M1 30 14 12 23 23 28 17 42 30" stroke="white" strokeWidth="3.1" />
          <path d="M12 32Q24 28 45 32Q27 31 12 34Z" fill="#ffb745" />
        </svg>
        <div>
          <h1>
            DGDSIM<span>-Demo</span>
          </h1>
          <p>
            Fjällvik <span>·</span> 150 m
          </p>
        </div>
        <button title="How to use the simulator" aria-label="Help" onClick={() => setHelp(true)}>
          ?
        </button>
        <div className="glass demo-note">
          <div>
            <strong>Free to use</strong> · Full simulator in development
          </div>
          {show3D && (
            <div className="camera-guide">
              <span className="key-guide">
                <kbd>W</kbd>
                <kbd>A</kbd>
                <kbd>S</kbd>
                <kbd>D</kbd>
                Move the camera
              </span>
              <span className="touch-guide">Drag to look around · Pinch to move</span>
            </div>
          )}
        </div>
      </header>
      <MainPanel
        isOpen={controls}
        setIsOpen={setControls}
        onSimulate={() => {
          if (compact.matches) setControls(false);
        }}
      />
      <ResultsPanel show3D={show3D} />
      {help && <HelpOverlay show3D={show3D} onClose={() => setHelp(false)} />}
    </main>
  );
}

export default App;
