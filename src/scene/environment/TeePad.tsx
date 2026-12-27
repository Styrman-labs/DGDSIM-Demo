import { useMemo } from 'react';
import { ShapeGeometry, type MeshStandardMaterial } from 'three';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import helvetiker from 'three/examples/fonts/helvetiker_bold.typeface.json';
import { noiseGLSL } from './Sky';
import { TEE_SURFACE } from '../kinematics';

type Triple = [number, number, number];
const brass = '#e69e38',
  lacquer = '#1d3335',
  pine = '#96603e',
  steel = '#9aa9a5';
const faceFont = new FontLoader().parse(helvetiker);
function Label({ value, y, size, color }: { value: string; y: number; size: number; color: string }) {
  const text = useMemo(() => {
    const g = new ShapeGeometry(faceFont.generateShapes(value, size), 5);
    g.center();
    return g;
  }, [value, size]);
  return (
    <mesh position={[0, y, 0.048]} geometry={text}>
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}
function Block({
  at,
  size,
  color,
  tilt = 0,
}: {
  at: Triple;
  size: Triple;
  color: string;
  tilt?: number;
}) {
  return (
    <mesh position={at} castShadow receiveShadow rotation={[0, 0, tilt]}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

// Course furniture is local to the tee, outside the occupied throwing space.
function HoleMarker() {
  return (
    <group position={[1.42, 0, -2.16]} rotation={[0, -1.15, 0]}>
      <Block at={[0, 0.59, 0]} size={[0.55, 1.26, 0.17]} color={pine} />
      <Block at={[0, 1.21, 0]} size={[0.57, 0.05, 0.19]} color={lacquer} />
      <group position={[0, 0, 0.09]}>
        <Block at={[0, 0.792, 0]} size={[0.492, 0.735, 0.085]} color={lacquer} />
        <Block at={[0, 0.603, 0.044]} size={[0.41, 0.006, 0.003]} color={brass} />
        <Label value="FJALLVIK" size={0.043} y={0.983} color="#fff4dd" />
        {/* Helvetiker omits Ä. Add the two dots above the A on the Fjällvik sign. */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[-0.051 + s * 0.008, 1.012, 0.048]}>
            <circleGeometry args={[0.0034, 8]} />
            <meshBasicMaterial color="#fff4dd" toneMapped={false} />
          </mesh>
        ))}
        <Label value="01" size={0.231} y={0.786} color="#ffc058" />
        <Label value="150 M" size={0.062} y={0.514} color="#fff4dd" />
        {[-1, 1].map((s) => (
          <group key={s}>
            <Block
              at={[0.041 * s, 1.085, 0.045]}
              size={[0.124, 0.016, 0.004]}
              tilt={-0.78 * s}
              color={brass}
            />
            <mesh position={[0.205 * s, 1.112, 0.045]}>
              <sphereGeometry args={[0.012, 8, 6]} />
              <meshStandardMaterial color={steel} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

const rubber: MeshStandardMaterial['onBeforeCompile'] = (shader) => {
  shader.vertexShader =
    'varying vec3 matPosition;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n matPosition=position;',
    );
  shader.fragmentShader =
    'varying vec3 matPosition;\n' +
    noiseGLSL +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      /* glsl */ `
      #include <color_fragment>
      vec2 uvM=matPosition.xz;
      float wear=noise2(uvM*6.)*.24+hash(floor(uvM*185.))*.3;
      float rib=smoothstep(.71,.92,cos(uvM.y*178.))*.14;
      diffuseColor.rgb*=.71+wear-rib;
      float border=abs(uvM.y);
      if(border>.952 || uvM.x>1.82) diffuseColor.rgb*=.35;
      if(border>.91 && border<.919) diffuseColor.rgb=vec3(.69,.46,.17);
      if(abs(uvM.x-1.6+abs(uvM.y)*.9)<.014 && border<.142) diffuseColor.rgb=vec3(1.,.51,.086);
    `,
    );
};

export function TeePad() {
  return (
    <>
      <Block at={[0, 0.042, 0]} size={[4.06, 0.084, 2.24]} color="#777675" />
      <mesh position={[0, TEE_SURFACE - 0.018, 0]} receiveShadow>
        <boxGeometry args={[3.94, 0.036, 2.06]} />
        <meshStandardMaterial color="#304448" roughness={0.99} onBeforeCompile={rubber} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Block at={[0, 0.073, s * 1.092]} size={[4.06, 0.074, 0.115]} color={pine} />
          {[-1.88, -1, 0, 1, 1.88].map((x) => (
            <mesh key={x} position={[x, 0.11, s * 1.092]}>
              <cylinderGeometry args={[0.012, 0.012, 0.006, 6]} />
              <meshStandardMaterial color={steel} />
            </mesh>
          ))}
        </group>
      ))}
      <HoleMarker />
    </>
  );
}
