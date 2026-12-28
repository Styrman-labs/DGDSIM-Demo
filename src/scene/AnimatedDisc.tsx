import { useFrame } from '@react-three/fiber';
import { useRef, useEffect, type RefObject } from 'react';
import { Group, MathUtils, Vector3 } from 'three';
import { useAppStore } from '@/store/app-store';
import type { SimulationResult } from '@/physics/types';
import { DiscMesh } from './environment/DiscModel';
import { RELEASE, flightFraction } from './kinematics';

export interface AnimatedDiscProps {
  flight: SimulationResult & { diameterMm: number };
  isAnimating: boolean;
  onComplete: () => void;
  clock: RefObject<number>;
}

const up = new Vector3(0, 1, 0);
export function AnimatedDisc({ flight, isAnimating, onComplete, clock }: AnimatedDiscProps) {
  const { points, normals, spinRadPerSec, hangTimeS } = flight;
  const disc = useRef<Group>(null);
  const phase = useRef(0);
  const lastTime = useRef(0);
  useEffect(() => {
    useAppStore.getState().setCurrentAnimPosition(null);
    phase.current = lastTime.current = 0;
    if (isAnimating && points.length < 2) onComplete();
  }, [isAnimating, points, onComplete]);
  useFrame(() => {
    const obj = disc.current;
    if (!obj) return;
    obj.visible = isAnimating && clock.current >= RELEASE && points.length > 1;
    if (!obj.visible) return;
    const t = flightFraction(clock.current, points.length, hangTimeS);
    const index = t * (points.length - 1);
    const i = Math.min(Math.floor(index), points.length - 2);
    const a = points[i]!,
      b = points[i + 1]!;
    const p = {
      x: MathUtils.lerp(a.x, b.x, index - i),
      y: MathUtils.lerp(a.y, b.y, index - i),
      z: MathUtils.lerp(a.z, b.z, index - i),
    };
    useAppStore.getState().setCurrentAnimPosition(p);
    obj.position.set(p.x, p.z, p.y);

    // The local Y axis is the flight plate normal. Interpolate in course
    // coordinates, then spin clockwise about the plate's own axis.
    const n = normals[i]!,
      m = normals[i + 1]!;
    const normal = new Vector3(
      MathUtils.lerp(n.x, m.x, index - i),
      MathUtils.lerp(n.z, m.z, index - i),
      MathUtils.lerp(n.y, m.y, index - i),
    ).normalize();
    const time = Math.min(clock.current - RELEASE, hangTimeS);
    phase.current -= spinRadPerSec[i]! * (time - lastTime.current);
    lastTime.current = time;
    obj.quaternion.setFromUnitVectors(up, normal);
    obj.rotateY(phase.current);
    if (t === 1) onComplete();
  }, -1);
  return (
    <group ref={disc} scale={[flight.diameterMm / 212, 1, flight.diameterMm / 212]} visible={false}>
      <DiscMesh color="#ff781d" emissive="#772200" emissiveIntensity={1} castShadow />
      <mesh position={[0, 0.013, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.075, 0.08, 32, 1, 0, 5.3]} />
        <meshStandardMaterial color="#f7edcf" />
      </mesh>
    </group>
  );
}
