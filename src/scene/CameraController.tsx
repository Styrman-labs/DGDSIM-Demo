import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { useAppStore } from '@/store/app-store';
import { TEE_X, toWorldPosition } from '@/scene/coordinates';

const THROWER_POS = new THREE.Vector3(TEE_X, 1.2, 0);
const DEFAULT_CAM_POS = new THREE.Vector3(-79.65, 1.65, 0.23);

export function CameraController() {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, invalidate } = useThree();
  const cameraMode = useAppStore((s) => s.cameraMode);
  const isAnimating = useAppStore((s) => s.isAnimating);
  const trajectories = useAppStore((s) => s.trajectories);

  useEffect(() => invalidate(), [cameraMode, trajectories, invalidate]);
  const currentPos = useRef(DEFAULT_CAM_POS.clone());
  const currentTarget = useRef(THROWER_POS.clone());
  const prevModeRef = useRef(cameraMode);
  const landingTimeRef = useRef<number | null>(null);
  const prevAnimatingRef = useRef(isAnimating);

  useEffect(() => {
    if (prevAnimatingRef.current && !isAnimating && cameraMode === 'follow') {
      landingTimeRef.current = Date.now();
    }
    if (isAnimating) {
      landingTimeRef.current = null;
    }
    prevAnimatingRef.current = isAnimating;
  }, [isAnimating, cameraMode]);

  useFrame((_state, delta) => {
    if (!controlsRef.current) return;

    const currentAnimPosition = useAppStore.getState().currentAnimPosition;
    const lerpFactor = 1 - Math.pow(0.001, delta);

    if (prevModeRef.current !== cameraMode) {
      currentPos.current.copy(camera.position);
      currentTarget.current.copy(controlsRef.current.target);
      prevModeRef.current = cameraMode;
    }

    if (cameraMode === 'orbit') {
      controlsRef.current.update();
      return;
    }

    const lastPosition = currentPos.current.clone();
    const lastTarget = currentTarget.current.clone();
    if (cameraMode === 'follow') {
      if (isAnimating && currentAnimPosition) {
        const discPos = toWorldPosition(currentAnimPosition);
        const offset = new THREE.Vector3(-2.4, 0.73, 0.36);
        const targetCamPos = discPos.clone().add(offset);

        currentPos.current.lerp(targetCamPos, Math.min(1, lerpFactor * 4));
        camera.position.copy(currentPos.current);

        currentTarget.current.lerp(discPos, Math.min(1, lerpFactor * 6));
        controlsRef.current.target.copy(currentTarget.current);
      } else {
        const shouldReturn = !landingTimeRef.current || Date.now() - landingTimeRef.current > 2000;
        if (shouldReturn) {
          const behindPos = DEFAULT_CAM_POS;

          currentPos.current.lerp(behindPos, Math.min(1, lerpFactor * 2));
          camera.position.copy(currentPos.current);

          currentTarget.current.lerp(THROWER_POS, Math.min(1, lerpFactor * 2));
          controlsRef.current.target.copy(currentTarget.current);
        }
      }
    } else if (cameraMode === 'sideLeft' || cameraMode === 'sideRight') {
      const sidePos = new THREE.Vector3(TEE_X, 5, cameraMode === 'sideLeft' ? -5 : 5);
      const sideTarget =
        isAnimating && currentAnimPosition
          ? toWorldPosition(currentAnimPosition)
          : new THREE.Vector3(-35, 2, 0);

      currentPos.current.lerp(sidePos, Math.min(1, lerpFactor * 2));
      camera.position.copy(currentPos.current);

      currentTarget.current.lerp(sideTarget, Math.min(1, lerpFactor * 3));
      controlsRef.current.target.copy(currentTarget.current);
    } else if (cameraMode === 'overhead') {
      const overheadPos = new THREE.Vector3(0, 80, 0);
      const overheadTarget = new THREE.Vector3(0, 0, 0);

      currentPos.current.lerp(overheadPos, Math.min(1, lerpFactor * 2));
      camera.position.copy(currentPos.current);

      currentTarget.current.lerp(overheadTarget, Math.min(1, lerpFactor * 2));
      controlsRef.current.target.copy(currentTarget.current);
    } else if (cameraMode === 'goToDisc') {
      const latestLanding =
        trajectories.length > 0 ? trajectories[trajectories.length - 1]!.landingPoint : null;
      if (latestLanding) {
        const discPos = toWorldPosition(latestLanding);
        const camPos = discPos.clone().add(new THREE.Vector3(-8, 6, 8));

        currentPos.current.lerp(camPos, Math.min(1, lerpFactor * 3));
        camera.position.copy(currentPos.current);

        currentTarget.current.lerp(discPos, Math.min(1, lerpFactor * 4));
        controlsRef.current.target.copy(currentTarget.current);
      }
    } else if (cameraMode === 'goToThrower') {
      // Keep the lens inside the course sign and center the full stance.
      const aim = new THREE.Vector3(TEE_X - 0.61, 1.07, 0);
      const camPos = aim.clone().add(new THREE.Vector3(2.34, 0.18, -1.32));

      currentPos.current.lerp(camPos, Math.min(1, lerpFactor * 3));
      camera.position.copy(currentPos.current);

      currentTarget.current.lerp(aim, Math.min(1, lerpFactor * 4));
      controlsRef.current.target.copy(currentTarget.current);
    }

    controlsRef.current.update();
    if (
      lastPosition.distanceToSquared(currentPos.current) +
        lastTarget.distanceToSquared(currentTarget.current) >
        1e-9 ||
      (cameraMode === 'follow' && landingTimeRef.current && Date.now() - landingTimeRef.current < 2100)
    ) {
      _state.invalidate();
    }
  });

  const isOrbit = cameraMode === 'orbit';

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={isOrbit ? 0.55 : 1}
      zoomSpeed={0.9}
      panSpeed={0.8}
      screenSpacePanning={false}
      zoomToCursor={isOrbit}
      minPolarAngle={0}
      maxPolarAngle={Math.PI / 2 - 0.02}
      minDistance={1.2}
      maxDistance={280}
      enableRotate={isOrbit}
      enableZoom={isOrbit}
      enablePan={isOrbit}
      target={[-75.6, 1.51, -0.04]}
    />
  );
}
