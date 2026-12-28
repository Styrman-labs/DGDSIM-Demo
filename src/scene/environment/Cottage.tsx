import { useMemo } from 'react';
import { BoxGeometry, Color, Float32BufferAttribute, Shape, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cabin } from './terrainShape';

const gable = new Shape();
gable.moveTo(-2.05, 0);
gable.lineTo(0, 1.39);
gable.lineTo(2.05, 0);
gable.closePath();

const paint = '#b43828',
  trim = '#ffeed2',
  roof = '#35404a';
type Triple = [number, number, number];

// Bake the joinery into one vertex-coloured mesh, including the raised battens
// and roof seams. No external textures, per-board materials or draw calls.
function buildCottage() {
  const parts: BufferGeometry[] = [];
  function board(at: Triple, size: Triple, color: string, tilt = 0) {
    const g = new BoxGeometry(...size).rotateZ(tilt).translate(...at);
    const tint = new Color(color);
    const colors = new Float32BufferAttribute(
      new Float32Array(g.attributes.position!.count * 3),
      3,
    );
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, tint.r, tint.g, tint.b);
    parts.push(g.setAttribute('color', colors));
  }
  board([0, 0.07, 0], [4.18, 0.46, 6.08], '#746b61');
  board([0, 1.58, 0], [4.1, 2.56, 6], paint);
  board([0, 4.29, 0], [0.18, 0.13, 6.84], roof);
  board([1.13, 4.16, -1.28], [0.51, 1.85, 0.59], '#6b4035');
  board([1.13, 5.08, -1.28], [0.63, 0.12, 0.71], '#383338');
  board([1.13, 5.17, -1.28], [0.43, 0.09, 0.51], '#201c1a');

  for (const s of [-1, 1]) {
    const tilt = -s * Math.atan(1.39 / 2.05);
    board([s * 1.22, 3.47, 0], [3.02, 0.17, 6.76], roof, tilt);
    board([s * 2.46, 2.63, 0], [0.08, 0.17, 6.76], trim);
    for (let i = -9; i <= 9; i++)
      board([s * 1.28, 3.555, i * 0.36], [3.01, 0.035, 0.042], '#59606a', tilt);
    for (let i = -14; i <= 14; i++)
      board([s * 2.05, 1.58, i * 0.2], [0.052, 2.55, 0.047], '#ce4834');
    for (let i = -9; i <= 9; i++) {
      const height = 3.88 - Math.abs(i) * 0.136;
      board([i * 0.2, 0.32 + height / 2, s * 3], [0.047, height, 0.052], '#ce4834');
    }
    for (const k of [-1, 1]) {
      board([s * 1.22, 3.5, k * 3.4], [3.07, 0.21, 0.09], trim, tilt);
      board([s * 2.02, 1.58, k * 2.97], [0.19, 2.59, 0.19], trim);
      const z = k * 1.46;
      board([s * 2.093, 1.64, z], [0.1, 1.39, 1.2], trim);
      board([s * 2.15, 1.64, z], [0.03, 1.22, 1.01], '#465667');
      board([s * 2.17, 1.64, z], [0.05, 1.25, 0.055], trim);
      for (const row of [-1, 1]) board([s * 2.17, 1.64 + row * 0.21, z], [0.045, 0.04, 1.06], trim);
      board([s * 2.16, 0.94, z], [0.21, 0.07, 1.32], trim);
    }
    board([0, 3.25, s * 3.06], [0.77, 0.73, 0.08], trim);
    board([0, 3.25, s * 3.11], [0.61, 0.58, 0.04], '#485764');
    board([0, 3.25, s * 3.14], [0.045, 0.58, 0.04], trim);
    board([0, 3.25, s * 3.14], [0.61, 0.045, 0.04], trim);
  }
  board([0, 1.42, 3.06], [1.35, 2.32, 0.12], trim);
  board([0, 1.37, 3.14], [1.12, 2.2, 0.08], '#244a48');
  board([0, 1.91, 3.19], [0.84, 0.73, 0.045], trim);
  board([0, 1.91, 3.22], [0.74, 0.64, 0.035], '#66523e');
  for (const s of [-1, 1]) board([s * 0.235, 0.94, 3.19], [0.39, 0.86, 0.045], '#31625c');
  board([0.41, 1.39, 3.25], [0.16, 0.055, 0.09], '#e8bb6f');
  board([0, 0.13, 3.38], [1.91, 0.34, 0.68], '#a79c88');
  board([0, 0.04, 3.91], [2.12, 0.2, 0.46], '#867d70');

  // A short split-rail fence along the far edge of the clearing.
  for (let i = -2; i <= 2; i++) {
    board([3.78, 0.49, i * 1.47], [0.13, 1.34, 0.13], '#937255');
    if (i < 2)
      for (const y of [0.38, 0.86])
        board([3.69, y, (i + 0.5) * 1.47], [0.09, 0.13, 1.53], '#ab865c');
  }
  const building = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return building;
}

export function Cottage() {
  const building = useMemo(() => buildCottage(), []);
  return (
    <group position={[cabin.x, cabin.y, cabin.z]} rotation={[0, cabin.yaw, 0]}>
      <mesh geometry={building} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.88} />
      </mesh>
      <mesh position={[0, 2.86, -3]} castShadow receiveShadow>
        <extrudeGeometry args={[gable, { depth: 6, bevelEnabled: false }]} />
        <meshStandardMaterial color={paint} />
      </mesh>
    </group>
  );
}
