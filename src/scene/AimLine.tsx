import { useMemo } from 'react';
import { Html, Line } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { useAppStore } from '@/store/app-store';
import { aimAt, HOLE_M, TEE_X, surfaceHeightM } from './course';

/** Both surfaces are invisible click targets in the tee's local frame.
 * The far plane catches clicks near the horizon, including the basket.
 * Camera drags must never change the release direction. */
export function AimLine() {
  const aim = useAppStore((s) => s.aimDeg);
  const setThrow = useAppStore((s) => s.setThrow);
  const active = useAppStore((s) => s.isAnimating);
  const offset = Math.tan((aim * Math.PI) / 180) * HOLE_M;
  const line = useMemo(
    () =>
      Array.from({ length: HOLE_M + 1 }, (_, x): [number, number, number] => {
        const y = (offset * x) / HOLE_M;
        return [x, surfaceHeightM(x, y) + 0.045, y];
      }),
    [offset],
  );
  function pick(event: ThreeEvent<MouseEvent>) {
    if (event.delta > 4 || event.button !== 0 || active) return;
    const aimDeg = aimAt(event.point.x - TEE_X, event.point.z);
    if (aimDeg === null) return;
    event.stopPropagation();
    setThrow({ aimDeg });
  }
  return (
    <>
      {!active && (
        <group visible={false} onClick={pick}>
          <mesh position={[HOLE_M / 2, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[HOLE_M, 2 * HOLE_M]} />
          </mesh>
          <mesh position={[HOLE_M, 10, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[2 * HOLE_M, 20]} />
          </mesh>
        </group>
      )}
      <Line
        points={line}
        color="#ffd076"
        lineWidth={2}
        dashed
        dashSize={1.4}
        gapSize={0.85}
        transparent
        opacity={active ? 0.45 : 0.95}
        depthWrite={false}
        depthTest={false}
        toneMapped={false}
        fog={false}
      />
      {!active && (
        <Html
          center
          position={line[HOLE_M]!}
          zIndexRange={[2, 0]}
          wrapperClass="pointer-events-none"
        >
          <div
            data-testid="aim-reticle"
            className="size-5 rounded-full border-2 border-amber-300 shadow-[0_0_3px_#000] grid place-items-center"
          >
            <div className="size-1 rounded-full bg-amber-200" />
          </div>
        </Html>
      )}
    </>
  );
}
