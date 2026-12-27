import { useAppStore } from '@/store/app-store';

export function SimControls({ onSimulate }: { onSimulate?: () => void }) {
  const isAnimating = useAppStore((s) => s.isAnimating);
  const { launch, stopAnimation } = useAppStore.getState();
  return (
    <div className="px-3 py-2.5">
      <button
        onClick={() => {
          if (isAnimating) stopAnimation();
          else launch();
          onSimulate?.();
        }}

        className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100 px-4 py-2.5 text-sm font-semibold text-white transition-all shadow-lg shadow-emerald-950/40"
      >
        {isAnimating ? 'Stop animation' : 'Simulate flight'}
      </button>
    </div>
  );
}
