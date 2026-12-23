/**
 * Where a loaded raccoon is put so that he stands on his mark: his height
 * brought to the game's, his feet on the floor, himself in the middle.
 *
 * Read off a copy of him in the first moment of his idle, never off him as he
 * is. He used to be measured a few frames in, in whatever he was doing, his
 * tail and his arms in it, so the same raccoon was put up to 15 cm to one side
 * and 24 cm forward or back from one load to the next, and one first seen
 * sitting stood that far off the floor. Every seat, bed, bench and worktop is
 * fitted to the body in that same first moment.
 */

import { AnimationMixer, Group, Vector3, type AnimationClip, type Object3D } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  applyNormalisation,
  measureNormalisation,
  type Normalisation,
} from './normaliseCharacter.ts';
import { findLegs, readSoles, type Sole } from './seatedLegs.ts';
import { findBone } from './studio/idlePose.ts';
import { mendWeights } from './tailWeights.ts';
import { applyYoung, resolveYoungRig } from './youngBody.ts';

export interface Standing {
  readonly normalisation: Normalisation;
  /** His ankle over his sole, metres; null for a body with no legs of ours. */
  readonly ankleOver: number | null;
  /** And how each foot lies on the floor. */
  readonly soles: readonly Sole[];
}

/** One reading for each model, grown and young, however many are wearing it. */
const known = new WeakMap<Object3D, Map<boolean, Standing>>();

export function standingOf(
  model: Object3D,
  clips: readonly AnimationClip[],
  young: boolean,
): Standing {
  const readings = known.get(model) ?? new Map<boolean, Standing>();
  known.set(model, readings);
  const read = readings.get(young) ?? readStanding(model, clips, young);
  readings.set(young, read);
  return read;
}

function readStanding(model: Object3D, clips: readonly AnimationClip[], young: boolean): Standing {
  const scene = cloneSkeleton(model);
  mendWeights(scene);
  const wrapper = new Group();
  wrapper.add(scene);
  const idle = clips.find((clip) => clip.name === 'idle') ?? clips[0];
  if (idle !== undefined) {
    const mixer = new AnimationMixer(scene);
    mixer.clipAction(idle).play();
    mixer.setTime(0);
  }
  applyYoung(resolveYoungRig(scene), young ? 1 : 0);
  const normalisation = measureNormalisation(wrapper);
  applyNormalisation(wrapper, normalisation);
  wrapper.updateMatrixWorld(true);
  const legs = findLegs((name) => findBone(scene, name));
  const foot = legs[0]?.foot;
  return {
    normalisation,
    ankleOver: foot?.getWorldPosition(new Vector3()).y ?? null,
    soles: readSoles(legs, wrapper),
  };
}
