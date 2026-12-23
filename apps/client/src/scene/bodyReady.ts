/**
 * A model's skin got ready before anybody wears it, a few milliseconds at a
 * time.
 *
 * Every body is mended (`tailWeights.ts`) and its paws given fingers
 * (`handheld/pawJoints.ts`) the first time it is met. Done as he was mounted,
 * another raccoon coming into the room held the whole game still for a third
 * of a second. The answer belongs to the model, not to him, so it is worked
 * out here between frames while he is still on his way, and he mounts to find
 * it done.
 */

import { SkinnedMesh, type AnimationClip, type Object3D } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { FACE_RIGS, standClipFor, type CharacterId } from '@roomate/content';
import { authoredClips } from './clips/authorClips.ts';
import { onTheMark } from './clips/onTheMark.ts';
import { standingOf } from './firstPlaced.ts';
import { markFur } from './furLife.ts';
import { bindPlace, mendSome } from './tailWeights.ts';
import { jointPaws, readyToJoint } from './handheld/pawJoints.ts';

/**
 * Whose skin it is: one of the cast's, a far level's, or a passer-by's, who
 * carries what he holds in a paw without fingers.
 */
type SkinOf = 'cast' | 'far' | 'passerby';

/** One of the cast may pass by in the street too: each is got ready once. */
const ready = new WeakMap<Object3D, Map<SkinOf, Promise<void>>>();

function skinsOf(model: Object3D): SkinnedMesh[] {
  const skins: SkinnedMesh[] = [];
  model.traverse((node) => {
    if (node instanceof SkinnedMesh) skins.push(node as SkinnedMesh);
  });
  return skins;
}

function* jobsFor(model: Object3D, of: SkinOf): Generator<undefined, void> {
  for (const skin of skinsOf(model)) {
    while (mendSome(skin)) yield;
    if (of !== 'passerby') yield* readyToJoint(skin);
  }
  /*
   * With fingers his skin is a shape of its own, and `installFur` mends and
   * measures that one as he mounts: half of a mounting's time. So a body
   * nobody will see is given them here, and has it done. A far level is only
   * measured (`followFur`).
   */
  const body = cloneSkeleton(model);
  if (of !== 'passerby') jointPaws(body);
  for (const skin of skinsOf(body)) {
    while (of === 'cast' && mendSome(skin)) yield;
    const hips = bindPlace(skin, /Hips$/);
    if (hips !== null) markFur(skin.geometry, hips, bindPlace(skin, /Head$/));
    yield;
  }
}

/** Runs the jobs one to a task, so a frame or a tap gets in between. */
function inTurn(jobs: Generator<undefined, void>): Promise<void> {
  return new Promise<void>((done, failed) => {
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
}

/** Resolves when every skin in this model is ready to wear. The same promise for the same model and use. */
export function bodyReady(model: Object3D, of: SkinOf = 'cast'): Promise<void> {
  const skins = ready.get(model) ?? new Map<SkinOf, Promise<void>>();
  ready.set(model, skins);
  const known = skins.get(of);
  if (known !== undefined) return known;
  const made = inTurn(jobsFor(model, of));
  skins.set(of, made);
  return made;
}

/** Who is about to wear a model, for what is his and not only its. */
export interface Wearer {
  readonly characterId: CharacterId;
  readonly animations: readonly AnimationClip[];
  readonly young: boolean;
}

/** His own clips, how he stands, and the clip he stands in: each worked out once and kept. */
function* wearing(model: Object3D, wearer: Wearer): Generator<undefined, void> {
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

const worn = new WeakMap<Object3D, Map<boolean, Promise<void>>>();

/**
 * Resolves when he can be mounted with nothing heavy left to do. With all of
 * it left to his mounting, a roommate who came home late stopped the game for
 * the longest frame of the whole walk (23 December).
 */
export function wearerReady(model: Object3D, wearer: Wearer): Promise<void> {
  const readings = worn.get(model) ?? new Map<boolean, Promise<void>>();
  worn.set(model, readings);
  const known = readings.get(wearer.young);
  if (known !== undefined) return known;
  const made = bodyReady(model).then(() => inTurn(wearing(model, wearer)));
  readings.set(wearer.young, made);
  return made;
}
