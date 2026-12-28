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
      className="glass guide m-auto w-[min(90vw,28rem)] backdrop:bg-black/50 p-6 space-y-4 overflow-auto"
    >
      <h2 id="help-title">Throw at Fjällvik</h2>
      <p>
        Pick one of four disc profiles. Drive speed sets the pace for a distance driver. The same
        thrower uses a shorter motion and less speed for slower discs. A positive release angle adds
        hyzer. Slide wind left for a tailwind or right for a headwind along the fairway.
      </p>
      <p>
        Tap the {show3D ? 'fairway' : 'overhead plot'} to aim. The dashed line marks your initial
        heading. Press the aim readout to center on the basket. Use Preview flight to compare
        changes before throwing.
      </p>
      {show3D && (
        <p>
          <strong>Move the camera</strong> with WASD. Space or E rises, Shift or Q descends. Drag to
          look around. Press F for mouse look and Escape to release the cursor. Scroll or pinch to
          fly towards or away from the view. Choose Follow to travel with the throw or Go to disc
          after landing. Moving takes over from any view. Tee returns you to the start.
        </p>
      )}
      <p>
        Flight ends at ground or water contact. Trees, buildings and the basket are scenery. These
        are estimates for a new 175 g disc, thrown right-handed backhand. Your settings stay in this
        browser.
      </p>
      <a
        href="https://github.com/Styrman-labs/DGDSIM-Demo/blob/main/docs/flight-model.md"
        className="block text-amber-200 underline"
        target="_blank"
        rel="noopener noreferrer"
      >
        Flight model and sources ↗
      </a>
      <button className="throw-button" onClick={onClose}>
        Close
      </button>
    </dialog>
  );
}
