import { SIM_DT_S } from '../src/physics';
import { defaults, discs } from '../src/lib/preferences';
import { simulateThrow } from '../src/lib/flight';
import { tracks, generic, fitted, replay } from '../tests/physics/field';

function carry(
  disc: (typeof discs)[number],
  velocityMps: number,
  releaseMode: 'typical' | 'fixed',
) {
  const s = { ...defaults, autoHeight: false, ...disc, velocityMps, releaseMode };
  const r = simulateThrow(s);
  return +r.totalDistanceM.toFixed(1);
}

console.log('Level field · carry in metres · RHBH · calm · 8° launch · 5° hyzer · 0° nose');
console.table(
  [17.8816, 22.352, 24, 26.8224, 31.2928].flatMap((v) =>
    (['fixed', 'typical'] as const).map((mode) => ({
      mode,
      'm/s': v,
      ...Object.fromEntries(discs.map((d) => [d.name, carry(d, v, mode)])),
    })),
  ),
);

console.log('Field calibration · downrange X and 2D track error in metres');
console.table(
  tracks.flatMap((t) =>
    Object.entries({ generic, fitted }).map(([model, coeffs]) => {
      const r = replay(t, coeffs);
      const squareErrors = t.xy.map(([x, y], i) => {
        const p = r.points[Math.round((i + 1) / SIM_DT_S)]!;
        return (p.x - x) ** 2 + (p.y - y) ** 2;
      });
      return {
        track: t.id,
        model,
        observedX: t.endX,
        predictedX: +r.landingPoint.x.toFixed(1),
        '1–4 s RMSE': +Math.sqrt(
          squareErrors.reduce((a, b) => a + b) / squareErrors.length,
        ).toFixed(2),
      };
    }),
  ),
);
