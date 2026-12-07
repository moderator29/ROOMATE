/**
 * The small motions that keep a standing raccoon from being a statue.
 *
 * The simulation chooses them — which gesture, for which raccoon, in which
 * minute — and this draws them. The three rigs carry idle, walk, run and the
 * action poses and nothing else, so a scratch is not a clip: it is the
 * handful of bones `GESTURE_POSES` names, bent off whatever the mixer has
 * just done and eased back again. No animation data, no draw call, a few
 * quaternion multiplies a frame.
 */

import { Euler, Quaternion, type Object3D } from 'three';
import { GESTURE_KINDS, GESTURE_POSES, type GestureKind } from '@roomate/content';
import { findBone } from './idlePose.ts';

interface BentBone {
  readonly bone: Object3D;
  readonly offset: Quaternion;
}

/** Every gesture's bones, resolved once against one raccoon's own skeleton. */
export type Gestures = Readonly<Record<GestureKind, readonly BentBone[]>>;

const euler = new Euler();
const bent = new Quaternion();

export function resolveGestures(root: Object3D): Gestures {
  const out: Partial<Record<GestureKind, readonly BentBone[]>> = {};
  for (const kind of GESTURE_KINDS) {
    const bones: BentBone[] = [];
    for (const entry of GESTURE_POSES[kind]) {
      const bone = findBone(root, entry.bone);
      if (!bone) continue;
      euler.set(entry.x ?? 0, entry.y ?? 0, entry.z ?? 0);
      bones.push({ bone, offset: new Quaternion().setFromEuler(euler) });
    }
    out[kind] = bones;
  }
  // Every kind was just filled in above, so the cast is the loop's own
  // guarantee written down rather than a claim about missing data.
  return out as Gestures;
}

/**
 * Lays one gesture over the clip, at `strength` from 0 to 1. Call it after
 * the mixer and after the stance, so it is the last word on those bones.
 */
export function applyGesture(gestures: Gestures, kind: GestureKind, strength: number): void {
  if (strength <= 0.001) return;
  for (const { bone, offset } of gestures[kind]) {
    bent.copy(bone.quaternion).multiply(offset);
    bone.quaternion.slerp(bent, strength);
  }
}

/**
 * How much of a gesture is showing, `t` being how far through it is.
 *
 * In and out on a raised sine, so a scratch arrives and leaves rather than
 * snapping on for two seconds and snapping off. Nothing pops.
 */
export function gestureEnvelope(t: number): number {
  if (t <= 0 || t >= 1) return 0;
  const bell = Math.sin(t * Math.PI);
  return bell * bell;
}
