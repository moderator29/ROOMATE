/**
 * A child's proportions on an adult's rig.
 *
 * The founder, 14 December: *"some look like young version"*. A young
 * person is drawn from the same model and clips as everybody else, shorter
 * overall (the build's height), and with the proportions of a child: the
 * body from the waist up is scaled down and the head back up on top of it,
 * so the head is bigger for the body. The hips and legs are left alone,
 * because the clip puts the hips at a height and shorter legs under them
 * would lift the feet off the floor.
 *
 * The clips carry scale tracks, and three's mixer skips a bone whose value
 * has not changed, so the scale is *set* every frame after the mixer rather
 * than multiplied — setting is the same on a frame the mixer wrote and on
 * one it skipped. Tuning is `CHARACTER_SIZE.youngBones`.
 */

import { CHARACTER_SIZE } from '@roomate/content';
import type { Object3D } from 'three';
import { findBone } from './studio/idlePose.ts';

export interface YoungRig {
  readonly torso: Object3D | undefined;
  readonly head: Object3D | undefined;
}

export function resolveYoungRig(skeleton: Object3D): YoungRig {
  return {
    torso: findBone(skeleton, 'mixamorig:Spine'),
    head: findBone(skeleton, 'mixamorig:Head'),
  };
}

/**
 * Lays a child's proportions over the pose, by `strength` from 0 (adult) to 1.
 *
 * Set at 0 too, never skipped: a near-crowd slot is handed from a child to a
 * grown-up and back, and the mixer would leave a child's head on the adult.
 */
export function applyYoung(rig: YoungRig, strength: number): void {
  const { torso, head } = CHARACTER_SIZE.youngBones;
  rig.torso?.scale.setScalar(1 + (torso - 1) * strength);
  rig.head?.scale.setScalar(1 + (head - 1) * strength);
}
