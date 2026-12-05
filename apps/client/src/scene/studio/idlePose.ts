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
export function resolvePose(root: Object3D, characterId: string): readonly PosedBone[] {
  const pose = STAGE_POSES[characterId];
  return pose ? build(root, pose) : [];
}

/** Lays the stance over whatever the clip has just done. */
export function applyPose(posed: readonly PosedBone[]): void {
  for (const { bone, offset } of posed) bone.quaternion.multiply(offset);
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
