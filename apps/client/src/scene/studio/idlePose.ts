/**
 * The stance that makes a raccoon a character.
 *
 * Three raccoons from one rig, playing one idle clip, stood identically on
 * the picker. These bend a few bones off the clip every frame — after the
 * mixer has posed the skeleton, so the clip still swings and breathes
 * underneath and only the silhouette changes.
 *
 * The bones are looked up once per model and the offsets are fixed, so a
 * posed raccoon costs a handful of quaternion multiplies a frame and not one
 * byte of animation data.
 */

import { Euler, Quaternion, type Object3D } from 'three';
import { STAGE_IDLE, STAGE_POSES, type PoseBone } from '@roomate/content';

interface PosedBone {
  readonly bone: Object3D;
  readonly offset: Quaternion;
}

/** What a posed raccoon needs each frame: his stance, and his spine. */
export interface Stance {
  readonly bones: readonly PosedBone[];
  /** Hips up to the chest: where the clip's turn away from camera comes from. */
  readonly spine: readonly Object3D[];
}

const SPINE = [
  'mixamorig:Hips',
  'mixamorig:Spine',
  'mixamorig:Spine1',
  'mixamorig:Spine2',
] as const;

const euler = new Euler();

function build(root: Object3D, pose: readonly PoseBone[]): PosedBone[] {
  const out: PosedBone[] = [];
  for (const entry of pose) {
    const bone = root.getObjectByName(entry.bone);
    if (!bone) continue;
    euler.set(entry.x ?? 0, entry.y ?? 0, entry.z ?? 0);
    out.push({ bone, offset: new Quaternion().setFromEuler(euler) });
  }
  return out;
}

/**
 * The bones one raccoon bends, resolved against its own skeleton. Returns an
 * empty list for a character with no pose of its own, which costs nothing to
 * apply.
 */
export function resolvePose(root: Object3D, characterId: string): Stance {
  const pose = STAGE_POSES[characterId];
  const spine: Object3D[] = [];
  for (const name of SPINE) {
    const bone = root.getObjectByName(name);
    if (bone) spine.push(bone);
  }
  return { bones: pose ? build(root, pose) : [], spine };
}

/**
 * Lays the stance over whatever the clip has just done, and takes most of
 * the clip's turn away from the camera out of the spine on the way past. Call it after the
 * mixer has run: it reads what the mixer wrote and writes over it.
 */
export function applyPose(stance: Stance): void {
  for (const bone of stance.spine) {
    // YXZ puts the turn about the vertical axis first, so it can be scaled
    // on its own and the lean and the roll come through untouched.
    euler.setFromQuaternion(bone.quaternion, 'YXZ');
    euler.y *= STAGE_IDLE.bodyTurn;
    bone.quaternion.setFromEuler(euler);
  }
  for (const { bone, offset } of stance.bones) bone.quaternion.multiply(offset);
}

/** How far the chest has risen, in metres, at this point in the breath. */
export function breathAt(seconds: number): number {
  return Math.sin((seconds / STAGE_IDLE.breathSeconds) * Math.PI * 2) * STAGE_IDLE.breathHeight;
}

/** The weight shift: a roll in radians and a drift in metres, out of step with it. */
export function weightShiftAt(seconds: number): { readonly roll: number; readonly x: number } {
  const phase = Math.sin((seconds / STAGE_IDLE.shiftSeconds) * Math.PI * 2);
  return { roll: phase * STAGE_IDLE.shiftRoll, x: phase * STAGE_IDLE.shiftX };
}

/** Eases the settle on entry: 0 as the raccoon appears, 1 once he has landed. */
export function settleAt(elapsedMs: number, durationMs: number): number {
  const linear = Math.min(1, Math.max(0, elapsedMs / durationMs));
  return 1 - Math.pow(1 - linear, 3);
}
