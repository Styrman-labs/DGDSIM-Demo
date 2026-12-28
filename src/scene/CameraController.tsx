import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Vector3 } from 'three';
import { useAppStore } from '@/store/app-store';
import { TEE_X, BASKET_X, toWorldPosition } from '@/scene/coordinates';
import { surfaceHeightM } from './course';

const up = new Vector3(0, 1, 0);
const tee = new Vector3(TEE_X, 1.48, 0);

export function CameraController() {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, invalidate } = useThree();
  const mode = useAppStore((s) => s.cameraMode);
  const heading = (useAppStore((s) => s.aimDeg) * Math.PI) / 180;
  const landing = useAppStore((s) => (s.isLanded ? s.trajectories[0]?.landingPoint : undefined));
  const freeOrbit = useRef(false);
  const previousHeading = useRef(heading);

  useEffect(() => {
    if (mode !== 'orbit' || previousHeading.current !== heading) freeOrbit.current = false;
    previousHeading.current = heading;
    invalidate();
  }, [mode, heading, landing, invalidate]);

  useFrame((_, dt) => {
    const controls = controlsRef.current;
    if (!controls || (mode === 'orbit' && freeOrbit.current)) return;

    const disc = useAppStore.getState().currentAnimPosition;
    // The opening view looks straight down the chosen line. A manual orbit
    // stays where the player put it until a new heading is chosen.
    const target = tee.clone();
    const offset = new Vector3(-4.65, 0.77, 0).applyAxisAngle(up, -heading);
    const follow = mode === 'follow' || mode === 'goToDisc';
    if (follow && landing) {
      // From behind the marker look towards the basket. Use the same final
      // position as the results, even if a throw left the flat corridor.
      target.copy(toWorldPosition(landing));
      offset.set(target.x - BASKET_X, 0, target.z);
      if (offset.lengthSq() < 0.01) offset.set(-1, 0, 0);
      offset.normalize().multiplyScalar(5);
      offset.y = 2.2;
    } else if (follow && disc) {
      target.copy(toWorldPosition(disc));
      offset.set(-2.4, 0.73, 0.36).applyAxisAngle(up, -heading);
    } else if (mode === 'sideLeft' || mode === 'sideRight') {
      const point = disc ?? landing;
      if (point) target.copy(toWorldPosition(point));
      else target.set(-35, 2, 0);
      offset.set(TEE_X, 5, mode === 'sideLeft' ? -5 : 5).sub(target);
    } else if (mode === 'overhead') {
      // The slight offset keeps the tee at the bottom, basket at the top.
      target.set(9, 0, 0);
      offset.set(-0.2, 220, 0);
    } else if (mode === 'goToThrower') {
      target.set(TEE_X - 0.61, 1.07, 0);
      offset.set(2.34, 0.18, -1.32);
    }

    const position = target.clone().add(offset);
    position.y = Math.max(position.y, surfaceHeightM(position.x - TEE_X, position.z) + 0.65);
    const ease = 1 - Math.exp(-(follow && disc ? 32 : 12) * dt);
    camera.position.lerp(position, ease);
    controls.target.lerp(target, ease);
    controls.update();
    if (
      camera.position.distanceToSquared(position) + controls.target.distanceToSquared(target) >
      1e-7
    )
      invalidate();
  });

  const orbit = mode === 'orbit';
  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      onStart={() => {
        if (orbit) freeOrbit.current = true;
      }}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.55}
      zoomSpeed={0.9}
      panSpeed={0.8}
      screenSpacePanning={false}
      zoomToCursor={orbit}
      minPolarAngle={0}
      maxPolarAngle={orbit ? Math.PI / 2 - 0.02 : Math.PI}
      minDistance={1.2}
      maxDistance={280}
      enableRotate={orbit}
      enableZoom={orbit}
      enablePan={orbit}
      target={[TEE_X, 1.48, 0]}
    />
  );
}
