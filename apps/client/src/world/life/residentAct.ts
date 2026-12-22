/**
 * A resident's body doing what they are doing: waving, objecting, asleep on
 * a bench, filming, haggling (`RESIDENT_GESTURE`). Laid over the pose the
 * clip and the life layer left, on the same bones, the way `applyLife` lays
 * its own: turns about the body's own up, forward and side in the world,
 * because the rigs do not agree on their local axes.
 */

import { MathUtils, Quaternion, Vector3, type Object3D } from 'three';
import { PASTIMES, RESIDENT_GESTURE as G } from '@roomate/content';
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

/** An arm by its place in the rig (0 left, 1 right): forward, out to its own side, and the elbow. */
function setArm(rig: LifeRig, index: 0 | 1, raise: number, out: number, elbow: number): void {
  const away = index === 0 ? 1 : -1;
  turnBone(rig.arm[index], side, -raise);
  turnBone(rig.arm[index], forward, away * out);
  turnBone(rig.fore[index], side, -elbow);
}

/** What they do with nobody about. `seconds` runs the prop as well, so the two keep time. */
function applyDoing(rig: LifeRig, doing: ResidentShown['doing'], seconds: number, k: number): void {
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
      setArm(rig, 1, (G.film.raise + G.film.bob * beat(G.film.hz)) * k, 0, G.film.elbow * k);
      turnBone(rig.head, side, G.film.chin * k);
      break;
    case 'inspect':
      setArm(rig, 1, G.inspect.raise * k, 0, G.inspect.elbow * k);
      turnBone(rig.head, side, G.inspect.chin * k);
      turnBone(rig.head, UP, G.inspect.sway * beat(G.inspect.hz) * k);
      break;
    case 'haggle': {
      const tap = Math.max(0, beat(G.haggle.hz));
      setArm(rig, 1, G.haggle.raise * k, 0, (G.haggle.elbow - G.haggle.beat * tap) * k);
      break;
    }
    case 'deliver':
      for (const index of [0, 1] as const)
        setArm(rig, index, G.deliver.raise * k, -G.deliver.in * k, G.deliver.elbow * k);
      break;
    case 'sweep':
      turnBone(rig.chest, UP, G.sweep.twist * beat(PASTIMES.sweepHz) * k);
      for (const index of [0, 1] as const)
        setArm(rig, index, G.sweep.raise * k, 0, G.sweep.elbow * k);
      break;
    case 'perform':
      setArm(rig, 0, G.perform.raise * k, 0.2 * k, G.perform.elbow * k);
      setArm(rig, 1, G.perform.raise * k, 0, (1 + G.perform.strum * beat(G.perform.hz)) * k);
      turnBone(rig.head, side, G.perform.nod * beat(G.perform.hz / 2) * k);
      break;
    default:
  }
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
  const look = gesture === 'witness' ? gestureShare(t, lasts, G.witness.inS, G.witness.outS) : 0;

  /* What they were doing gives way to it, and comes back as it ends. */
  applyDoing(rig, shown.doing, seconds, 1 - Math.max(wave, cross, jump));

  if (wave > 0) {
    turnBone(rig.arm[1], side, -G.wave.raise * wave);
    turnBone(rig.arm[1], forward, -G.wave.out * wave);
    const beat = Math.sin(t * G.wave.hz * Math.PI * 2);
    turnBone(rig.fore[1], forward, -(G.wave.elbow + G.wave.swing * beat) * wave);
  }
  if (cross > 0) {
    const beat = Math.sin(t * G.object.hz * Math.PI * 2);
    turnBone(rig.spine, side, -G.object.lean * cross);
    for (const index of [0, 1] as const)
      setArm(
        rig,
        index,
        G.object.raise * cross,
        G.object.out * cross,
        (G.object.elbow + G.object.beat * beat) * cross,
      );
  }
  if (jump > 0) {
    turnBone(rig.spine, side, -G.startle.lean * jump);
    for (const index of [0, 1] as const)
      setArm(rig, index, 0, G.startle.out * jump, G.startle.elbow * jump);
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
