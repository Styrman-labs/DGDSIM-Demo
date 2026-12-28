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
      className="m-auto w-[min(90vw,27rem)] backdrop:bg-black/50 rounded-xl text-sm text-zinc-200 bg-zinc-900 p-6 space-y-4 overflow-y-auto"
    >
      <h2 id="help-title" className="text-lg font-semibold">
        Throw a disc at Fjällvik
      </h2>
      <p>
        Pick a disc profile or use <strong>Edit ratings</strong> to enter the four numbers on your
        disc. Tap the {show3D ? 'fairway' : 'overhead plot'} to set your initial direction. Use the
        aim slider’s arrow keys for 0.1° adjustments or center on the basket. The dashed line shows
        your heading. Wind and spin can carry the disc off that line. Turn on{' '}
        <strong>Preview</strong> to see the prediction as you adjust settings.
      </p>
      <p>
        RH and LH select your throwing hand. BH means backhand and FH means forehand.
        <strong> Typical shot</strong> sets a shorter motion and lower release speed for slower
        discs. Choose <strong>Fixed speed</strong> to compare discs at the same release. You can
        also set rpm under Advanced throw.
      </p>
      <p>
        Press <strong>Simulate flight</strong> to throw.{' '}
        {show3D ? (
          <>
            Drag to orbit and scroll or pinch to zoom. Choose <strong>Follow</strong> under Results
            to ride along. After landing, choose <strong>Go to disc</strong> to look back toward the
            basket.
          </>
        ) : (
          <>
            The upper plot shows the flight relative to the basket. The lower plot shows height
            above the ground.
          </>
        )}
      </p>
      <p>
        Flight ends at first ground or water contact. Trees, buildings and the basket are scenery.
        Flight ratings and shot speeds are estimates. Your settings stay in this browser. Use Reset
        to restore defaults.
      </p>
      <button className="seg-btn w-full" onClick={onClose}>
        Close
      </button>
    </dialog>
  );
}
