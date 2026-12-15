/**
 * How Tuesday is drawn: its size, and the clip each behaviour plays.
 *
 * The model is `apps/client/public/assets/pets/tuesday.glb`, made by
 * `tools/meshy/make-cat.ts` on Meshy's quadruped rig with the library's cat
 * clips and the four-legged clips a cat's day needs from its neighbours.
 * A real cat beside the raccoons, who are people-sized: small.
 */

import type { CatBehaviourId, CatSpotId } from './types.js';

/** The clip names in the model, as `make-cat.ts` renames them. */
export type CatClip =
  | 'idle'
  | 'idle-look'
  | 'idle-wash'
  | 'walk'
  | 'run'
  | 'sleep'
  | 'ask'
  | 'sit'
  | 'loaf'
  | 'stretch'
  | 'eat'
  | 'sniff'
  | 'swipe'
  | 'jump-start'
  | 'jump-air'
  | 'jump-land';

export const CAT_LOOK = {
  /** Floor to the tips of the ears, standing, in metres. A house cat. */
  heightM: 0.34,
  /** Walking between spots, metres a second. */
  walkSpeed: 0.55,
  /** Running, when it has somewhere to be (the bowl, the larder). */
  runSpeed: 2.2,
  /** Seconds a clip takes to blend into the next. */
  blendSeconds: 0.35,
  /** How fast she turns her whole body to keep someone in view, degrees a second. */
  turnDegPerSecond: 200,
  /** Seconds she takes to fade in at a new spot (she is never seen arriving). */
  appearSeconds: 0.5,
  /**
   * Where on a spot's object she settles: on top of it, or on the floor in
   * front of it (under the bed, below the bowl, in the sun at the long
   * window, whose glass runs down to the floor).
   */
  perch: {
    'sofa-back': 'top',
    windowsill: 'floor',
    rug: 'top',
    'wardrobe-top': 'top',
    counter: 'top',
    shelf: 'top',
    'under-bed': 'floor',
    bowl: 'floor',
  } satisfies Record<CatSpotId, 'top' | 'floor'>,
  /**
   * What each behaviour looks like once it is there. Every clip named here
   * is in the shipped model (`glb-contract.test.ts` holds it). The model
   * carries the first ten clips; `eat`, `sniff`, `swipe` and the jump come
   * with Meshy's second animation batch, so until then raiding reads as a
   * cat peering into the cupboard (`idle-look`) and knocking
   * things off as a long reach up (`stretch`).
   */
  clip: {
    sleeping: 'sleep',
    loafing: 'loaf',
    asking: 'ask',
    underfoot: 'idle-look',
    knocking: 'stretch',
    shedding: 'idle-wash',
    tray: 'sit',
    raiding: 'idle-look',
    'night-yowl': 'ask',
    hiding: 'loaf',
  } satisfies Record<CatBehaviourId, CatClip>,
} as const;
