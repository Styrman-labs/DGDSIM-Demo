import { useFrame } from '@react-three/fiber';
import { useRef, useEffect, type RefObject } from 'react';
import { Group, MathUtils } from 'three';
import { useAppStore } from '@/store/app-store';
import { DiscMesh } from './environment/DiscModel';
import { RELEASE, flightFraction, localRoll } from './kinematics';
import { throwerMirror } from './throwerPose';

export interface AnimatedDiscProps {
  trajectoryPoints: { x: number; y: number; z: number }[];
  isAnimating: boolean;
  onComplete?: () => void;
  clock: RefObject<number>;
}

export function AnimatedDisc({
  trajectoryPoints: points,
  isAnimating,
  onComplete,
  clock,
}: AnimatedDiscProps) {
  const disc = useRef<Group>(null);
  useEffect(() => {
    useAppStore.getState().setCurrentAnimPosition(null);
    if (isAnimating && points.length < 2) onComplete?.();
  }, [isAnimating, points, onComplete]);
  useFrame(() => {
    const obj = disc.current;
    if (!obj) return;
    obj.visible = isAnimating && clock.current >= RELEASE && points.length > 1;
    if (!obj.visible) return;
    const state = useAppStore.getState();
    const t = flightFraction(clock.current, points.length);
    const index = t * (points.length - 1);
    const i = Math.min(Math.floor(index), points.length - 2);
    const a = points[i]!,
      b = points[i + 1]!;
    const p = {
      x: MathUtils.lerp(a.x, b.x, index - i),
      y: MathUtils.lerp(a.y, b.y, index - i),
      z: MathUtils.lerp(a.z, b.z, index - i),
    };
    state.setCurrentAnimPosition(p);
    obj.position.set(p.x, p.z, p.y);
    obj.rotation.set(
      localRoll(state.throwType, state.hyzerAngleDeg) * throwerMirror(state.throwType),
      0,
      Math.atan2(b.z - a.z, Math.hypot(b.x - a.x, b.y - a.y)) * 0.5,
    );
    if (t === 1) onComplete?.();
  }, -1);
  return (
    <group ref={disc} visible={false}>
      <DiscMesh color="#ff781d" emissive="#772200" emissiveIntensity={1} castShadow />
    </group>
  );
}
