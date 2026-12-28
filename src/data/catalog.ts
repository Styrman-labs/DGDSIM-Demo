import type { FlightNumbers } from '../physics/types';

// Public demo selection, checked against the individual product pages on 2026-12-28.
// Keep this replaceable independently of the calibration records. No catalog API,
// upstream database, images, branding assets or scraped descriptions are bundled.
export interface Mold extends FlightNumbers {
  id: string;
  brand: string;
  name: string;
  source: string;
}
const sources = {
  innova: ['Innova', 'https://proshop.innovadiscs.com/', '/'],
  discmania: ['Discmania', 'https://www.discmania.net/collections/', ''],
  axiom: ['Axiom', 'https://axiomdiscs.com/discs/', '/'],
  mvp: ['MVP', 'https://mvpdiscsports.com/discs/', '/'],
  discraft: ['Discraft', 'https://www.team.discraft.com/discs/', ''],
  latitude: ['Latitude 64°', 'https://latitude64.com/products/', ''],
  kastaplast: ['Kastaplast', 'https://www.kastaplast.com/products/', ''],
} as const;

function line(
  brand: keyof typeof sources,
  rows: [string, number, number, number, number, string?][],
): Mold[] {
  const [label, prefix, suffix] = sources[brand];
  return rows.map(([name, speed, glide, turn, fade, product]) => {
    const slug = name.toLowerCase();
    return {
      id: brand + '-' + slug,
      brand: label,
      name,
      speed,
      glide,
      turn,
      fade,
      source: prefix + (product ?? slug) + suffix,
    };
  });
}

// Speed, glide, turn, fade. Ratings describe one reference listing per mold.
// Alternate blends, retools and special editions may have other ratings.
export const catalog = [
  ...line('axiom', [
    ['Envy', 3, 3, 0, 2],
    ['Proxy', 3, 3, -1, 0.5],
    ['Hex', 5, 5, -1, 1],
    ['Pyro', 5, 4, 0, 2.5],
    ['Paradox', 5, 4, -4, 0],
    ['Crave', 6.5, 5, -1, 1],
    ['Rhythm', 7, 5, -2, 1],
    ['Insanity', 9, 5, -2, 1.5],
    ['Virus', 9, 5, -3.5, 1],
    ['Time-Lapse', 12, 5, -1, 2],
  ]),
  ...line('discraft', [
    ['Luna', 3, 3, 0, 3],
    ['Zone', 4, 3, 0, 3],
    ['Comet', 4, 5, -2, 1],
    ['Buzzz', 5, 4, -1, 1],
    ['Heat', 9, 6, -3, 1],
    ['Undertaker', 9, 5, -1, 2],
    ['Flick', 12, 3, 1, 5],
    ['Force', 12, 5, 0, 3],
    ['Zeus', 12, 5, -1, 3],
  ]),
  ...line('discmania', [
    ['P1', 2, 3, 0, 0],
    ['P2', 2, 3, 0, 1],
    ['MD1', 5, 6, 0, 0],
    ['MD3', 5, 5, 0, 1],
    ['FD', 7, 6, 0, 1],
    ['FD1', 7, 5, 0, 2],
    ['Essence', 8, 6, -2, 1],
    ['CD1', 9, 5, -1, 2],
    ['DD3', 12, 5, -1, 3],
    ['Cloudbreaker', 12, 5, -1, 3, 'cloud-breaker'],
  ]),
  ...line('innova', [
    ['Aviar', 2, 3, 0, 1, 'dx-aviar'],
    ['Roc', 4, 4, 0, 3, 'dx-roc-1'],
    ['Mako3', 5, 5, 0, 0, 'star-mako3'],
    ['Leopard', 6, 5, -2, 1, 'star-leopard'],
    ['TeeBird', 7, 5, 0, 2, 'star-teebird'],
    ['Firebird', 9, 3, 0, 4, 'star-firebird'],
    ['Roadrunner', 9, 5, -4, 1, 'star-roadrunner'],
    ['Sidewinder', 9, 5, -3, 1, 'star-sidewinder'],
    ['Wraith', 11, 5, -1, 3, 'star-wraith'],
    ['Destroyer', 12, 5, -1, 3, 'star-destroyer'],
  ]),
  ...line('kastaplast', [
    ['Berg', 1, 1, 0, 2, 'k1-berg'],
    ['Reko', 3, 3, 0, 1, 'k1-reko'],
    ['Svea', 5, 6, -1, 0, 'k1-svea'],
    ['Falk', 9, 6, -2, 1, 'k1-falk'],
    ['Lots', 9, 5, -1, 2, 'k1-lots'],
  ]),
  ...line('latitude', [
    ['Pure', 3, 3, -1, 1, 'opto-pure'],
    ['Fuse', 5, 6, -1, 0, 'opto-fuse'],
    ['River', 7, 7, -1, 1, 'retro-burst-river'],
    ['Explorer', 7, 5, 0, 2, 'opto-explorer'],
    ['Compass', 5, 5, 0, 1, 'opto-compass'],
    ['Diamond', 8, 6, -3, 1, 'opto-diamond'],
    ['Saint', 9, 7, -1, 2, 'opto-saint'],
    ['Grace', 11, 6, -1, 2, 'grand-grace'],
  ]),
  ...line('mvp', [
    ['Glitch', 1, 7, 0, 0],
    ['Watt', 2, 5, -0.5, 0.5],
    ['Reactor', 5, 5, -0.5, 1.5],
    ['Uplink', 5, 5, -3, 0.5],
    ['Detour', 5, 5, -2, 1],
    ['Relay', 6, 5, -2, 1],
    ['Volt', 8, 5, -0.5, 2],
    ['Tesla', 9, 5, -1, 2],
    ['Trail', 10, 5, -1, 1],
    ['Wave', 11, 5, -2, 2],
  ]),
];

const byId = new Map(catalog.map((m) => [m.id, m]));
export const ratingFields = ['speed', 'glide', 'turn', 'fade'] as const;

export function selectedMold(p: FlightNumbers & { moldId: string }) {
  const m = byId.get(p.moldId);
  return m && ratingFields.every((k) => p[k] === m[k]) ? m : undefined;
}

export function selectMold({ id, speed, glide, turn, fade }: Mold) {
  return {
    moldId: id,
    speed,
    glide,
    turn,
    fade,
    customDiameter: false,
    useStudies: true,
    fieldFit: false,
  };
}
