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
        Compare flights at Fjällvik
      </h2>
      <p>
        Choose a named mold, a generic profile or use <strong>Edit ratings</strong> to enter the
        four numbers on your disc. Tap the {show3D ? 'fairway' : 'overhead plot'} to set your
        initial direction. Use the aim slider’s arrow keys for 0.1° adjustments or center on the
        basket. The dashed line shows your heading. Wind and spin can carry the disc off that line.
        Turn on <strong>Preview</strong> to see the prediction as you adjust settings.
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
        For a direct comparison, turn on Preview, choose Flat, then select Keep flight for
        comparison under Results. Switch to 10° hyzer to compare the new path with the blue one. The
        release height follows the thrower’s hand unless you change it in Advanced throw.
      </p>
      <p>
        <strong>Flight only</strong> ends at first ground or water contact.{' '}
        <strong>Ground physics</strong> adds tree trunks, skips, sliding and rolling on grass.
        Roller switches it on and changes the release angles. Water stops the disc in either mode.
      </p>
      <p>
        Open <strong>Data</strong> to see which measurements and estimates are used for your disc.
        Your settings stay in this browser. Use Reset to restore defaults.
      </p>
      <button className="seg-btn w-full" onClick={onClose}>
        Close
      </button>
    </dialog>
  );
}
