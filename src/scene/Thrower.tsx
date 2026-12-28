import { useMemo, useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { useAppStore } from '@/store/app-store';
import { releaseFor } from '@/lib/release';
import { createAthlete } from './Athlete';
import { RELEASE, localRoll } from './kinematics';
import { throwerMirror } from './throwerPose';
import { AnimatedDisc, type AnimatedDiscProps } from './AnimatedDisc';

const up = new Vector3(0, 1, 0);

// The hand, disc and trail share one clock. Rotate only the athlete:
// the flight samples already include the selected heading.
export function Thrower(props: AnimatedDiscProps) {
  const { flight, isAnimating, clock: clockRef } = props;
  const invalidate = useThree((s) => s.invalidate);
  const landed = useAppStore((s) => s.isLanded);
  const type = useAppStore((s) => s.throwType);
  const hyzer = useAppStore((s) => s.hyzerAngleDeg);
  const style = useAppStore((s) => releaseFor(s).style);
  const aim = (useAppStore((s) => s.aimDeg) * Math.PI) / 180;
  const rig = useMemo(() => createAthlete(), []);
  const previous = useRef(flight);
  useEffect(() => invalidate(), [invalidate, flight, isAnimating]);
  useEffect(() => () => rig.dispose(), [rig]);
  useFrame((_, dt) => {
    // Discard the first delta after an idle demand-rendered frame. Subsequent
    // deltas are real elapsed time, even on a slow GPU.
    if (!isAnimating || previous.current !== flight) clockRef.current = 0;
    else clockRef.current += dt;
    previous.current = flight;
    if (isAnimating && flight.points.length > 1) invalidate();
    const t = landed ? RELEASE + 1.1 : Math.min(RELEASE + 1.1, clockRef.current);
    if (clockRef.current <= RELEASE + 1.1 + dt) {
      rig.pose(type, t, flight.points[0]!.z, localRoll(type, hyzer), style);
      const n = flight.normals[0]!;
      const local = new Vector3(n.x, n.z, n.y).applyAxisAngle(up, aim);
      local.z *= throwerMirror(type);
      rig.disc.quaternion.setFromUnitVectors(up, local);
    }
  }, -2);
  return (
    <>
      <group rotation={[0, -aim, 0]}>
        <primitive object={rig.root} />
      </group>
      <AnimatedDisc {...props} />
    </>
  );
}
