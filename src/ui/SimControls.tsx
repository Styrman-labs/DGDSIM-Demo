import { useAppStore } from '@/store/app-store';

export function SimControls({ onSimulate }: { onSimulate: () => void }) {
  const active = useAppStore((s) => s.isAnimating);
  const { launch, stopAnimation } = useAppStore.getState();
  return (
    <button
      className="throw-button"
      onClick={() => {
        if (active) stopAnimation();
        else launch();
        onSimulate();
      }}
    >
      <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M4 3L16 10L4 17Z" />
        {active && <path d="M16 3H18V17H16Z" />}
      </svg>
      {active ? 'Skip to landing' : 'Simulate flight'}
    </button>
  );
}
