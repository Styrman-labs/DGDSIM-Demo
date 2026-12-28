import { useAppStore } from '@/store/app-store';
import { DiscSelector } from './DiscSelector';
import { ThrowPanel } from './ThrowPanel';
import { EnvPanel } from './EnvPanel';
import { SimControls } from './SimControls';
import { AimControl } from './AimControl';

interface MainPanelProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  onSimulate: () => void;
}

export function MainPanel({ isOpen, setIsOpen, onSimulate }: MainPanelProps) {
  const preview = useAppStore((s) => s.previewFlight);
  const active = useAppStore((s) => s.isAnimating);
  const set = useAppStore((s) => s.setThrow);
  const reset = useAppStore((s) => s.reset);
  if (!isOpen)
    return (
      <>
        <button className="glass open-settings" onClick={() => setIsOpen(true)}>
          Controls
        </button>
        <div className="quick-throw">
          <SimControls onSimulate={onSimulate} />
        </div>
      </>
    );
  return (
    <aside className="glass settings" aria-label="Flight setup">
      <div className="panel-title">
        <h2>Flight setup</h2>
        <button disabled={active} onClick={reset}>
          Reset
        </button>
        <button title="Hide controls" aria-label="Hide controls" onClick={() => setIsOpen(false)}>
          ×
        </button>
      </div>
      <fieldset disabled={active}>
        <DiscSelector />
        <ThrowPanel />
        <EnvPanel />
        <AimControl />
      </fieldset>
      <footer>
        <button
          className="preview"
          aria-pressed={preview}
          disabled={active}
          onClick={() => set({ previewFlight: !preview })}
        >
          Preview flight <span aria-hidden="true" />
        </button>
        <SimControls onSimulate={onSimulate} />
      </footer>
    </aside>
  );
}
