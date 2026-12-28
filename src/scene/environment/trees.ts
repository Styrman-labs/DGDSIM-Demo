import { terrainHeight } from './terrainShape';

// Keep the shared layout free of Three.js, including in the overhead fallback.
export function randomStream(seed: number) {
  function next() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  next.seed = () => seed;
  return next;
}

type Tree = {
  x: number;
  y: number;
  z: number;
  h: number;
  width: number;
  deciduous: boolean;
  foliageSeed: number;
};

function layout() {
  const rand = randomStream(7331);
  const trees: Tree[] = [];
  function tree(x: number, z: number, h: number, deciduous = false) {
    const y = terrainHeight(x, z) - 0.13;
    if (y < -0.22) return;
    const width = h * (0.75 + 0.46 * rand());
    trees.push({ x, y, z, h, width, deciduous, foliageSeed: rand.seed() });
    // Preserve the original sequence. Each broadleaf crown uses a palette
    // pick plus 14 clusters of 3 samples. Distant firs skip the model pick.
    const far = Math.abs(z) > 34 || Math.abs(x) > 90;
    const samples = deciduous ? 43 : far ? 4 : 5;
    for (let i = 0; i < samples; i++) rand();
  }
  for (let i = 0; i < 1000; i++) {
    const x = (rand() - 0.5) * 277,
      z = (rand() - 0.5) * 263;
    const distance = Math.hypot(x, z);
    if (distance > 142 || (Math.abs(x) < 105 && Math.abs(z) < 18 + 5 * Math.sin(0.08 * x)))
      continue;
    if (z < 0 && z > -86 && x > -90 && x < 82) continue;
    tree(x, z, 4.2 + rand() * 12, Math.abs(z) < 46 && rand() < 0.16);
  }
  // Frame the tee but leave an uninterrupted view over the inlet.
  for (const [x, z, h, b] of [
    [-71, -6.9, 8, 0],
    [-68, -8.7, 4.7, 1],
    [-65, -9, 8, 0],
    [-59, -13, 6, 0],
    [-57, -14, 4, 1],
    [-49, 13, 9, 1],
    [-58, 12, 11, 0],
    [-45, 11, 12, 0],
    [-21, 13, 8, 1],
    [9, 14, 10, 1],
    [-71, 6, 8, 0],
    [-67, 6, 5.5, 1],
    [-63, 8, 12, 0],
    [-70, 8, 13, 0],
    [-73, 7, 5, 0],
    [63, -15, 6, 1],
    [82, -12, 10, 0],
    [84, -10, 5.5, 1],
    [90, 11, 7, 1],
  ] as const)
    tree(x, z, h, b === 1);
  return { trees, understorySeed: rand.seed() };
}

export const { trees, understorySeed } = layout();
