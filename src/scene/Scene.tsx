import { Boathouse } from './environment/Boathouse';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Suspense, useMemo } from 'react';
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

export interface TrajectoryInput {
  id: string;
  points: { x: number; y: number; z: number }[];
  color: string;
  isSelected: boolean;
  landingPoint: { x: number; y: number; z: number };
}

interface SceneProps {
  trajectories?: TrajectoryInput[];
  isAnimating?: boolean;
  animatingTrajectory?: { x: number; y: number; z: number }[];
  onAnimationComplete?: () => void;
  onSelectTrajectory?: (id: string) => void;
}

// Sun direction matches the sky shader's uSunDir uniform.
const SUN_POSITION: [number, number, number] = SUN.clone().multiplyScalar(180).toArray();

function SceneLighting() {
  return (
    <>
      {/* Sky/ground bounce fill */}
      <hemisphereLight args={['#e1edff', '#ae8d72', 1.48]} />

      {/* Warm key light with a shadow frustum fitted to the play area */}
      <directionalLight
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

export function Scene({
  trajectories = [],
  isAnimating = false,
  animatingTrajectory = [],
  onAnimationComplete,
  onSelectTrajectory,
}: SceneProps) {
  // Map to FlightPaths format
  const flightPathData = useMemo(
    () =>
      trajectories.map((t, i) => ({
        id: t.id,
        points: t.points,
        color: t.color,
        isSelected: t.isSelected,
        landingPoint: t.landingPoint,
        opacity: Math.max(0.1, 1 - (trajectories.length - 1 - i) * 0.15),
      })),
    [trajectories],
  );

  const animatingId = isAnimating
    ? trajectories.find((t) => t.points === animatingTrajectory)?.id
    : undefined;

  return (
    <Canvas
      frameloop="demand"
      camera={{
        position: [-79.65, 1.65, 0.23],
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
        <Boathouse />
        <Basket position={[BASKET_X, 0, 0]} />
        <group position={[TEE_X, 0, 0]}>
          <TeePad />

          <FlightPaths
            trajectories={flightPathData}
            animatingId={animatingId}
            onSelect={onSelectTrajectory}
          />
          <Suspense fallback={null}>
            <DistanceMarkers maxDistance={150} interval={20} />
          </Suspense>
          <Thrower
            trajectoryPoints={animatingTrajectory}
            isAnimating={isAnimating}
            onComplete={onAnimationComplete}
          />
        </group>
      </Suspense>

      <CameraController />
    </Canvas>
  );
}
