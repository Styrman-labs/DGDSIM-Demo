import { MathUtils, Quaternion, Vector3 } from 'three';
import { athlete, handHeightM, TEE_SURFACE, type Footwork } from '../lib/height';
import { SIM_DT_S } from '@/physics/constants';
import type { ThrowType, Vec3 } from '@/physics/types';
import { samplePose, throwerMirror } from './throwerPose';

export const RELEASE = 1.06;
export { TEE_SURFACE, type Footwork };
const up = new Vector3(0, 1, 0);
const { smoothstep, lerp } = MathUtils;
// The skeleton is right-handed. Mirroring the root supplies the left-handed sign.
export function localRoll(type: ThrowType, hyzerDeg: number) {
  return MathUtils.degToRad(hyzerDeg) * (type.endsWith('FH') ? 1 : -1);
}

/** Undo the heading and handedness already applied by the parent groups. */
export function gripTilt(type: ThrowType, normal: Vec3, aimRad: number) {
  const local = new Vector3(normal.x, normal.z, normal.y).applyAxisAngle(up, aimRad);
  local.z *= throwerMirror(type);
  return new Quaternion().setFromUnitVectors(up, local);
}

/** Fractional sample index normalized to [0,1]. Ground contact may cut the last step short. */
export function flightFraction(time: number, samples: number, duration = (samples - 1) * SIM_DT_S) {
  const elapsed = time - RELEASE;
  if (elapsed <= 0) return 0;
  if (elapsed >= duration || samples < 2) return 1;
  const fullSteps = samples - 2;
  const tail = elapsed - fullSteps * SIM_DT_S;
  const index =
    tail <= 0 ? elapsed / SIM_DT_S : fullSteps + tail / (duration - fullSteps * SIM_DT_S);
  return index / (samples - 1);
}

/** Two-bone IK. The pole picks the plane and the positive bend direction.
 * Returns a joint on the limb's perpendicular bisector for equal bones. */
function hinge(root: Vector3, tip: Vector3, pole: Vector3, a: number, b: number) {
  const axis = tip.clone().sub(root);
  const reach = Math.max(axis.length(), 0.001);
  axis.divideScalar(reach);
  const mid = (reach * reach + a * a - b * b) / (2 * reach);
  const height = Math.sqrt(Math.max(0, a * a - mid * mid));
  const bend = pole.clone().addScaledVector(axis, -pole.dot(axis)).normalize();
  return root.clone().addScaledVector(axis, mid).addScaledVector(bend, height);
}

// Animate a right-handed local skeleton. The parent reflects all joints for lefties.
// Release is pinned to physics (0, releaseHeight, 0), relative to the tee.
export function delivery(
  type: ThrowType,
  time: number,
  customHeight: number | undefined,
  style: Footwork = 'manual',
  discTilt?: Quaternion,
) {
  const handHeight = handHeightM(type, style);
  const releaseHeight = customHeight ?? handHeight;
  // Scale the reach-back and stride, keeping the release fixed at the throw line.
  // Narrow the stance to keep both legs in reach throughout the swing. The standstill keeps both feet planted.
  const stride = style === 'standstill' ? 0 : style === 'step' ? 0.55 : 1;
  const fore = type.endsWith('FH');
  const load = smoothstep(time, 0.04, 0.62);
  const step = smoothstep(time, 0.36, 0.91);
  const uncoil = smoothstep(time, 0.66, RELEASE);
  const snap = smoothstep(time, 0.84, RELEASE);
  const whip = MathUtils.clamp((time - 0.84) / (RELEASE - 0.84), 0, 1) ** 2;
  const finish = smoothstep(time, RELEASE, 1.52);
  const settle = smoothstep(time, 1.55, 2.1);
  const push = (load - uncoil) * (0.55 + 0.45 * stride);
  const dip = (1 - smoothstep(releaseHeight, 0.3, handHeight)) * (uncoil - finish);
  const high = smoothstep(releaseHeight, handHeight, 1.8) * (uncoil - finish);
  const lean = athlete.leanRad + 0.14 * push + 0.7 * dip + 0.18 * finish - 0.11 * settle;
  const pelvis = new Vector3(
    -0.76 + (-0.01 - 0.21 * load + 0.22 * step) * stride + 0.25 * uncoil + 0.09 * finish,
    athlete.pelvis -
      0.068 * push -
      athlete.plantDrop * step -
      0.34 * dip +
      0.05 * high +
      0.056 * finish,
    (fore ? -0.51 : 0.38) + (fore ? 0.1 : -0.19) * (uncoil - finish),
  );
  const yaw = fore
    ? 0.1 + 0.96 * push - 0.48 * snap - 0.55 * finish + 0.86 * settle
    : 1.22 - 0.39 * (1 - load) + 0.96 * push - 0.78 * uncoil - 1.42 * finish + 0.92 * settle;
  const hipYaw = fore
    ? 0.22 + 0.6 * push - 0.68 * uncoil + 0.34 * settle
    : 1.29 + 0.3 * push - 0.95 * uncoil - 0.82 * finish + 0.61 * settle;
  const local = (x: number, y: number, z: number) =>
    new Vector3(x, y, z)
      .applyAxisAngle(new Vector3(0, 0, 1), -lean)
      .applyAxisAngle(up, yaw)
      .add(pelvis);
  // Keep the wrist at the rim even for a vertical roller, with the disc
  // centre at the origin of the simulated trajectory.
  const grip = new Vector3(0.085, 0, fore ? -0.078 : -0.073);
  if (discTilt) grip.applyQuaternion(discTilt);
  const goal = new Vector3(0, releaseHeight - TEE_SURFACE, 0).sub(grip);
  // An extreme low release needs a deeper plant. Move the body rather
  // than stretching the arm or letting the disc jump at handoff.
  const reach = goal.clone().sub(local(0, athlete.shoulder, 0.192));
  const extra = Math.max(0, reach.length() - 0.625);
  pelvis.addScaledVector(reach.normalize(), extra * snap * (1 - finish));
  const shoulder = local(0, athlete.shoulder, 0.192);
  const freeShoulder = local(0, athlete.shoulder, -0.192);
  const hand = new Vector3();
  if (fore) {
    hand
      .set(-0.46, 1.08, -0.06)
      .lerp(new Vector3(-1.04 - 0.28 * stride, 1.46, 0.11), load)
      .lerp(new Vector3(-0.67, 1.08, 0.27), uncoil)
      .lerp(goal, whip);
  } else {
    hand
      .set(-0.72, 1.24, -0.003)
      .lerp(new Vector3(-1.13 - 0.34 * stride, 1.18, -0.16), load)
      .lerp(new Vector3(-0.68, 1.21, -0.19), smoothstep(time, 0.67, 0.91))
      .lerp(goal, whip);
  }
  hand
    .lerp(fore ? new Vector3(-0.12, 1.34, -0.88) : new Vector3(-0.45, 1.56, 1.14), finish)
    .lerp(local(0.23, -0.04, 0.34), settle);
  // Carry the hand past the release before the arm folds across the body.
  const coast = Math.max(0, time - RELEASE);
  hand.x += 5.4 * coast * Math.exp(-coast * 11);
  // Limit reach on the windup. The stance compresses for low releases.
  const limit = (hand: Vector3, shoulder: Vector3) =>
    hand.sub(shoulder).clampLength(0.13, 0.64).add(shoulder);
  limit(hand, shoulder);
  const lead = new Vector3();
  const elbowBend = samplePose(type, Math.min(1, time / 1.26), lead);
  // Keep the elbow ahead of the wrist as the backhand circles the shoulder.
  const arm = hand.clone().sub(shoulder);
  const pole = fore
    ? new Vector3(-0.96, -0.55, 0.09)
    : new Vector3(-arm.z, -0.24, arm.x).normalize();
  pole.addScaledVector(lead, elbowBend * 0.22);
  const elbow = hinge(shoulder, hand, pole, 0.325, 0.322);
  const freeHand = local(0.21, 0.045, -0.275)
    .lerp(local(0.18, 0.36, -0.71), push)
    .lerp(local(-0.16, 0.19, -0.45), uncoil)
    .lerp(local(0.15, 0.16, -0.72), finish)
    .lerp(local(0.13, -0.08, -0.26), settle);
  limit(freeHand, freeShoulder);
  const freeElbow = hinge(
    freeShoulder,
    freeHand,
    new Vector3(-1, -0.76, -0.22).applyAxisAngle(up, yaw),
    0.325,
    0.322,
  );
  const legs = ([1, -1] as const).map((side) => {
    const plant = fore ? side === -1 : side === 1;
    const hip = new Vector3(0, -0.015, side * 0.098).applyAxisAngle(up, hipYaw).add(pelvis);
    const pivot = finish * (plant ? 0.92 : 1.55) * (0.3 + 0.7 * stride);
    const roll = smoothstep(time, 0.75, RELEASE) * (1 - finish);
    const lift =
      stride *
      (plant ? 0.078 * Math.sin(Math.PI * step) : 0.27 * finish - 0.21 * settle + 0.117 * roll);
    const ankle = new Vector3(
      plant
        ? lerp(-0.42, -0.245 - (fore ? 0.281 : 0.232) * (1 - step), stride)
        : lerp(-0.76, -1.057 + 0.227 * finish + 0.16 * settle, stride),
      0.088 + lift,
      (fore ? -0.48 : 0.44) + side * 0.144 + (plant ? 0 : (fore ? 1 : -1) * 0.35 * finish * stride),
    );
    const footYaw = (plant ? (fore ? 0.32 : 1.22) : fore ? 1.12 : 1.7) - pivot;
    const knee = hinge(
      hip,
      ankle,
      new Vector3(1, 0, side * 0.1).applyAxisAngle(up, lerp(footYaw, hipYaw, 0.44)),
      0.466,
      0.45,
    );
    return {
      hip,
      knee,
      ankle,
      footYaw,
      tilt: plant ? 0 : stride * (-0.4 * finish + 0.29 * settle - 0.66 * roll),
    };
  });
  const held = hand.clone().add(grip);
  const headYaw = 0.12 + 0.35 * push + 0.34 * (yaw - 1.1);
  return {
    pelvis,
    hipYaw,
    yaw,
    lean,
    headYaw,
    shoulder,
    freeShoulder,
    elbow,
    freeElbow,
    hand,
    freeHand,
    held,
    legs,
    neck: local(0.032, athlete.neck, 0),
  };
}
