import { useEffect, useRef } from 'react';
import { useAppStore } from '@/store/app-store';
import { resolveMold } from '@/lib/mold';
import { releaseFor } from '@/lib/release';
import { releaseHeightFor } from '@/lib/height';
import { cfdUrl, paperUrl, tunnelUrl } from '@/data/calibration';

const sources = [
  [
    tunnelUrl,
    'Kamaruddin · Manchester, 2011',
    'Tables 4.1 and 5.6 give sample dimensions and wind-tunnel measurements.',
  ],
  [
    paperUrl,
    'Giljarhus, Gooding & Njærheim · 2022',
    'Disc shape, flight dynamics and three tracked Star Wraith throws. DGDSIM fitted its own coefficients to those throws.',
  ],
  [
    cfdUrl,
    'Giljarhus · Shotshaper',
    'Computed airflow samples and axial inertia for representative driver shapes.',
  ],
  [
    'https://techdisc.freshdesk.com/support/solutions/articles/153000074253-techdisc-metrics',
    'TechDisc · Throw metrics',
    'Spin estimates from release speed, radius and throwing style.',
  ],
  [
    'https://doi.org/10.1007/BF02844198',
    'Crowther & Potts · 2007',
    'Spin decay estimate adapted from a sports disc.',
  ],
  [
    'https://hdl.handle.net/10012/21590',
    'Turner · Waterloo, 2025',
    'Limits of modeling wobble in disc golf.',
  ],
  [
    'https://www.innovadiscs.com/tips/understanding-flight-numbers/',
    'Innova · Flight numbers',
    'How to interpret ratings across speed classes and brands.',
  ],
  [
    'https://udisc.com/blog/post/discs-explained-how-when-to-throw-putters',
    'UDisc · Throwing putters',
    'Technique guidance. The speed reductions for typical shots are our estimates.',
  ],
  [
    'https://rotations.berkeley.edu/the-rolling-disk/',
    'UC Berkeley · Rolling disk',
    'Ideal rolling mechanics. Grass resistance and impact losses are estimates.',
  ],
  [
    'https://www.innovadiscs.com/tips/get-rolling-the-fundamentals-of-throwing-rollers/',
    'Innova · Rollers',
    'How slope and grass can change a roller.',
  ],
  [
    'https://www.youtube.com/watch?v=Fwj7B3jGwUU',
    'Simon Lizotte · Does Armspeed Equal Distance?',
    'Field comparison for context. No distances are set from the video.',
  ],
] as const;

function Link({ href, children }: { href: string; children: string }) {
  return (
    <a
      className="text-emerald-300 underline underline-offset-4 decoration-emerald-300/40 hover:text-white"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  );
}

export function DataOverlay({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  // The dialog is modal. Read the selected throw without subscribing to each frame.
  const s = useAppStore.getState();
  const { mold, dimensions, study, active, method, field, inertiaKgM2, radiusM, coeffs } =
    resolveMold(s);
  const release = releaseFor(s);
  const mm = (value?: number) => (value === undefined ? 'Unknown' : value + ' mm');
  const dimSource = dimensions?.source ?? mold?.source;
  const manufacturer = dimSource && !dimSource.includes('infinitediscs.com');
  return (
    <dialog
      ref={ref}
      aria-labelledby="data-title"
      onCancel={onClose}
      className="m-auto w-[min(94vw,36rem)] max-h-[88dvh] backdrop:bg-black/65 rounded-2xl bg-zinc-900 text-zinc-200 text-sm leading-relaxed shadow-2xl border border-white/10"
    >
      <div className="sticky top-0 bg-zinc-900 flex items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
        <h2 id="data-title" className="font-semibold text-lg leading-tight text-white">
          Simulation data &amp; sources
        </h2>
        <button className="seg-btn min-w-16" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="p-5 space-y-5">
        <p>
          Use the estimated shape to compare releases. Two discs with the same stamp can fly
          differently. Plastic, wear, a few degrees of tilt or a gust can shift the landing by
          metres.
        </p>
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-white font-semibold">
              {mold ? mold.brand + ' ' + mold.name : 'Editable profile'}
            </h3>
            <span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-xs text-emerald-200">
              {method}
            </span>
          </div>
          <div className="text-xs flex gap-3 flex-wrap">
            {mold ? (
              <Link href={mold.source}>Manufacturer ratings</Link>
            ) : (
              'Ratings from the selected profile or your edits'
            )}
            {dimensions && dimSource && (
              <Link href={dimSource}>
                {manufacturer ? 'Manufacturer dimensions' : 'Dimensions via Infinite Discs'}
              </Link>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-2 text-xs">
            {[
              [
                'Diameter used',
                mm(Number((radiusM * 2000).toFixed(1))) +
                  ' · ' +
                  (s.customDiameter ? 'manual' : dimensions ? 'listed' : 'assumed'),
              ],
              ['Rim width', mm(dimensions?.rimMm)],
              ['Overall height', mm(dimensions?.heightMm)],
              ['Rim depth', mm(dimensions?.depthMm)],
              ['Weight setting', s.weightG + ' g'],
              [
                'Spin at release',
                Math.round(release.spinRpm) +
                  ' rpm · ' +
                  (s.spinLevel === 'rpm' ? 'manual' : 'estimated'),
              ],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg p-2.5 bg-white/5">
                <dt className="text-zinc-400">{label}</dt>
                <dd className="text-white tabular font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <p>
            Diameter sets the area exposed to airflow and affects the spin estimate and rotational
            inertia. Other listed dimensions describe the mold. We don't infer lift or fade from rim
            measurements alone.
          </p>
          {s.customDiameter && dimensions && (
            <p>You overrode the listed diameter of {mm(dimensions.diameterMm)}.</p>
          )}
          <p>
            {!active
              ? 'Lift, drag and turning moments come from the four ratings.'
              : field
                ? 'All six coefficients are fitted to three Star Wraith throws.'
                : active.kind === 'cfd'
                  ? 'Lift, drag and pitching moment come from a fit to simulated airflow around one disc shape. These are computer predictions.'
                  : 'The lift slope comes from a stationary wind-tunnel test. The other five coefficients come from the ratings model.'}{' '}
            {study?.note}
          </p>
          {mold?.id === 'innova-roc' && (
            <p>
              The historical Roc tested in the tunnel was 212 mm across. We use Innova’s current 217
              mm listing and omit the historical lift slope.
            </p>
          )}
          {mold?.id === 'innova-wraith' && (
            <p className="rounded-lg border border-amber-300/20 bg-amber-300/5 p-3 text-amber-100">
              The optional field fit used right-handed backhands at 24.2–24.7 m/s with a 4.8 m/s
              tailwind. It can turn too far right in calm air. No independent throws have verified
              this fit.
            </p>
          )}
          <p className="text-xs text-zinc-400">
            Coverage describes available inputs. There is no measured probability that a given throw
            will match the prediction.
          </p>
        </section>
        <details className="rounded-lg border border-white/10 p-3 text-xs">
          <summary className="cursor-pointer text-emerald-200 font-semibold">
            Current solver inputs
          </summary>
          <p className="mt-3">
            {release.velocityMps.toFixed(2)} m/s · {releaseHeightFor(s).toFixed(2)} m release ·{' '}
            {s.hyzerAngleDeg}° hyzer · {s.launchAngleDeg}° launch · {s.noseAngleDeg}° nose
          </p>
          <p className="mt-2">
            Axial inertia {inertiaKgM2.toFixed(6)} kg·m²,{' '}
            {active?.specificInertia
              ? 'scaled from the modeled shape'
              : 'estimated from mass and radius'}
            .
          </p>
          <dl className="mt-2 grid grid-cols-2 gap-x-4 tabular">
            {Object.entries(coeffs).map(([k, v]) => (
              <div className="flex justify-between gap-1" key={k}>
                <dt>{k.replace('_alpha', 'α')}</dt>
                <dd>{v.toFixed(5)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2">
            Lift, drag and moment use radians. These values include any estimated adjustments for
            dome, wear and plastic.
          </p>
        </details>
        <section className="space-y-2">
          <h3 className="font-semibold text-white">Where the prediction ends</h3>
          <p>
            {s.groundPhysics
              ? 'Ground physics is on. Carry ends at first ground or water contact. The final marker includes estimated skips, sliding, rolling and trunk deflections.'
              : 'Flight only is on. The prediction ends at the first ground or water contact and ignores obstacles.'}{' '}
            Ground physics uses one grass surface. Water stops the disc. Branches, baskets and
            buildings are scenery.
          </p>
          <p>
            Steady wind, a stable spin axis and estimated aerodynamics limit accuracy, especially
            for stalls, rollers and extreme angles. Fixed speed is useful for comparing discs.
            Typical shot also changes release speed and stance.
          </p>
        </section>
        <section className="space-y-3">
          <h3 className="font-semibold text-white">Research &amp; methods</h3>
          <ul className="space-y-3 text-xs">
            {sources.map(([url, label, detail]) => (
              <li key={url}>
                <Link href={url}>{label}</Link>
                <p className="mt-1 text-zinc-300">{detail}</p>
              </li>
            ))}
          </ul>
          <p className="text-xs">
            <Link href="https://creativecommons.org/licenses/by/4.0/">
              Giljarhus et al. article · CC BY 4.0
            </Link>
          </p>
          <p>
            <Link href="https://github.com/Styrman-labs/DGDSIM-Demo/blob/main/docs/flight-model.md">
              Equations and field comparisons
            </Link>
          </p>
        </section>
        <footer className="border-t border-white/10 pt-4 space-y-2 text-xs text-zinc-300">
          <h3 className="text-sm font-semibold text-white">Credits</h3>
          <p>
            <strong className="text-white">Jonas Pettersson</strong> conceived DGDSIM, directed the
            site’s development and pushed for a closer match to real disc flight.
          </p>
          <p>
            <strong className="text-white">ChatGPT · 6.3 Astra · Extra High effort</strong>{' '}
            researched the flight model, integrated the data and implemented and tested the
            simulator with Jonas.
          </p>
        </footer>
      </div>
    </dialog>
  );
}
