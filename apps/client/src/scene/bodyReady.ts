/**
 * A model's skin got ready before anybody wears it, a few milliseconds at a
 * time.
 *
 * Every body is mended (`tailWeights.ts`) and its paws given fingers
 * (`handheld/pawJoints.ts`) the first time it is met. Done as he was mounted,
 * another raccoon coming into the room held the whole game still for a third
 * of a second. The answer belongs to the model, not to him, so it is worked
 * out here between frames while he is still on his way, and he mounts to find
 * it done. So are his tail and ears, his own clips and how he stands: with all
 * of it left to his mounting, a roommate who came home late stopped the game
 * for the longest frame of the whole walk (23 December).
 */

import { SkinnedMesh, type AnimationClip, type Object3D } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { FACE_RIGS, standClipFor, type CharacterId } from '@roomate/content';
import { authoredClips } from './clips/authorClips.ts';
import { onTheMark } from './clips/onTheMark.ts';
import { standingOf } from './firstPlaced.ts';
import { measureFur } from './furLife.ts';
import { mendSome, mendWeights } from './tailWeights.ts';
import { jointPaws, readyToJoint } from './handheld/pawJoints.ts';

/** Who is about to wear the model, for what is his and not only its. */
export interface Wearer {
  readonly characterId: CharacterId;
  readonly animations: readonly AnimationClip[];
  readonly young: boolean;
}

const ready = new WeakMap<Object3D, Promise<void>>();

function skinsOf(root: Object3D): SkinnedMesh[] {
  const skins: SkinnedMesh[] = [];
  root.traverse((node) => {
    if (node instanceof SkinnedMesh) skins.push(node as SkinnedMesh);
  });
  return skins;
}

function* jobsFor(model: Object3D, wearer: Wearer | undefined): Generator<undefined, void> {
  for (const skin of skinsOf(model)) {
    while (mendSome(skin)) yield;
    yield* readyToJoint(skin);
  }
  if (wearer === undefined) return;
  yield;
  /* A copy as he will wear it: paws with fingers may be a shape of their own, to be mended and measured too. */
  const worn = cloneSkeleton(model);
  mendWeights(worn);
  jointPaws(worn);
  yield;
  for (const skin of skinsOf(worn)) while (mendSome(skin)) yield;
  measureFur(worn);
  yield;
  const { characterId, animations, young } = wearer;
  const own = onTheMark(animations);
  yield;
  const clips = [...own, ...authoredClips(model, animations, FACE_RIGS[characterId] ?? null)];
  yield;
  standingOf(model, clips, young);
  yield;
  /* Worked out when first read (`authorClips.ts`): the one he stands in is read as he lands. */
  void clips.find(({ name }) => name === standClipFor(characterId))?.tracks.length;
}

/** Resolves when every skin in this model is ready to wear. The same promise for the same model. */
export function bodyReady(model: Object3D, wearer?: Wearer): Promise<void> {
  const known = ready.get(model);
  if (known !== undefined) return known;
  const jobs = jobsFor(model, wearer);
  const made = new Promise<void>((done, failed) => {
    const next = (): void => {
      try {
        if (jobs.next().done === true) done();
        else setTimeout(next, 0);
      } catch (error) {
        failed(error instanceof Error ? error : new Error(String(error)));
      }
    };
    next();
  });
  ready.set(model, made);
  return made;
}
