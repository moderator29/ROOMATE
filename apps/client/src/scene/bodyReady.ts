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

import { SkinnedMesh, type Object3D } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { markFur } from './furLife.ts';
import { bindPlace, mendSome } from './tailWeights.ts';
import { jointPaws, readyToJoint } from './handheld/pawJoints.ts';

/**
 * Who the skin is for: one of the cast, a far level of somebody, or a passer-by,
 * who carries what he holds in a paw without fingers.
 */
type Wearer = 'cast' | 'far' | 'passerby';

/** One of the cast may pass by in the street too: each wearing is got ready once. */
const ready = new WeakMap<Object3D, Map<Wearer, Promise<void>>>();

function skinsOf(model: Object3D): SkinnedMesh[] {
  const skins: SkinnedMesh[] = [];
  model.traverse((node) => {
    if (node instanceof SkinnedMesh) skins.push(node as SkinnedMesh);
  });
  return skins;
}

function* jobsFor(model: Object3D, wearer: Wearer): Generator<undefined, void> {
  for (const skin of skinsOf(model)) {
    while (mendSome(skin)) yield;
    if (wearer !== 'passerby') yield* readyToJoint(skin);
  }
  /*
   * With fingers his skin is a shape of its own, and `installFur` mends and
   * measures that one as he mounts: half of a mounting's time. So a body
   * nobody will see is given them here, and has it done. A far level is only
   * measured (`followFur`).
   */
  const worn = cloneSkeleton(model);
  if (wearer !== 'passerby') jointPaws(worn);
  for (const skin of skinsOf(worn)) {
    while (wearer === 'cast' && mendSome(skin)) yield;
    const hips = bindPlace(skin, /Hips$/);
    if (hips !== null) markFur(skin.geometry, hips, bindPlace(skin, /Head$/));
    yield;
  }
}

/** Resolves when every skin in this model is ready to wear. The same promise for the same model and wearer. */
export function bodyReady(model: Object3D, wearer: Wearer = 'cast'): Promise<void> {
  const wearings = ready.get(model) ?? new Map<Wearer, Promise<void>>();
  ready.set(model, wearings);
  const known = wearings.get(wearer);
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
  wearings.set(wearer, made);
  return made;
}
