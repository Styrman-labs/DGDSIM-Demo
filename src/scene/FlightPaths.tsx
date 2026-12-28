import { useAppStore } from '@/store/app-store';
import { Html, Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import type { LineSegments2 } from 'three-stdlib';
import type { SimulationResult } from '@/physics/types';
import { getDiscGeometry } from './environment/discGeometry';
import { HOLE_M, landingSurface, surfaceHeightM } from './course';
import { flightFraction } from './kinematics';

interface FlightPathsProps {
  flight: SimulationResult & { color: string; diameterMm: number };
  clock: RefObject<number>;
  landed: boolean;
}

/** Basket position in flight-path local coordinates (tee group origin). */
const BASKET_LOCAL = new THREE.Vector2(HOLE_M, 0);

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
      position: [
        landingPoint[0] + dir.x * 0.32,
        surfaceHeightM(landingPoint[0] + dir.x * 0.32, landingPoint[2] + dir.y * 0.32),
        landingPoint[2] + dir.y * 0.32,
      ] as [number, number, number],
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

export function ReferencePath() {
  const reference = useAppStore((s) => s.reference);
  const path = useMemo(() => reference?.flight.points.map(toThree), [reference]);
  if (!path || path.length < 2) return null;
  return (
    <Line
      points={path}
      color="#7dd3fc"
      lineWidth={2}
      transparent
      depthWrite={false}
      depthTest={false}
      toneMapped={false}
      fog={false}
      dashed
      dashSize={1.4}
      gapSize={0.9}
    />
  );
}

export function FlightPaths({ flight, clock, landed }: FlightPathsProps) {
  const { points, color, landingPoint, hangTimeS } = flight;
  const contact = flight.contact?.firstPoint;
  const path = useMemo(() => points.map(toThree), [points]);
  const landing = useMemo(() => toThree(landingPoint), [landingPoint]);
  const main = useRef<LineSegments2>(null);
  const border = useRef<LineSegments2>(null);
  useFrame(() => {
    // Drei's Line2 instantiates one segment per pair of samples. Reveal only
    // the portion already flown, without allocating new geometry each frame.
    const fraction = landed ? 1 : flightFraction(clock.current, points.length, hangTimeS);
    const count = Math.floor(fraction * (points.length - 1));
    if (main.current) main.current.geometry.instanceCount = count;
    if (border.current) border.current.geometry.instanceCount = count;
  }, -1);
  if (path.length < 2) return null;
  return (
    <>
      <Line
        ref={main}
        points={path}
        color={color}
        renderOrder={2}
        lineWidth={2.7}
        toneMapped={false}
        fog={false}
        transparent
        depthTest={false}
        depthWrite={false}
      />
      <Line
        ref={border}
        points={path}
        lineWidth={5}
        color="#10262a"
        transparent
        depthTest={false}
        depthWrite={false}
        opacity={0.48}
        renderOrder={1}
      />
      {landed && (
        <>
          {contact && (
            <mesh
              position={[contact.x, contact.z + 0.045, contact.y]}
              rotation={[-Math.PI / 2, 0, 0]}
              renderOrder={3}
            >
              <ringGeometry args={[0.38, 0.5, 36]} />
              <meshBasicMaterial
                color="#ffd076"
                toneMapped={false}
                transparent
                depthTest={false}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}
          {landingSurface(landingPoint) === 'Water' ? (
            <mesh
              position={[landing[0], landing[1] + 0.02, landing[2]]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <ringGeometry args={[0.24, 0.27, 36]} />
              <meshBasicMaterial color="#a6e7ff" />
            </mesh>
          ) : (
            <>
              <mesh
                scale={[flight.diameterMm / 212, 1, flight.diameterMm / 212]}
                geometry={getDiscGeometry()}
                position={[landing[0], landing[1] + 0.014, landing[2]]}
                castShadow
              >
                <meshStandardMaterial color="#ff781d" emissive="#772200" />
              </mesh>
              <LandingFlag landingPoint={landing} color={color} opacity={1} />
            </>
          )}
          <Html center position={landing} zIndexRange={[3, 0]} wrapperClass="pointer-events-none">
            <div className="-translate-y-1/2 flex flex-col items-center whitespace-nowrap text-xs">
              <strong
                data-testid="landing-marker"
                className="rounded-md bg-zinc-950/85 text-emerald-300 px-2 py-1"
              >
                {Math.hypot(landingPoint.x, landingPoint.y).toFixed(1)} m{contact ? ' final' : ''}
              </strong>
              <span className="bg-emerald-300 w-0.5 h-5" />
              <span className="bg-emerald-300 size-2 rounded-full ring-2 ring-zinc-900/80" />
            </div>
          </Html>
        </>
      )}
    </>
  );
}
