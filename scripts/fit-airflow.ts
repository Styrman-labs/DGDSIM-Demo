// Recompute the low-incidence fits using local copies of the author's
// published numeric samples. See docs/calibration.md for provenance.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const directory = process.argv[2];
if (!directory) throw new Error('Supply the path to the study’s shotshaper/discs directory');

function fit(xs: number[], ys: number[]) {
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const x = mean(xs),
    y = mean(ys);
  const slope = mean(xs.map((v, i) => (v - x) * (ys[i]! - y))) / mean(xs.map((v) => (v - x) ** 2));
  return [y - slope * x, slope].map((v) => Number(v.toFixed(5)));
}
for (const id of ['cd1', 'cd5', 'fd2']) {
  // Read just the four numeric arrays. These files contain unindented
  // continuation lines and commented-out alternatives in the fd2 profile.
  const text = readFileSync(join(directory, id + '.yaml'), 'utf8').replace(/#.*/g, '');
  const samples: Record<string, number[]> = {};
  for (const [, key, values] of text.matchAll(/^(alpha|Cl|Cd|Cm):\s*\[([^\]]+)\]/gm)) {
    samples[key!] = values!.split(',').map((value) => (value.trim() ? Number(value) : NaN));
  }
  const indices = Array.from({ length: 9 }, (_, i) => samples.alpha!.indexOf(2 * i - 4));
  const read = (key: string) =>
    indices.map((i) => {
      const v = samples[key]?.[i];
      if (!Number.isFinite(v)) throw new Error('Missing sample for ' + id + ' ' + key);
      return v!;
    });
  const a = read('alpha').map((d) => (d * Math.PI) / 180);
  console.log(id, [
    ...fit(a, read('Cl')),
    ...fit(
      a.map((v) => v * (v + 0.1)),
      read('Cd'),
    ),
    ...fit(a, read('Cm')),
  ]);
}
