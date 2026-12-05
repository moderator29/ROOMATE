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

import { Euler, Quaternion, Vector3, type Object3D } from 'three';
import { STAGE_IDLE, STAGE_POSES, type PoseBone } from '@roomate/content';

interface PosedBone {
  readonly bone: Object3D;
  readonly offset: Quaternion;
}

/** A bone, and the rotation it has in the file before any clip runs. */
interface RestBone {
  readonly bone: Object3D;
  readonly rest: Quaternion;
}

/** What a posed raccoon needs each frame: his stance, and his spine. */
export interface Stance {
  readonly bones: readonly PosedBone[];
  /** Hips up to the chest: where the clip's turn away from camera comes from. */
  readonly spine: readonly RestBone[];
}

const SPINE = [
  'mixamorig:Hips',
  'mixamorig:Spine',
  'mixamorig:Spine1',
  'mixamorig:Spine2',
] as const;

const euler = new Euler();

/**
 * Finds a bone by the name the rig was authored with.
 *
 * The generated rigs name their bones `mixamorig:Hips`, and glTF forbids a
 * colon in a node name, so the exporter writes `mixamorigHips` and three
 * loads it under that. Every lookup here used the authored name, matched
 * nothing, and the stance and its stabiliser quietly did nothing at all —
 * which is why the three raccoons stood identically and why the idle clip
 * was free to walk the body round until it had its back to the camera.
 * Both spellings are tried, so the rigs work however they are exported.
 */
function findBone(root: Object3D, name: string): Object3D | undefined {
  return root.getObjectByName(name) ?? root.getObjectByName(name.replace(/:/g, ''));
}

function build(root: Object3D, pose: readonly PoseBone[]): PosedBone[] {
  const out: PosedBone[] = [];
  for (const entry of pose) {
    const bone = findBone(root, entry.bone);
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
  // Resolved before the mixer has ever run, so what each bone holds now is
  // the rotation the file was authored with: the anchor to pull back to.
  const spine: RestBone[] = [];
  for (const name of SPINE) {
    const bone = findBone(root, name);
    if (bone) spine.push({ bone, rest: bone.quaternion.clone() });
  }
  return { bones: pose ? build(root, pose) : [], spine };
}

/**
 * Lays the stance over whatever the clip has just done, and takes most of
 * the clip's turn away from the camera out of the spine on the way past. Call it after the
 * mixer has run: it reads what the mixer wrote and writes over it.
 */
export function applyPose(stance: Stance, strength = 1): void {
  if (strength <= 0.001) return;
  // Pull the hips and the chest back towards the pose the file was authored
  // in, keeping a fraction of whatever the clip did. A slerp rather than an
  // angle: the hips carry a large baked rotation, and taking Euler angles
  // out of it goes singular at exactly the moments the clip swings hardest,
  // which was throwing him round to face the back wall once a cycle.
  const pull = (1 - STAGE_IDLE.bodyTurn) * strength;
  for (const { bone, rest } of stance.spine) bone.quaternion.slerp(rest, pull);
  for (const { bone, offset } of stance.bones) {
    // `strength` fades the whole stance in and out: the flat uses it to let
    // go of a standing raccoon's stance the moment he starts walking, so a
    // walk clip is never fighting a pose authored for standing still.
    posed.copy(bone.quaternion).multiply(offset);
    bone.quaternion.slerp(posed, strength);
  }
}

const posed = new Quaternion();

/**
 * How far the stabiliser turns the raccoon, so the stage can turn him back.
 *
 * Pulling the hips towards the rotation the file was authored in stops the
 * clip swinging him round — and also parks him facing wherever that bind
 * pose happens to point, which for this rig is most of the way towards the
 * back wall. That is why the character test's "Three-quarter" button showed
 * the back of his head: the angle it asked for was correct and the body
 * under it was not.
 *
 * Rather than a hand-measured constant per character, the offset is read off
 * the rig itself: the body's heading is sampled before and after the pull,
 * once, on the frame the model is seated, and the difference is handed back
 * for the stage to add to its own rotation. Measured once and frozen, so the
 * clip's own slow swing — the thing the pull is there to damp — is not let
 * back in.
 *
 * Returns radians, or 0 for a rig with no hips to measure.
 */
export function measureTurnOffset(stance: Stance): number {
  const hips = stance.spine[0]?.bone;
  if (!hips) {
    applyPose(stance);
    return 0;
  }
  const column = flattestAxis(hips);
  if (column === null) {
    applyPose(stance);
    return 0;
  }
  const before = headingOf(hips, column);
  applyPose(stance);
  const after = headingOf(hips, column);
  return Math.atan2(Math.sin(before - after), Math.cos(before - after));
}

const axis = new Vector3();

/**
 * Which of the bone's own three axes lies closest to the floor, or null if
 * none of them does. Any fixed horizontal axis will do — the heading is only
 * ever compared with another reading of the same one — but it has to be the
 * same axis both times, so it is chosen once and passed in.
 */
function flattestAxis(bone: Object3D): number | null {
  bone.updateWorldMatrix(true, false);
  let best: number | null = null;
  let flattest = 0.1;
  for (let column = 0; column < 3; column += 1) {
    axis.setFromMatrixColumn(bone.matrixWorld, column).normalize();
    const horizontal = Math.hypot(axis.x, axis.z);
    if (horizontal > flattest) {
      flattest = horizontal;
      best = column;
    }
  }
  return best;
}

/** Which way one axis of a bone points, as an angle about the vertical. */
function headingOf(bone: Object3D, column: number): number {
  bone.updateWorldMatrix(true, false);
  axis.setFromMatrixColumn(bone.matrixWorld, column);
  return Math.atan2(axis.x, axis.z);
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
