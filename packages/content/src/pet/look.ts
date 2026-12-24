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

/** How she sits at a spot. */
export interface CatPerch {
  readonly on: 'top' | 'floor';
  readonly at: readonly [across: number, forward: number];
  readonly up: number;
  /** How far round she lies from the way the object faces, in degrees: a console faces the wall. */
  readonly turn?: number;
}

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
   * Where on a spot's object she settles: on top of it, or on the floor by it
   * (under the bed, below the bowl, in the sun at the long window, whose
   * glass runs down to the floor). `at` is from the object's middle, across
   * and forward in its own axes, and `up` is from its top to what is really
   * drawn under her, in metres: a shelf's height is the shelf with its
   * books on. A sofa cut for these raccoons has no back wide enough for
   * her, so she lies on the console right behind it, looking over it. `catPlace.test.ts` holds
   * each to the furniture as it is drawn.
   */
  perch: {
    'sofa-back': { on: 'top', at: [-0.25, 0], up: -0.197, turn: 180 },
    windowsill: { on: 'floor', at: [0, 0.28], up: 0 },
    rug: { on: 'top', at: [0, 0], up: 0 },
    'wardrobe-top': { on: 'top', at: [0.2, -0.1], up: 0 },
    counter: { on: 'top', at: [0, 0], up: 0 },
    shelf: { on: 'top', at: [-0.15, 0], up: -0.265 },
    'under-bed': { on: 'floor', at: [0, 1.18], up: 0 },
    bowl: { on: 'floor', at: [-0.78, 0], up: 0 },
  } satisfies Record<CatSpotId, CatPerch>,
  /**
   * What each behaviour looks like once it is there. Every clip named here
   * is in the shipped model (`glb-contract.test.ts` holds it).
   */
  clip: {
    sleeping: 'sleep',
    loafing: 'loaf',
    asking: 'ask',
    underfoot: 'idle-look',
    knocking: 'swipe',
    shedding: 'idle-wash',
    tray: 'sit',
    raiding: 'eat',
    'night-yowl': 'ask',
    hiding: 'loaf',
  } satisfies Record<CatBehaviourId, CatClip>,
} as const;
