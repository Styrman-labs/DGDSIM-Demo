import { useAppStore } from '@/store/app-store';
import { DiscSelector } from './DiscSelector';
import { ThrowPanel } from './ThrowPanel';
import { EnvPanel } from './EnvPanel';
import { SimControls } from './SimControls';

interface MainPanelProps {
  onData: () => void;
  onToggleHelp: () => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  onSimulate: () => void;
}

/**
 * Right-hand control column. Single dark glass theme — the panels float
 * over the 3D scene.
 */
export function MainPanel({ onData, onToggleHelp, isOpen, setIsOpen, onSimulate }: MainPanelProps) {
  const preview = useAppStore((s) => s.previewFlight);
  const active = useAppStore((s) => s.isAnimating);
  const setThrow = useAppStore((s) => s.setThrow);
  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="panel-glass absolute top-4 right-4 z-20 rounded-xl px-3.5 py-2 text-xs font-medium text-zinc-300 hover:text-white transition-colors"
      >
        Controls
      </button>
    );
  }

  const toolBtn =
    'flex-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-zinc-400 hover:text-white hover:bg-white/[0.07] active:scale-[0.97] transition-all';

  return (
    <div className="absolute top-4 right-4 bottom-4 w-72 z-20 flex flex-col gap-2 pointer-events-none">
      {/* Toolbar */}
      <div className="panel-glass pointer-events-auto rounded-xl px-1.5 py-1 flex items-center gap-0.5">
        <button onClick={onToggleHelp} className={toolBtn} title="How to use the simulator">
          Help
        </button>
        <button onClick={onData} className={toolBtn} title="Simulation data and sources">
          Data
        </button>
        <button
          className={
            toolBtn + ' whitespace-nowrap' + (preview ? ' text-emerald-300 bg-white/10' : '')
          }
          aria-pressed={preview}
          disabled={active}
          title="Show the predicted flight while adjusting settings"
          onClick={() => setThrow({ previewFlight: !preview })}
        >
          {preview ? 'Preview on' : 'Preview off'}
        </button>
        <button onClick={() => setIsOpen(false)} className={toolBtn} title="Hide panel">
          Hide
        </button>
      </div>

      {/* Control sections */}
      <div className="panel-glass pointer-events-auto flex-1 overflow-y-auto rounded-xl">
        <DiscSelector onData={onData} />
        <ThrowPanel />
        <EnvPanel />
      </div>

      {/* Primary action */}
      <div className="panel-glass pointer-events-auto rounded-xl">
        <SimControls onSimulate={onSimulate} />
      </div>
    </div>
  );
}
