/**
 * A resident's body doing what they are doing: waving, objecting, asleep on
 * a bench, filming, haggling (`RESIDENT_GESTURE`). Laid over the pose the
 * clip and the life layer left, on the same bones, the way `applyLife` lays
 * its own: turns about the body's own up, forward and side in the world,
 * because the rigs do not agree on their local axes.
 */

import { MathUtils, Quaternion, Vector3, type Object3D } from 'three';
import { PASTIMES, RESIDENT_GESTURE as G, type ArmPose } from '@roomate/content';
import type { ResidentShown } from '@roomate/sim';
import type { LifeRig } from '../../scene/motionLife.ts';

const UP = new Vector3(0, 1, 0);
const forward = new Vector3();
const side = new Vector3();
const facing = new Quaternion();
const parentTurn = new Quaternion();
const axis = new Vector3();
const turn = new Quaternion();

function turnBone(bone: Object3D | undefined, about: Vector3, angle: number): void {
  if (bone === undefined || Math.abs(angle) < 1e-5) return;
  if (bone.parent === null) parentTurn.identity();
  else bone.parent.getWorldQuaternion(parentTurn);
  axis.copy(about).applyQuaternion(parentTurn.invert());
  bone.quaternion.premultiply(turn.setFromAxisAngle(axis, angle));
  bone.updateMatrixWorld(true);
}

/** How far into a gesture the body is, 0 to 1: eased in, held, eased out. */
export function gestureShare(t: number, lasts: number, inS: number, outS: number): number {
  const up = MathUtils.smoothstep(t, 0, inS);
  const down = 1 - MathUtils.smoothstep(t, lasts - outS, lasts);
  return Math.min(up, down);
}

const joint = new Vector3();
const tip = new Vector3();
const wanted = new Vector3();
const swing = new Quaternion();
const none = new Quaternion();

/** Turns a bone so the joint at its end lies in the way `wanted` points, by a share. */
function aimBone(bone: Object3D | undefined, share: number): void {
  const end = bone?.children[0];
  if (bone === undefined || end === undefined || share < 1e-3) return;
  bone.getWorldPosition(joint);
  end.getWorldPosition(tip).sub(joint).normalize();
  swing.setFromUnitVectors(tip, wanted.normalize()).slerp(none, 1 - share);
  if (bone.parent === null) parentTurn.identity();
  else bone.parent.getWorldQuaternion(parentTurn);
  /* The turn is in the world; the bone's own is under its parent's. */
  turn.copy(parentTurn).invert().multiply(swing).multiply(parentTurn);
  bone.quaternion.premultiply(turn);
  bone.updateMatrixWorld(true);
}

/** Points an arm (0 left, 1 right) by a share. `beat` moves the paw out, up and ahead of the pose. */
function poseArm(
  rig: LifeRig,
  index: 0 | 1,
  pose: ArmPose,
  share: number,
  beat: readonly [number, number, number] = [0, 0, 0],
): void {
  const away = index === 0 ? 1 : -1;
  const [uo, uu, ua] = pose.upper;
  wanted
    .set(0, uu, 0)
    .addScaledVector(side, away * uo)
    .addScaledVector(forward, ua);
  aimBone(rig.arm[index], share);
  const [fo, fu, fa] = pose.fore;
  wanted
    .set(0, fu + beat[1], 0)
    .addScaledVector(side, away * (fo + beat[0]))
    .addScaledVector(forward, fa + beat[2]);
  aimBone(rig.fore[index], share);
}

/** What they do with nobody about. `seconds` runs the prop as well, so the two keep time. */
function applyDoing(
  rig: LifeRig,
  doing: ResidentShown['doing'],
  seconds: number,
  k: number,
  swinging: boolean,
): void {
  const beat = (hz: number): number => Math.sin(seconds * hz * Math.PI * 2);
  switch (doing) {
    case 'nap': {
      const phase = (seconds / G.nap.periodS) % 1;
      /* Sinks slowly all the way through, then catches itself. */
      const caught = MathUtils.smoothstep(phase, 1 - G.nap.catchShare, 1);
      const sunk = Math.sqrt(phase) * (1 - caught);
      turnBone(rig.spine, forward, G.nap.list * sunk * k);
      turnBone(rig.neck, side, G.nap.chin * 0.5 * sunk * k);
      turnBone(rig.head, side, G.nap.chin * (0.25 + 0.75 * sunk) * k);
      break;
    }
    case 'film':
      poseArm(rig, 1, G.film.arm, k);
      turnBone(rig.head, side, G.film.chin * k);
      break;
    case 'inspect':
      poseArm(rig, 1, G.inspect.arm, k);
      turnBone(rig.head, side, G.inspect.chin * k);
      turnBone(rig.head, UP, G.inspect.sway * beat(G.inspect.hz) * k);
      break;
    case 'haggle': {
      const tap = Math.max(0, beat(G.haggle.hz));
      poseArm(rig, 1, G.haggle.arm, k, [0, -G.haggle.beat * tap, 0]);
      break;
    }
    case 'deliver':
      for (const index of [0, 1] as const) poseArm(rig, index, G.deliver.arm, k);
      break;
    case 'sweep':
      turnBone(rig.chest, UP, G.sweep.twist * (swinging ? beat(PASTIMES.sweepHz) : 0) * k);
      for (const index of [0, 1] as const) poseArm(rig, index, G.sweep.arm, k);
      break;
    case 'perform':
      poseArm(rig, 0, G.perform.left, k);
      poseArm(rig, 1, G.perform.right, k, [0, G.perform.strum * beat(G.perform.hz), 0]);
      turnBone(rig.head, side, G.perform.nod * beat(G.perform.hz / 2) * k);
      break;
    default:
  }
}

/** Whether a sweeper's broom is moving: not while they have something to say about you. */
export function broomGoing(shown: Pick<ResidentShown, 'gesture'>): boolean {
  return shown.gesture === null || shown.gesture === 'notice' || shown.gesture === 'witness';
}

/** Lays it on. Returns how far off the ground they are, metres. */
export function applyResident(rig: LifeRig, shown: ResidentShown, seconds: number): number {
  rig.root.updateMatrixWorld(true);
  rig.root.getWorldQuaternion(facing);
  forward.set(0, 0, 1).applyQuaternion(facing).setY(0).normalize();
  side.crossVectors(UP, forward).normalize();

  const { gesture, gestureS: t, gestureLasts: lasts } = shown;
  const wave = gesture === 'wave' ? gestureShare(t, lasts, G.wave.inS, G.wave.outS) : 0;
  const cross = gesture === 'object' ? gestureShare(t, lasts, G.object.inS, G.object.outS) : 0;
  const jump = gesture === 'startle' ? gestureShare(t, lasts, G.startle.inS, G.startle.outS) : 0;
  const sigh = gesture === 'sigh' ? gestureShare(t, lasts, G.sigh.inS, G.sigh.outS) : 0;
  const look = gesture === 'witness' ? gestureShare(t, lasts, G.witness.inS, G.witness.outS) : 0;

  /* What they were doing gives way to it, and comes back as it ends. */
  applyDoing(rig, shown.doing, seconds, 1 - Math.max(wave, cross, jump), broomGoing(shown));

  if (wave > 0) {
    const beat = Math.sin(t * G.wave.hz * Math.PI * 2);
    poseArm(rig, 1, G.wave.arm, wave, [G.wave.swing * beat, 0, 0]);
  }
  if (cross > 0) {
    const beat = Math.sin(t * G.object.hz * Math.PI * 2);
    turnBone(rig.spine, side, -G.object.lean * cross);
    if (shown.doing === 'sweep') {
      /* One paw keeps the broom; the other shows you what you did. */
      poseArm(rig, 0, G.sweep.arm, cross);
      poseArm(rig, 1, G.blame.arm, cross, [0, G.object.beat * beat, 0]);
    } else {
      for (const index of [0, 1] as const)
        poseArm(rig, index, G.object.arm, cross, [0, G.object.beat * beat, 0]);
    }
  }
  if (jump > 0) {
    turnBone(rig.spine, side, -G.startle.lean * jump);
    for (const index of [0, 1] as const) poseArm(rig, index, G.startle.arm, jump);
  }
  if (gesture === 'stare') {
    /* A long look at the feet, and then, slowly, at whose they are. */
    const { chin, up, feetShare, liftShare, inS } = G.stare;
    const lift = MathUtils.smoothstep(t / lasts, feetShare, feetShare + liftShare);
    const down = MathUtils.smoothstep(t, 0, inS);
    turnBone(rig.head, side, MathUtils.lerp(chin, up, lift) * down);
  }
  if (sigh > 0) {
    turnBone(rig.spine, side, G.sigh.slump * sigh);
    turnBone(rig.head, side, G.sigh.chin * sigh);
  }
  if (look > 0 && shown.lookAt !== null) {
    const to = Math.atan2(
      shown.lookAt.x - rig.root.position.x,
      shown.lookAt.z - rig.root.position.z,
    );
    const from = Math.atan2(forward.x, forward.z);
    const yaw = Math.atan2(Math.sin(to - from), Math.cos(to - from));
    turnBone(rig.chest, UP, MathUtils.clamp(yaw, -G.witness.twist, G.witness.twist) * look);
  }
  return gesture === 'startle' ? G.startle.hopM * Math.sin(Math.PI * Math.min(1, t / lasts)) : 0;
}
