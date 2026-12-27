import { useEffect, useRef } from 'react';

export function HelpOverlay({ show3D, onClose }: { show3D: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="help-title"
      onCancel={onClose}
      className="m-auto w-[min(90vw,27rem)] backdrop:bg-black/50 rounded-xl text-sm text-zinc-200 bg-zinc-900 p-6 space-y-4"
    >
      <h2 id="help-title" className="text-lg font-semibold">
        Throw a disc at Fjällvik
      </h2>
      <p>
        Pick a disc profile or use <strong>Edit ratings</strong> to enter the four numbers on your disc.
        The line updates as you adjust your throw and the wind.
      </p>
      <p>
        RH and LH select your throwing hand. BH means backhand and FH means forehand. Try the same throw
        with different grips to see how spin changes the flight.
      </p>
      <p>
        Press <strong>Simulate flight</strong> to throw.{' '}
        {show3D ? (
          <>
            Drag to orbit and scroll or pinch to zoom. Choose <strong>Follow</strong> under Results to
            ride along.
          </>
        ) : (
          <>The upper plot shows drift. The lower plot shows height above the ground.</>
        )}
      </p>
      <p>
        This demo estimates flight until first ground contact on a level field. Trees and water are
        scenery. Your settings stay in this browser. Use Reset to restore defaults.
      </p>
      <button className="seg-btn w-full" onClick={onClose}>
        Close
      </button>
    </dialog>
  );
}
