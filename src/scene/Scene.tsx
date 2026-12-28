import { Cottage } from './environment/Cottage';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Suspense, useLayoutEffect, useRef } from 'react';
import type { DirectionalLight } from 'three';
import { showResult, useAppStore } from '@/store/app-store';
import { AimLine } from './AimLine';
import { Terrain } from './environment/Terrain';
import { TeePad } from './environment/TeePad';
import { Basket } from './environment/Basket';
import { Vegetation } from './environment/Vegetation';
import { DistanceMarkers } from './environment/DistanceMarkers';
import { Horizon } from './environment/Horizon';
import Sky, { FOG_COLOR, SUN } from './environment/Sky';
import { FlightPaths } from './FlightPaths';

import { Thrower } from './Thrower';
import { CameraController } from './CameraController';
import { BASKET_X, TEE_X } from '@/scene/coordinates';

// Sun direction matches the sky shader's uSunDir uniform.
const SUN_POSITION: [number, number, number] = SUN.clone().multiplyScalar(180).toArray();

function SceneLighting() {
  const sunlight = useRef<DirectionalLight>(null);
  const flight = useAppStore((s) => s.trajectories[0]);
  const active = useAppStore((s) => s.isAnimating);
  const landed = useAppStore((s) => s.isLanded);
  // The sun and course stay fixed while exploring. Redraw shadows when the
  // player changes pose, during playback and once after landing or skipping.
  useLayoutEffect(() => {
    if (sunlight.current) sunlight.current.shadow.needsUpdate = true;
  }, [flight, active, landed]);
  return (
    <>
      {/* Sky/ground bounce fill */}
      <hemisphereLight args={['#e1edff', '#ae8d72', 1.48]} />

      {/* Warm key light with a shadow frustum fitted to the play area */}
      <directionalLight
        ref={sunlight}
        shadow-autoUpdate={active}
        position={SUN_POSITION}
        color="#ffdda3"
        intensity={3.25}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-53}
        shadow-camera-right={53}
        shadow-camera-top={53}
        shadow-camera-bottom={-53}
        shadow-camera-near={10}
        shadow-camera-far={380}
        shadow-bias={-0.0002}
        shadow-normalBias={0.012}
      />

      {/* Baked-once local environment map: metal rims, chains and discs pick
          up believable reflections without fetching any HDRI from the network. */}
      <Environment resolution={64} frames={1}>
        <color attach="background" args={['#64798c']} />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#fff3e2"
          scale={[12, 12, 1]}
          position={[-14, 16, 10]}
          rotation={[0, Math.PI / 3, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#bcd6ee"
          scale={[20, 10, 1]}
          position={[0, 18, -12]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.35}
          color="#55703d"
          scale={[24, 24, 1]}
          position={[0, -14, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </Environment>
    </>
  );
}

export function Scene() {
  const flight = useAppStore((s) => s.trajectories[0])!;
  const isAnimating = useAppStore((s) => s.isAnimating);
  const isLanded = useAppStore(showResult);
  const stop = useAppStore((s) => s.stopAnimation);
  const clock = useRef(0);

  return (
    <Canvas
      frameloop="demand"
      camera={{
        position: [-79.65, 2.25, 0],
        fov: 50,
        near: 0.1,
        far: 1200,
      }}
      dpr={[1, 1.6]}
      shadows="percentage"
      gl={{
        antialias: true,
        alpha: false,
        stencil: false,
        powerPreference: 'high-performance',
      }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.05;
      }}
    >
      {/* Atmospheric depth: terrain and trees dissolve into the horizon haze */}
      <fog attach="fog" args={[FOG_COLOR, 33, 298]} />

      <Suspense fallback={null}>
        <Sky />
        <Horizon />
        <SceneLighting />
        <Terrain />
        <Vegetation />
        <Cottage />
        <Basket position={[BASKET_X, 0, 0]} />
        <group position={[TEE_X, 0, 0]}>
          <TeePad />

          <AimLine />
          {(isAnimating || isLanded) && (
            <FlightPaths flight={flight} clock={clock} landed={isLanded} />
          )}
          <Suspense fallback={null}>
            <DistanceMarkers maxDistance={150} interval={20} />
          </Suspense>
          <Thrower flight={flight} isAnimating={isAnimating} onComplete={stop} clock={clock} />
        </group>
      </Suspense>

      <CameraController />
    </Canvas>
  );
}
