import { useMemo, useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useAppStore } from '@/store/app-store';
import { createAthlete } from './Athlete';
import { RELEASE, localRoll } from './kinematics';
import { AnimatedDisc, type AnimatedDiscProps } from './AnimatedDisc';

// The hand and airborne disc read the same time. A new flight resets both
// even when Simulate is pressed again in the middle of playback.
export function Thrower(props: Omit<AnimatedDiscProps, 'clock'>) {
  const invalidate = useThree((s) => s.invalidate);
  const type = useAppStore((s) => s.throwType);
  const hyzer = useAppStore((s) => s.hyzerAngleDeg);
  const release = useAppStore((s) => s.releaseHeightM);
  useEffect(
    () => invalidate(),
    [invalidate, type, hyzer, release, props.isAnimating, props.trajectoryPoints],
  );
  const rig = useMemo(() => createAthlete(), []);
  const clock = useRef(0);
  const previous = useRef(props.trajectoryPoints);
  useEffect(() => () => rig.dispose(), [rig]);
  useFrame((_, dt) => {
    if (!props.isAnimating || previous.current !== props.trajectoryPoints) clock.current = 0;
    previous.current = props.trajectoryPoints;
    if (props.isAnimating && props.trajectoryPoints.length > 1) {
      clock.current += Math.min(0.08, dt);
      invalidate();
    }
    const t = clock.current;
    const h = props.trajectoryPoints[0]?.z ?? release;
    const angle = localRoll(type, hyzer);
    if (t < RELEASE + 1.25) rig.pose(type, t, h, angle);
  }, -2);
  return (
    <>
      <primitive object={rig.root} />
      <AnimatedDisc {...props} clock={clock} />
    </>
  );
}
