import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useMemo } from 'react';

interface BasketProps {
  position?: [number, number, number];
}

const STEEL = { color: '#b9bdc3', metalness: 0.85, roughness: 0.35 };
const DARK_STEEL = { color: '#43474d', metalness: 0.6, roughness: 0.5 };
const BAND_YELLOW = '#e5c235';

/**
 * Chain assembly: outer chains run from the upper band down to the tray
 * center; inner chains hang shorter and steeper. All chains are merged
 * into one geometry so the whole cage is ~2 draw calls.
 */
function useBasketGeometries() {
  return useMemo(() => {
    const upperBandY = 1.32;
    const upperR = 0.33;
    const trayY = 0.62;
    const centerHubR = 0.07;

    // Outer chains: 24, band edge -> hub.
    const chains: THREE.BufferGeometry[] = [];
    const addChain = (
      parts: THREE.BufferGeometry[],
      count: number,
      topR: number,
      bottomR: number,
      topY: number,
      bottomY: number,
      radius: number,
    ) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const dx = Math.cos(a);
        const dz = Math.sin(a);
        const x0 = dx * topR;
        const z0 = dz * topR;
        const x1 = dx * bottomR;
        const z1 = dz * bottomR;
        const len = Math.hypot(x1 - x0, topY - bottomY, z1 - z0);
        const g = new THREE.CylinderGeometry(radius, radius, len, 4);
        // Orient cylinder's +Y along (bottom - top).
        const dir = new THREE.Vector3(x1 - x0, bottomY - topY, z1 - z0).normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          dir,
        );
        g.applyQuaternion(quat);
        g.translate((x0 + x1) / 2, (topY + bottomY) / 2, (z0 + z1) / 2);
        parts.push(g);
      }
    };

    addChain(chains, 24, upperR - 0.01, centerHubR, upperBandY - 0.05, trayY + 0.06, 0.008);
    addChain(chains, 12, upperR - 0.09, centerHubR + 0.02, upperBandY - 0.05, trayY + 0.12, 0.007);

    const chainGeo = mergeGeometries(chains, false);
    chains.forEach((c) => c.dispose());
    if (!chainGeo) throw new Error('chain merge failed');

    // Open wire tray: two rings, sloped uprights and radial floor supports.
    const trayParts: THREE.BufferGeometry[] = [
      new THREE.TorusGeometry(0.29, 0.012, 6, 32),
      new THREE.TorusGeometry(0.36, 0.012, 6, 32),
    ];
    trayParts.forEach((ring, i) => {
      ring.rotateX(Math.PI / 2);
      ring.translate(0, trayY + i * 0.18, 0);
    });
    addChain(trayParts, 12, 0.36, 0.29, trayY + 0.18, trayY, 0.009);
    addChain(trayParts, 12, 0.29, 0.04, trayY, trayY, 0.009);
    const trayGeo = mergeGeometries(trayParts, false);
    trayParts.forEach((part) => part.dispose());
    if (!trayGeo) throw new Error('tray merge failed');

    return {
      chainGeo,
      trayGeo,
      upperBandY,
      upperR,
      trayY,
    };
  }, []);
}

export function Basket({ position = [75, 0, 0] }: BasketProps) {
  const { chainGeo, trayGeo, upperBandY, upperR, trayY } = useBasketGeometries();

  return (
    <group position={position}>
      {/* Ground sleeve */}
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.06, 0.08, 0.08, 10]} />
        <meshStandardMaterial {...DARK_STEEL} />
      </mesh>

      {/* Pole */}
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.038, 0.038, 1.44, 10]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>

      {/* Course number plate facing downrange tee (-X) */}
      <group position={[-0.045, 0.95, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh>
          <circleGeometry args={[0.07, 20]} />
          <meshStandardMaterial color="#f2f2ef" roughness={0.6} />
        </mesh>
      </group>

      {/* Tray assembly */}
      <mesh geometry={trayGeo} castShadow receiveShadow>
        <meshStandardMaterial {...DARK_STEEL} side={THREE.DoubleSide} />
      </mesh>

      {/* Upper chain band */}
      <mesh position={[0, upperBandY, 0]} castShadow>
        <cylinderGeometry args={[upperR, upperR, 0.09, 24, 1, true]} />
        <meshStandardMaterial {...STEEL} side={THREE.DoubleSide} />
      </mesh>

      {/* Yellow top band on the cage */}
      <mesh position={[0, upperBandY + 0.055, 0]}>
        <cylinderGeometry args={[upperR + 0.006, upperR + 0.006, 0.03, 24, 1, true]} />
        <meshStandardMaterial color={BAND_YELLOW} roughness={0.55} side={THREE.DoubleSide} />
      </mesh>

      {/* Chains — one merged mesh */}
      <mesh geometry={chainGeo}>
        <meshStandardMaterial color="#a9adb4" metalness={0.9} roughness={0.3} />
      </mesh>

      {/* Center hub where the chains converge on the tray */}
      <mesh position={[0, trayY + 0.06, 0]}>
        <cylinderGeometry args={[0.1, 0.12, 0.04, 14]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
    </group>
  );
}
