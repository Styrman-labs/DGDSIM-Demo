import { catalog, selectMold } from '../src/data/catalog';
import { studies } from '../src/data/calibration';
import { resolveMold } from '../src/lib/mold';
import { simulateThrow } from '../src/lib/flight';
import { defaults } from '../src/lib/preferences';

const summary = catalog.flatMap((m) => {
  const hasStudy = studies.has(m.id);
  const modes =
    m.id === 'innova-wraith'
      ? ['ratings', 'study', 'field']
      : hasStudy
        ? ['ratings', 'study']
        : ['ratings'];
  return modes.flatMap((mode) =>
    [0, 10].map((hyzerAngleDeg) => {
      const p = {
        ...defaults,
        ...selectMold(m),
        useStudies: mode !== 'ratings',
        fieldFit: mode === 'field',
        releaseMode: 'fixed' as const,
        velocityMps: 24,
        autoHeight: false,
        releaseHeightM: 1.1,
        hyzerAngleDeg,
      };
      const f = simulateThrow(p);
      return {
        mold: m.name,
        model: resolveMold(p).method,
        hyzerAngleDeg,
        carryM: +f.totalDistanceM.toFixed(1),
        rightM: +f.lateralDriftM.toFixed(1),
        apexM: +f.maxHeightM.toFixed(1),
      };
    }),
  );
});
console.log('Fixed 24 m/s RHBH · level field · 175 g · 1.1 m · 8° launch · neutral nose · calm');
console.table(
  summary.filter((r) => !process.argv[2] || r.mold.toLowerCase() === process.argv[2].toLowerCase()),
);
