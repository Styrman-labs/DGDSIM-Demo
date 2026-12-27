import { Line } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';
import { getDiscGeometry } from './environment/discGeometry';
import { BASKET_X, TEE_X } from '@/scene/coordinates';

interface TrajectoryData {
  id: string;
  points: { x: number; y: number; z: number }[];
  color: string;
  isSelected: boolean;
  landingPoint: { x: number; y: number; z: number };
  opacity?: number;
}

interface FlightPathsProps {
  trajectories: TrajectoryData[];
  animatingId?: string;
  onSelect?: (id: string) => void;
}

/** Basket position in flight-path local coordinates (tee group origin). */
const BASKET_LOCAL = new THREE.Vector2(BASKET_X - TEE_X, 0);

/**
 * Small pennant planted just in front of a landed disc, pointing toward the
 * basket. Lives inside the trajectory's keyed group, so it disappears
 * together with the throw.
 */
function LandingFlag({
  landingPoint,
  color,
  opacity,
}: {
  landingPoint: [number, number, number];
  color: string;
  opacity: number;
}) {
  const { position, yaw } = useMemo(() => {
    const toBasket = new THREE.Vector2(
      BASKET_LOCAL.x - landingPoint[0],
      BASKET_LOCAL.y - landingPoint[2],
    );
    const len = toBasket.length();
    // Degenerate at the basket's feet — plant the flag flat-facing +X.
    const dir = len > 0.01 ? toBasket.divideScalar(len) : new THREE.Vector2(1, 0);
    return {
      position: [landingPoint[0] + dir.x * 0.32, 0, landingPoint[2] + dir.y * 0.32] as [
        number,
        number,
        number,
      ],
      // Rotate the flag plane so its +X points along dir.
      yaw: Math.atan2(-dir.y, dir.x),
    };
  }, [landingPoint]);

  const flagShape = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(0.17, -0.038);
    shape.lineTo(0, -0.076);
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, []);

  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.3, 6]} />
        <meshStandardMaterial color="#e8e4da" roughness={0.6} />
      </mesh>
      <mesh geometry={flagShape} position={[0.004, 0.295, 0]}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.25}
          side={THREE.DoubleSide}
          transparent
          opacity={opacity}
          roughness={0.7}
        />
      </mesh>
    </group>
  );
}

/**
 * Convert physics coordinates to Three.js coordinates:
 * Physics: X = downrange, Y = lateral right, Z = up
 * Three.js: X = downrange, Y = up, Z = lateral right
 */
function toThree(p: { x: number; y: number; z: number }): [number, number, number] {
  return [p.x, p.z, p.y];
}

export function FlightPaths({ trajectories, onSelect, animatingId }: FlightPathsProps) {
  const pathsData = useMemo(() => {
    return trajectories.map((traj) => ({
      id: traj.id,
      points: traj.points.map(toThree),
      landingPoint: toThree(traj.landingPoint),
      color: traj.color,
      isSelected: traj.isSelected,
      opacity: traj.opacity ?? 1,
    }));
  }, [trajectories]);

  const discGeometry = useMemo(() => getDiscGeometry(), []);

  return (
    <group>
      {pathsData.map((path) => (
        <group
          key={path.id}
          onClick={(e) => {
            e.stopPropagation();
            onSelect?.(path.id);
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          {path.points.length > 1 && (
            <Line
              points={path.points}
              color={path.isSelected ? '#ffffff' : path.color}
              renderOrder={2}
              lineWidth={path.isSelected ? 4 : 2.7}
              toneMapped={false}
              fog={false}
              dashed={false}
              transparent
              opacity={path.opacity}
            />
          )}
          {path.points.length > 1 && (
            <Line
              points={path.points}
              lineWidth={path.isSelected ? 6 : 5}
              color="#10262a"
              transparent
              depthWrite={false}
              opacity={0.48 * path.opacity}
              renderOrder={1}
            />
          )}
          {/* Hitbox for easier line clicking */}
          {path.points.length > 1 && (
            <Line
              points={path.points}
              color="#000000"
              lineWidth={15}
              transparent
              depthWrite={false}
              opacity={0}
            />
          )}
          <mesh
            geometry={discGeometry}
            visible={path.id !== animatingId}
            position={[path.landingPoint[0], path.landingPoint[1] + 0.014, path.landingPoint[2]]}
            castShadow
          >
            <meshStandardMaterial
              color={path.isSelected ? '#ffffff' : path.color}
              emissive={path.isSelected ? '#ffffff' : path.color}
              emissiveIntensity={path.isSelected ? 0.6 : 0.2}
              transparent
              opacity={path.opacity}
            />
          </mesh>
          <LandingFlag landingPoint={path.landingPoint} color={path.color} opacity={path.opacity ?? 1} />
        </group>
      ))}
    </group>
  );
}
