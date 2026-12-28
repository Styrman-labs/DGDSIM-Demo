import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
  type Quaternion,
  TubeGeometry,
  CatmullRomCurve3,
  BoxGeometry,
  TorusGeometry,
  CylinderGeometry,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';
import type { ThrowType } from '@/physics/types';
import { athlete } from '../lib/height';
import { delivery, RELEASE, TEE_SURFACE, type Footwork } from './kinematics';
import { throwerMirror } from './throwerPose';
import { getDiscGeometry } from './environment/discGeometry';

type XYZ = [number, number, number];
type Profile = [height: number, depth: number, width: number, forward?: number];
const up = new Vector3(0, 1, 0);
const skin = '#c98155',
  lip = '#8b4639',
  hair = '#372420',
  ink = '#10212a',
  cream = '#f7edcf';
const kit = '#ce4119',
  cloth = '#243241',
  accent = '#ffb137';

/** Tailored cross-sections, local +X facing forward. Closed circumferential
 * indexing avoids a visible vertical seam on the round limbs. */
function loft(profile: Profile[], steps = 24, folds = 0) {
  const pos: number[] = [],
    tri: number[] = [];
  profile.forEach(([h, d, w, x = 0], row) => {
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const ripple = 1 + folds * Math.sin(7 * a + h * 10) * Math.cos(4 * a - h * 23);
      pos.push(x + d * Math.cos(a) * ripple, h, w * Math.sin(a) * ripple);
      const n = row * steps + i,
        b = row * steps + ((i + 1) % steps);
      if (row) tri.push(n - steps, n, b, b, b - steps, n - steps);
      if (i > 0 && i < steps - 1) {
        if (!row) tri.push(0, i, i + 1);
        if (row === profile.length - 1) tri.push(row * steps, n + 1, n);
      }
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(tri);
  g.computeVertexNormals();
  return g;
}

export function createAthlete() {
  const root = new Group();
  const mats = new Map<string, MeshStandardMaterial>();
  const geometries = new Set<BufferGeometry>();
  const sphere = new SphereGeometry(1, 20, 14);
  const cube = new BoxGeometry();
  function part(parent: Group, g: BufferGeometry, color: string, pos: XYZ = [0, 0, 0]) {
    if (!mats.has(color)) mats.set(color, new MeshStandardMaterial({ color, roughness: 0.79 }));
    const m = new Mesh(g, mats.get(color)!);
    m.position.set(...pos);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    geometries.add(g);
    return m;
  }
  function group(parent = root) {
    const g = new Group();
    parent.add(g);
    return g;
  }
  function oval(parent: Group, color: string, pos: XYZ, size: XYZ) {
    const m = part(parent, sphere, color, pos);
    m.scale.set(...size);
    return m;
  }
  function seam(parent: Group, color: string, r: number, points: XYZ[]) {
    return part(
      parent,
      new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 12, r, 5, false),
      color,
    );
  }
  function stripe(parent: Group, color: string, pos: XYZ, size: XYZ) {
    const m = part(parent, cube, color, pos);
    m.scale.set(...size);
    return m;
  }

  const hips = group(),
    shirt = group(),
    head = group();
  part(
    hips,
    loft([
      [-0.125, 0.078, 0.115],
      [-0.074, 0.12, 0.17, -0.017],
      [-0.02, 0.134, 0.18, -0.018],
      [0.076, 0.125, 0.153],
    ]),
    cloth,
  );
  part(
    shirt,
    loft(
      [
        [-0.029, 0.146, 0.178],
        [0.029, 0.146, 0.173],
        [0.068, 0.139, 0.166],
        [0.09, 0.145, 0.164],
        [0.118, 0.137, 0.159],
        [0.165, 0.128, 0.156],
        [0.234, 0.122, 0.157],
        [0.305, 0.137, 0.177],
        [0.404, 0.141, 0.201, 0.004],
        [0.466, 0.127, 0.225],
        [0.514, 0.107, 0.223],
        [0.546, 0.092, 0.166],
        [0.569, 0.078, 0.089],
      ],
      36,
      0.042,
    ),
    kit,
  );
  // Raglan yoke, crew neck, reflective mountain emblem and seam tape.
  part(
    shirt,
    loft([
      [0.466, 0.132, 0.231],
      [0.515, 0.113, 0.226],
      [0.551, 0.098, 0.161],
      [0.574, 0.078, 0.092],
    ]),
    ink,
  );
  part(
    shirt,
    loft([
      [0.559, 0.085, 0.098],
      [0.585, 0.082, 0.088],
    ]),
    accent,
  );
  part(
    shirt,
    loft([
      [0.57, 0.076, 0.079],
      [0.617, 0.066, 0.065, 0.016],
      [0.689, 0.071, 0.061, 0.041],
    ]),
    skin,
  );
  for (const s of [-1, 1]) {
    seam(shirt, accent, 0.003, [
      [-0.128, 0.462, s * 0.042],
      [-0.108, 0.456, s * 0.123],
      [-0.071, 0.432, s * 0.18],
      [-0.038, 0.407, s * 0.201],
    ]);
    seam(shirt, '#732716', 0.002, [
      [0, 0.02, s * 0.174],
      [0, 0.16, s * 0.158],
      [0, 0.3, s * 0.178],
      [0, 0.41, s * 0.204],
    ]);
  }
  for (const [z, y, len, angle] of [
    [-0.042, 0.374, 0.09, 0.65],
    [0.014, 0.375, 0.092, -0.65],
    [0.041, 0.36, 0.052, 0.65],
    [0.07, 0.359, 0.05, -0.65],
  ] as const) {
    stripe(shirt, cream, [-0.144, y, z], [0.005, len, 0.012]).rotation.x = angle;
  }
  stripe(shirt, accent, [-0.143, 0.317, 0], [0.005, 0.006, 0.123]);

  // Jaw, nose bridge, ears, brows, beard, swept hair and a stitched running cap.
  part(
    head,
    loft(
      [
        [0.005, 0.038, 0.042, 0.043],
        [0.033, 0.073, 0.065, 0.021],
        [0.079, 0.094, 0.079, 0.006],
        [0.132, 0.099, 0.085],
        [0.187, 0.099, 0.085, -0.004],
        [0.226, 0.074, 0.069, -0.01],
        [athlete.crown, 0.031, 0.034, -0.012],
      ],
      32,
    ),
    skin,
  );
  part(
    head,
    loft([
      [0, 0.032, 0.039, 0.048],
      [0.018, 0.059, 0.059, 0.037],
      [0.039, 0.072, 0.07, 0.022],
      [0.061, 0.071, 0.076, 0.009],
    ]),
    hair,
  );
  oval(head, hair, [-0.051, 0.146, 0], [0.068, 0.092, 0.089]);
  oval(head, skin, [0.1, 0.099, 0], [0.022, 0.032, 0.017]).rotation.z = 0.28;
  oval(head, lip, [0.096, 0.061, 0], [0.009, 0.005, 0.028]);
  for (const s of [-1, 1]) {
    oval(head, skin, [-0.012, 0.098, s * 0.081], [0.019, 0.031, 0.014]);
    oval(head, '#a55d43', [-0.009, 0.099, s * 0.092], [0.01, 0.021, 0.005]);
    seam(head, hair, 0.008, [
      [0.008, 0.144, 0.079 * s],
      [0.012, 0.086, 0.079 * s],
      [0.035, 0.053, 0.069 * s],
      [0.078, 0.041, 0.046 * s],
    ]);
    oval(head, hair, [0.087, 0.146, s * 0.041], [0.008, 0.006, 0.027]);
    oval(head, '#102632', [0.096, 0.12, s * 0.042], [0.014, 0.023, 0.042]).rotation.y = -s * 0.32;
    seam(head, ink, 0.004, [
      [0.091, 0.131, s * 0.061],
      [0.055, 0.133, s * 0.081],
      [-0.026, 0.129, s * 0.091],
    ]);
  }
  stripe(head, ink, [0.112, 0.126, 0], [0.01, 0.006, 0.029]);
  part(
    head,
    loft([
      [0.15, 0.117, 0.096, -0.009],
      [0.176, 0.12, 0.099, -0.009],
      [0.22, 0.11, 0.096, -0.012],
      [0.249, 0.077, 0.073, -0.015],
      [0.259, 0.035, 0.037, -0.015],
    ]),
    cream,
  );
  oval(head, ink, [0.119, 0.153, 0], [0.09, 0.008, 0.102]).rotation.z = -0.085;
  oval(head, cream, [0.119, 0.157, 0], [0.091, 0.006, 0.102]).rotation.z = -0.085;
  oval(head, kit, [-0.012, 0.261, 0], [0.012, 0.005, 0.012]);
  stripe(head, ink, [-0.127, 0.17, 0], [0.006, 0.018, 0.076]);
  stripe(head, accent, [-0.131, 0.17, 0], [0.003, 0.014, 0.024]);
  for (const s of [-1, 1])
    seam(head, '#c7bfac', 0.0012, [
      [-0.102, 0.155, 0.06 * s],
      [-0.083, 0.223, 0.071 * s],
      [-0.015, 0.259, 0.004 * s],
      [0.068, 0.225, 0.063 * s],
      [0.089, 0.172, 0.061 * s],
    ]);

  const arms = [1, -1].map((side) => {
    const upper = group(),
      lower = group(),
      hand = group();
    // Segment axes run from joint to joint, with overlap at the hinge.
    part(
      upper,
      loft([
        [-0.205, 0.019, 0.022],
        [-0.13, 0.061, 0.062],
        [0, 0.081, 0.079],
        [0.22, 0.076, 0.078],
        [0.44, 0.066, 0.071],
        [0.62, 0.06, 0.062],
      ]),
      ink,
    );
    part(
      upper,
      loft([
        [0.38, 0.074, 0.076],
        [0.44, 0.073, 0.074],
        [0.56, 0.068, 0.07],
        [0.615, 0.066, 0.068],
      ]),
      kit,
    );
    part(
      upper,
      loft([
        [0.555, 0.069, 0.071],
        [0.582, 0.068, 0.07],
      ]),
      accent,
    );
    part(
      upper,
      loft([
        [0.54, 0.053, 0.055],
        [0.68, 0.056, 0.055],
        [0.86, 0.043, 0.045],
        [1, 0.041, 0.04],
        [1.09, 0.021, 0.025],
      ]),
      skin,
    );
    part(
      lower,
      loft([
        [-0.099, 0.02, 0.025],
        [0, 0.041, 0.042],
        [0.21, 0.047, 0.046],
        [0.34, 0.046, 0.045],
        [0.64, 0.032, 0.033],
        [0.91, 0.026, 0.026],
        [1.04, 0.026, 0.027],
      ]),
      skin,
    );
    if (side < 0) {
      part(lower, new CylinderGeometry(0.032, 0.034, 0.084, 18), ink, [0, 0.86, 0]);
      oval(lower, '#445760', [0.028, 0.86, 0], [0.009, 0.062, 0.025]);
    }
    oval(hand, skin, [0.032, 0, 0], [0.066, 0.024, 0.041]);
    for (let i = 0; i < 4; i++) {
      const z = side * (i - 1.5) * 0.017;
      const x = 0.119 - Math.abs(i - 1) * 0.007;
      seam(hand, skin, 0.009, [
        [0.06, 0, z],
        [x, -0.003, z],
        [x + 0.009, -0.026, z * 0.9],
        [x - 0.006, -0.039, z * 0.84],
      ]);
    }
    oval(hand, skin, [0.064, 0.019, side * -0.03], [0.045, 0.014, 0.015]).rotation.y = side * 0.38;
    return { upper, lower, hand };
  });
  const ao = new PlaneGeometry(0.55, 0.29);
  geometries.add(ao);
  const legs = [1, -1].map(() => {
    // Contact darkening at the sole, even when the light is grazing the tee.
    const shadow = new Mesh(
      ao,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { power: { value: 0.75 } },
        vertexShader: `varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 v;uniform float power;
        void main(){gl_FragColor=vec4(.02,.04,.055,power*(1.-smoothstep(.24,1.,length(v))));}`,
      }),
    );
    root.add(shadow);
    const thigh = group(),
      calf = group(),
      foot = group();
    part(
      thigh,
      loft(
        [
          [-0.135, 0.069, 0.069],
          [0.04, 0.115, 0.098],
          [0.29, 0.109, 0.102],
          [0.58, 0.096, 0.092],
          [0.765, 0.093, 0.088],
        ],
        24,
        0.06,
      ),
      cloth,
    );
    part(
      thigh,
      loft([
        [0.72, 0.094, 0.091],
        [0.754, 0.095, 0.092],
      ]),
      '#192530',
    );
    part(
      thigh,
      loft([
        [0.72, 0.07, 0.07],
        [0.88, 0.063, 0.062],
        [1, 0.061, 0.058],
        [1.09, 0.039, 0.044],
      ]),
      skin,
    );
    part(
      calf,
      loft([
        [-0.085, 0.024, 0.03],
        [0, 0.06, 0.056],
        [0.16, 0.054, 0.052],
        [0.33, 0.066, 0.058],
        [0.47, 0.058, 0.052],
        [0.72, 0.039, 0.036],
        [1, 0.031, 0.03],
      ]),
      skin,
    );
    part(
      calf,
      loft([
        [0.68, 0.044, 0.042],
        [0.76, 0.04, 0.037],
        [0.91, 0.034, 0.033],
        [1.07, 0.038, 0.035],
      ]),
      cream,
    );
    part(
      calf,
      loft([
        [0.716, 0.044, 0.042],
        [0.743, 0.043, 0.041],
      ]),
      ink,
    );
    part(
      foot,
      loft([
        [-0.087, 0.136, 0.054, 0.067],
        [-0.076, 0.153, 0.064, 0.067],
        [-0.059, 0.157, 0.064, 0.066],
        [-0.045, 0.148, 0.061, 0.068],
      ]),
      ink,
    );
    part(
      foot,
      loft([
        [-0.076, 0.156, 0.064, 0.066],
        [-0.052, 0.157, 0.065, 0.066],
        [-0.039, 0.149, 0.061, 0.06],
      ]),
      cream,
    );
    part(
      foot,
      loft([
        [-0.047, 0.149, 0.061, 0.063],
        [-0.018, 0.144, 0.06, 0.062],
        [0.008, 0.1, 0.054, 0.021],
        [0.037, 0.069, 0.047, -0.006],
      ]),
      '#304553',
    );
    for (const s of [-1, 1])
      seam(foot, accent, 0.008, [
        [-0.059, -0.014, 0.037 * s],
        [0.02, -0.025, 0.058 * s],
        [0.113, -0.009, 0.056 * s],
      ]);
    for (let i = 0; i < 4; i++)
      stripe(
        foot,
        cream,
        [0.05 + i * 0.02, 0.028 - 0.012 * i, 0],
        [0.006, 0.006, 0.065],
      ).rotation.y = 0.12;
    return { thigh, calf, foot, shadow };
  });
  const disc = group();
  part(disc, getDiscGeometry(), '#ff781d').material.emissive.setHex(0x772200);
  part(disc, new TorusGeometry(0.079, 0.002, 5, 36), cream, [0, 0.012, 0]).rotation.x = Math.PI / 2;

  function align(bone: Group, a: Vector3, b: Vector3) {
    const direction = b.clone().sub(a);
    bone.position.copy(a);
    bone.scale.y = direction.length();
    bone.quaternion.setFromUnitVectors(up, direction.normalize());
  }
  function pose(
    type: ThrowType,
    t: number,
    height: number | undefined,
    tilt: number | Quaternion,
    style?: Footwork,
  ) {
    if (typeof tilt === 'number') disc.rotation.set(tilt, 0, 0);
    else disc.quaternion.copy(tilt);
    const p = delivery(type, t, height, style, disc.quaternion);
    root.position.y = TEE_SURFACE;
    root.scale.z = throwerMirror(type);
    hips.position.copy(p.pelvis);
    hips.rotation.y = p.hipYaw;
    shirt.position.copy(p.pelvis);
    shirt.rotation.set(0, p.yaw, -p.lean, 'YXZ');
    head.position.copy(p.neck);
    head.rotation.set(0, p.headYaw, -0.045, 'YXZ');
    for (let i = 0; i < 2; i++) {
      const arm = arms[i]!,
        leg = legs[i]!,
        k = p.legs[i]!;
      const elbow = i ? p.freeElbow : p.elbow,
        wrist = i ? p.freeHand : p.hand;
      align(arm.upper, i ? p.freeShoulder : p.shoulder, elbow);
      align(arm.lower, elbow, wrist);
      arm.hand.position.copy(wrist);
      if (i || t >= RELEASE)
        arm.hand.quaternion.setFromUnitVectors(
          new Vector3(1, 0, 0),
          wrist.clone().sub(elbow).normalize(),
        );
      else arm.hand.quaternion.setFromAxisAngle(up, 0.83).premultiply(disc.quaternion);
      align(leg.thigh, k.hip, k.knee);
      align(leg.calf, k.knee, k.ankle);
      leg.shadow.position.set(
        k.ankle.x + 0.065 * Math.cos(k.footYaw),
        0.001,
        k.ankle.z - 0.065 * Math.sin(k.footYaw),
      );
      leg.shadow.rotation.set(-Math.PI / 2, k.footYaw, 0, 'YXZ');
      leg.shadow.material.uniforms.power!.value = 0.82 * (1 - Math.min(1, (k.ankle.y - 0.088) * 8));
      leg.foot.position.copy(k.ankle);
      leg.foot.rotation.set(0, k.footYaw, k.tilt, 'YXZ');
    }
    disc.position.copy(p.held);
    disc.visible = t < RELEASE;
  }
  return {
    root,
    disc,
    pose,
    dispose: () => {
      for (const geometry of geometries) if (geometry !== getDiscGeometry()) geometry.dispose();
      for (const mat of mats.values()) mat.dispose();
      for (const leg of legs) leg.shadow.material.dispose();
    },
  };
}
