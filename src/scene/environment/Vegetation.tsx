import { useEffect, useMemo } from 'react';
import {
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  Vector3,
  Matrix4,
  Euler,
  Quaternion,
  InstancedMesh,
  MeshStandardMaterial,
  DoubleSide,
  DodecahedronGeometry,
  IcosahedronGeometry,
  CylinderGeometry,
} from 'three';
import { cabin, terrainHeight, trailDistance, yardRadius, LAKE_LEVEL_M } from './terrainShape';
import { fbm2 } from './noise';

function randomStream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const circle = 2 * Math.PI;
type Point = [number, number, number];
class Leaves {
  positions: number[] = [];
  colors: number[] = [];
  face(a: Point, b: Point, c: Point, value: number) {
    this.positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.colors.push(value, value, value);
  }
  finish() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    return g;
  }
}

// Each crown is made of bowed fans of needles, with a notched hanging
// margin and an upward tip. Vary the whorl offset to break concentric rings.
function spruce(seed: number, far = false) {
  const rand = randomStream(seed);
  const g = new Leaves();
  const tiers = far ? 7 : 13;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const h = 0.2 + t * 0.8;
    const n = far ? 6 : 9;
    const angle = i * 2.39;
    for (let j = 0; j < n; j++) {
      const a = angle + (circle * j) / n;
      const r = (0.145 + 0.063 * rand()) * Math.pow(1 - t, 0.72);
      const tint = 0.34 + 0.84 * t + 0.36 * rand();
      const point = (u: number, w: number, y: number): Point => [
        r * (u * Math.cos(a) - w * Math.sin(a)),
        h + y * (1 - t * 0.58),
        r * (u * Math.sin(a) + w * Math.cos(a)),
      ];
      const peak = point(0, 0, 0.165);
      const left = point(0.68, -0.46, -0.018);
      const right = point(0.68, 0.46, -0.018);
      const spine = point(1, 0, -0.045 * rand());
      g.face(peak, spine, left, tint);
      g.face(peak, right, spine, tint * 0.86);
      if (!far) {
        for (const s of [-1, 1]) {
          const tip = point(1.05, 0.23 * s, -0.056 * rand() - 0.022);
          const base = point(0.34, 0, 0.106);
          g.face(base, tip, spine, tint * 0.88);
          g.face(base, s < 0 ? left : right, tip, tint * 0.7);
          g.face(point(0.56, 0.13 * s, 0.042), point(0.91, 0.42 * s, -0.067), tip, tint * 0.73);
        }
      }
    }
  }
  return g.finish();
}

function tuft() {
  const g = new Leaves(),
    rand = randomStream(71);
  for (let i = 0; i < 8; i++) {
    const x = rand() - 0.5,
      z = rand() - 0.5,
      h = 0.35 + rand() * 0.65;
    const a = rand() * circle,
      u = 0.034 * Math.sin(a),
      v = 0.034 * Math.cos(a);
    g.face(
      [x - u, 0, z - v],
      [x + u, 0, z + v],
      [x * 1.52 + 0.22, h, z * 1.46],
      0.54 + rand() * 0.7,
    );
  }
  return g.finish();
}

function batch(geometry: BufferGeometry, capacity: number, shadow = true) {
  const material = new MeshStandardMaterial({
    roughness: 1,
    flatShading: true,
    side: DoubleSide,
    vertexColors: !!geometry.attributes.color,
  });
  const mesh = new InstancedMesh(geometry, material, capacity);
  mesh.count = 0;
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  const m = new Matrix4(),
    q = new Quaternion(),
    v = new Vector3(),
    s = new Vector3(),
    rot = new Euler();
  function add(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: Color,
    yaw = 0,
    tilt = 0,
    lean = 0,
  ) {
    if (mesh.count >= capacity) throw new RangeError('Planting batch capacity exceeded');
    q.setFromEuler(rot.set(tilt, yaw, lean, 'YXZ'));
    mesh.setMatrixAt(mesh.count, m.compose(v.set(x, y, z), q, s.set(w, h, d)));
    mesh.setColorAt(mesh.count++, color);
  }
  return { mesh, add };
}

function plant() {
  const rand = randomStream(7331);
  const detail = randomStream(412);
  const pick = (palette: string[]) => new Color(palette[Math.floor(rand() * palette.length)]!);
  const trunks = batch(new CylinderGeometry(0.56, 1, 1, 6), 1800);
  const firs = [
    batch(spruce(12), 500),
    batch(spruce(23), 500),
    batch(spruce(41, true), 1400, false),
  ];
  const leaves = batch(new DodecahedronGeometry(1), 3700);
  const twigs = batch(new CylinderGeometry(0.23, 1, 1, 5), 1700, false);
  const sprays = batch(new IcosahedronGeometry(1), 7600, false);
  const stones = batch(new IcosahedronGeometry(1), 1350);
  const grasses = batch(tuft(), 21000, false);
  const blooms = batch(new IcosahedronGeometry(1), 4200, false);
  const pines = ['#244e43', '#285843', '#376756', '#254e41', '#386345', '#203f39'];
  const birch = ['#ebae40', '#b1b84e', '#e19c27', '#df702a', '#c68b28', '#b8ab32'];
  function tree(x: number, z: number, h: number, deciduous = false) {
    const y = terrainHeight(x, z) - 0.13;
    if (y < -0.22 || trailDistance(x, z) < 1.6 || yardRadius(x, z) < 6.2) return;
    const width = h * (0.75 + 0.46 * rand());
    const far = Math.abs(z) > 34 || Math.abs(x) > 90;
    trunks.add(
      x,
      y + 0.35 * h,
      z,
      h * 0.014,
      h * 0.73,
      h * 0.014,
      new Color(deciduous ? '#c4b397' : '#493429'),
    );
    if (!deciduous) {
      const tint = pick(pines).multiplyScalar(0.7 + rand() * 0.6);
      firs[far ? 2 : rand() > 0.5 ? 0 : 1]!.add(
        x,
        y,
        z,
        width,
        h,
        width,
        tint,
        rand() * circle,
        0,
        (rand() - 0.5) * 0.069,
      );
      return;
    }
    const tone = pick(birch);
    // Narrow forks and small sunlit leaf clusters outline the closer birches.
    // A separate random sequence keeps scenery fixed when adding fine detail.
    if (!far) {
      for (let j = 0; j < 5; j++) {
        const yaw = j * 2.4;
        const reach = h * 0.091;
        const rise = h * 0.26;
        twigs.add(
          x + (Math.sin(yaw) * reach) / 2,
          y + h * (0.41 + 0.036 * j),
          z + (Math.cos(yaw) * reach) / 2,
          h * 0.009,
          Math.hypot(reach, rise),
          h * 0.009,
          new Color('#968065'),
          yaw,
          Math.atan2(reach, rise),
        );
      }
      for (let j = 0; j < 21; j++) {
        const a = circle * rand();
        const f = rand();
        const r = h * (0.14 + 0.12 * rand()) * Math.sqrt(1 - f);
        const size = h * (0.044 + 0.043 * rand());
        const cx = x + Math.cos(a) * r,
          cy = y + h * (0.45 + f * 0.49),
          cz = z + Math.sin(a) * r;
        for (let k = 0; k < 5; k++) {
          const angle = (k * circle) / 5 + a;
          const radius = size * (0.29 + detail() * 0.29);
          sprays.add(
            cx + Math.cos(angle) * size * 0.85,
            cy + (detail() - 0.4) * size,
            cz + Math.sin(angle) * size * 0.85,
            radius * 1.3,
            radius,
            radius,
            tone.clone().multiplyScalar(0.65 + f * 0.72 + detail() * 0.65),
            angle,
            detail(),
          );
        }
        leaves.add(
          cx,
          cy,
          cz,
          size,
          size * 1.1,
          size,
          tone.clone().multiplyScalar(0.61 + f * 0.56 + rand() * 0.28),
          a,
          rand(),
        );
      }
    }
    for (let k = 0; k < 14; k++) {
      const a = k * 2.4,
        r = h * 0.157 * Math.sqrt(1 - k / 14);
      const radius = h * (0.095 + rand() * 0.089);
      leaves.add(
        x + Math.sin(a) * r,
        y + h * (0.48 + k * 0.032),
        z + Math.cos(a) * r,
        radius,
        radius * 1.34,
        radius,
        tone.clone().multiplyScalar(0.42 + (0.68 * k) / 14 + rand() * 0.32),
        a,
        rand(),
      );
    }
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
    [-73, -7.5, 9.5, 0],
    [-70, -9.5, 6, 1],
    [-65, -13.1, 10, 0],
    [-61, -15.1, 6, 0],
    [-56, -15.8, 4.5, 1],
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
    [-34, -30.7, 9, 0],
    [-38, -30.4, 7.3, 1],
    [-32, -29.4, 12, 0],
    [-29.5, -26.3, 8.4, 0],
    [-29, -22, 5.7, 1],
    [-30.4, -19, 7.6, 0],
    [-34, -17.2, 5.5, 0],
    [-37.6, -16.7, 6.3, 1],
    [-44.2, -26, 9.1, 0],
    [-43, -28, 7.2, 0],
    [-43, -27.1, 4, 0],
    [-79, 8.1, 8.6, 1],
    [-85, 4.2, 12.1, 0],
    [-89, -6, 9, 1],
    [63, -15, 6, 1],
    [82, -12, 10, 0],
    [84, -10, 5.5, 1],
    [90, 11, 7, 1],
  ] as const)
    tree(x, z, h, b === 1);
  for (let i = 0; i < 135; i++) {
    const x = -82 + rand() * 169,
      z = (rand() > 0.5 ? 1 : -1) * (10 + rand() * 7.2);
    if (z < 0 && x < 43) continue;
    if (yardRadius(x, z) < 6.8 || trailDistance(x, z) < 1.5) continue;
    const s = 0.2 + 1.4 * rand();
    leaves.add(
      x,
      terrainHeight(x, z),
      z,
      s,
      s * 0.62,
      s,
      pick(['#535327', '#42532a', '#79632d', '#905023']),
      rand(),
    );
  }
  for (let i = 0; i < 720; i++) {
    const near = i < 130;
    const x = near ? -82 + rand() * 15 : -98 + rand() * 201;
    const z = (rand() > 0.5 ? 1 : -1) * (near ? 2.45 + rand() * 6 : 12 + rand() * 20);
    const y = terrainHeight(x, z);
    if (y < -0.55 || yardRadius(x, z) < 6 || trailDistance(x, z) < 1.4) continue;
    const r = (near ? 0.05 + rand() ** 3 * 0.62 : 0.15 + rand() ** 2 * 1.85) * (z < 0 ? 0.65 : 1);
    stones.add(
      x,
      y,
      z,
      r,
      r * (0.5 + rand() * 0.4),
      r * 0.78,
      pick(['#827769', '#695f53', '#716b5c', '#999181']),
      rand() * circle,
      rand() * 0.6,
    );
  }
  // Lupines, oat grass and low clover. Bias density toward the tee.
  for (let i = 0; i < 10600; i++) {
    const near = i < 6100;
    const x = near ? -82 + rand() * 21 : -94 + rand() * 186;
    const z = (rand() - 0.5) * (near ? 20 : 38);
    const y = terrainHeight(x, z);
    if (y < -0.28 || trailDistance(x, z) < 0.89 || (Math.abs(x + 75) < 2.7 && Math.abs(z) < 1.17))
      continue;
    const tall = Math.abs(z) > (near ? 1.38 + Math.max(0, x + 74) * 0.52 : 7) + rand();
    const patch = fbm2(x * 0.71, z * 0.83, 12, 2);
    const h = tall ? 0.07 + rand() * 0.51 * patch : 0.028 + rand() * 0.049;
    const tint = pick(
      tall
        ? ['#85832c', '#ccb352', '#7a8835', '#97a545', '#b3913c']
        : ['#688439', '#90a94b', '#a1b951'],
    );
    grasses.add(x, y - 0.018, z, h * 0.97, h, h, tint, rand() * circle);
    if (tall && patch > 0.54 && rand() < 0.32) {
      const col = pick(['#fdd254', '#fff4ce', '#fae6ad', '#b098ea', '#ffb125']);
      blooms.add(
        x + h * 0.11,
        y + h * 0.81,
        z,
        h * 0.083,
        h * (col.b > col.r ? 0.39 : 0.085),
        h * 0.083,
        col,
        0,
        0.18,
      );
    }
  }
  // Small clustered patches around the launch area, kept off the mat.
  for (let i = 0; i < 32; i++) {
    const x = -76 + rand() * 9;
    const z = (rand() > 0.5 ? 1 : -1) * (1.55 + rand() * 1.25 + 0.29 * (x + 76));
    const petal = pick(['#ffc439', '#ffbd27', '#ffe797', '#9f80d2', '#7755a6']);
    for (let j = 0; j < 20; j++) {
      const u = x + (rand() - 0.5) * 1.05,
        v = z + (rand() - 0.5) * 0.51;
      if (trailDistance(u, v) < 0.84) continue;
      const h = 0.09 + rand() * 0.21;
      grasses.add(u, 0, v, 0.2, h, 0.17, pick(['#849827', '#869624', '#6f8929']), rand() * circle);
      if (j % 2 === 0)
        blooms.add(
          u,
          h * 0.81,
          v,
          0.021,
          petal.b > petal.r ? 0.074 : 0.018,
          0.021,
          petal,
          rand(),
          0.22,
        );
    }
  }
  // Reeds follow the actual waterline. Boulders sit partly below the
  // surface, with finer leaves and buttercups along the cottage footpath.
  for (let i = 0; i < 4700; i++) {
    const x = -79 + rand() * 120,
      z = -16 - rand() * 21;
    const y = terrainHeight(x, z);
    if (y < LAKE_LEVEL_M - 0.18 || y > 0.08 || trailDistance(x, z) < 1.3) continue;
    if (rand() < 0.18) {
      const r = 0.15 + rand() ** 2 * 0.54;
      stones.add(
        x,
        y,
        z,
        r,
        0.61 * r,
        0.77 * r,
        pick(['#867661', '#807469', '#525553']),
        6 * rand(),
        0.22,
      );
    } else {
      const h = 0.3 + rand() * 0.72;
      grasses.add(
        x,
        y - 0.025,
        z,
        h * 0.39,
        h,
        h * 0.49,
        pick(['#c7ab57', '#687235', '#879339']),
        6 * rand(),
      );
    }
  }
  for (let i = 0; i < 2400; i++) {
    const x = cabin.x + (rand() - 0.5) * 17,
      z = cabin.z + (rand() - 0.5) * 17;
    const y = terrainHeight(x, z);
    if (y < 0 || yardRadius(x, z) < 4.4 || trailDistance(x, z) < 0.92) continue;
    const h = 0.12 + rand() * 0.26;
    grasses.add(x, y - 0.025, z, h, h, h, pick(['#7b9633', '#89a54c', '#829841']), rand() * circle);
    if (rand() < 0.21)
      blooms.add(
        x + h * 0.1,
        y + h * 0.75,
        z,
        0.025,
        0.031,
        0.026,
        pick(['#ffcc39', '#fff9de']),
        rand(),
      );
  }
  return [trunks, ...firs, leaves, twigs, sprays, stones, grasses, blooms].map((b) => b.mesh);
}

export function Vegetation() {
  const meshes = useMemo(() => plant(), []);
  useEffect(
    () => () => {
      for (const mesh of meshes) {
        mesh.dispose();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
    [meshes],
  );
  return (
    <>
      {meshes.map((m) => (
        <primitive key={m.uuid} object={m} />
      ))}
    </>
  );
}
