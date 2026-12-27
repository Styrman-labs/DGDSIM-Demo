import { Shape } from 'three';
const gable = new Shape();
gable.moveTo(-2.05, 0);
gable.lineTo(0, 1.39);
gable.lineTo(2.05, 0);
gable.closePath();

/** A small timber boathouse on the edge of the inlet. */
export function Boathouse() {
  const paint = '#a03620',
    wood = '#8b5231',
    trim = '#fff1d2';
  return (
    <group position={[-27, -0.23, -21.6]} rotation={[0, -0.52, 0]}>
      <mesh castShadow receiveShadow position={[0, 1.26, 0]}>
        <boxGeometry args={[4.1, 2.6, 6]} />
        <meshStandardMaterial color={paint} />
      </mesh>
      <mesh position={[0, 2.52, -3]}>
        <extrudeGeometry args={[gable, { depth: 6, bevelEnabled: false }]} />
        <meshStandardMaterial color={paint} />
      </mesh>
      <mesh position={[0, -0.06, -0.6]} receiveShadow>
        <boxGeometry args={[5.8, 0.24, 8.5]} />
        <meshStandardMaterial color={wood} />
      </mesh>
      <mesh position={[0, 1.08, 3.04]}>
        <boxGeometry args={[1.38, 2.18, 0.1]} />
        <meshStandardMaterial color={trim} />
      </mesh>
      <mesh position={[0, 1.04, 3.11]}>
        <boxGeometry args={[1.18, 2.06, 0.08]} />
        <meshStandardMaterial color="#4d2820" />
      </mesh>
      <mesh position={[0, 2.79, 3.04]}>
        <boxGeometry args={[0.68, 0.64, 0.1]} />
        <meshStandardMaterial color={trim} />
      </mesh>
      <mesh position={[0, 2.79, 3.11]}>
        <boxGeometry args={[0.55, 0.49, 0.08]} />
        <meshStandardMaterial color="#354652" />
      </mesh>
      <mesh position={[0, 1.11, -3.04]}>
        <boxGeometry args={[2.8, 2.28, 0.15]} />
        <meshStandardMaterial color="#332524" />
      </mesh>
      <mesh position={[0.96, 3.8, 1.3]}>
        <boxGeometry args={[0.45, 1.76, 0.52]} />
        <meshStandardMaterial color="#463533" />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh castShadow position={[1.17 * s, 3.22, 0]} rotation={[0, 0, -s * 0.6]}>
            <boxGeometry args={[3.06, 0.19, 6.6]} />
            <meshStandardMaterial color="#29383e" />
          </mesh>
          {[-1, 1].map((k) => (
            <group key={k}>
              <mesh position={[s * 1.17, 3.2, k * 3.31]} rotation={[0, 0, -s * 0.6]}>
                <boxGeometry args={[3.06, 0.19, 0.09]} />
                <meshStandardMaterial color={trim} />
              </mesh>
              <mesh position={[s * 2.03, 1.24, k * 2.98]}>
                <boxGeometry args={[0.18, 2.56, 0.18]} />
                <meshStandardMaterial color={trim} />
              </mesh>
              <mesh position={[s * 2.64, -0.33, k * 4 - 0.6]}>
                <cylinderGeometry args={[0.105, 0.105, 1.74, 7]} />
                <meshStandardMaterial color={wood} />
              </mesh>
              <mesh position={[s * 2.08, 1.52, k * 1.19]}>
                <boxGeometry args={[0.13, 1.25, 1.12]} />
                <meshStandardMaterial color={trim} />
              </mesh>
              <mesh position={[s * 2.13, 1.52, k * 1.19]}>
                <boxGeometry args={[0.1, 1.05, 0.89]} />
                <meshStandardMaterial color="#334751" emissive="#663617" />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}
