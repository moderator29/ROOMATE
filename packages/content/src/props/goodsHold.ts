/**
 * How a shop good is taken in a paw, as plain numbers.
 *
 * The paw system (`docs/team/held-grip.md` on the everyday lane) asks a thing
 * for its size, its grip and the solid its fingers stop at, and has a builder
 * for each hold. These are those builders' inputs, measured from the drawn
 * models by `pnpm goods:measure` (`goodsHeld.ts`), so that joining the two is
 * one line for each hold and nothing is typed by hand. Metres, in the thing's
 * own frame: standing on its base, front to +z.
 */

import type { GoodsHold } from './goodsRow.js';

export type HeldPoint = readonly [x: number, y: number, z: number];

/**
 * What the fingers close on: turned about the thing's own upright (each step
 * its height and its radius there), or a block standing on `at`.
 */
export type GoodsSolid =
  | { readonly kind: 'round'; readonly profile: readonly (readonly [number, number])[] }
  | { readonly kind: 'block'; readonly size: HeldPoint; readonly at: HeldPoint };

/** One builder's inputs. `at` is the point the paw takes, on the thing. */
export type GoodsTake =
  | {
      readonly by: 'wrapped';
      readonly at: HeldPoint;
      readonly radius: number;
      readonly height: number;
    }
  /** A stick across the knuckles: its length is up the thing. */
  | { readonly by: 'fisted'; readonly at: HeldPoint; readonly height: number }
  /** A handle under the palm. The builder wants it along z: turn the thing by a quarter when it runs along x. */
  | {
      readonly by: 'byHandle';
      readonly at: HeldPoint;
      readonly along: 'x' | 'z';
      readonly back: number;
      readonly top: number;
    }
  /** Between thumb and fingers. `thin` is the way through it: a card stood on its edge is laid down first. */
  | {
      readonly by: 'pinched';
      readonly at: HeldPoint;
      readonly back: number;
      readonly thick: number;
      readonly thin: 'x' | 'y' | 'z';
    }
  | { readonly by: 'onPalm'; readonly at: HeldPoint; readonly back: number }
  /** No builder yet: both paws, one each side of the solid. */
  | { readonly by: 'two-paw'; readonly at: HeldPoint };

export interface GoodsHeld {
  readonly take: GoodsTake;
  readonly solid: GoodsSolid;
}

/** Up the height a paw closes round a thing it takes by the body, by hold. */
export const TAKE_HEIGHT: Readonly<Record<GoodsHold, number>> = {
  cylinder: 0.5,
  handle: 0.6,
  pinch: 0.5,
  tray: 0,
  'two-paw': 0.4,
};

/** Metres up a body that is taken lower than half way: the pot, not what stands in it. */
export const BODY_AT: Readonly<Record<string, number>> = {
  'toothbrush-set': 0.045,
  'wooden-spoons': 0.05,
  'spatula-set': 0.05,
  'reed-diffuser': 0.035,
};

/**
 * Where the handle is, for everything taken by one: a point on it, metres.
 * The measure finds the drawn piece nearest to it and takes the handle's real
 * size from that; a test fails when the point is not on the drawn handle.
 */
export const HANDLE_AT: Readonly<Record<string, HeldPoint>> = {
  'kettle-fast': [0.09, 0.128, 0],
  'sauce-pan': [0.13, 0.083, 0],
  'frying-pan': [0.15, 0.056, 0],
  'surface-spray': [0.011, 0.186, 0],
  'watering-can': [0.149, 0.113, 0],
  'desk-radio-fm': [-0.016, 0.178, -0.006],
  'hair-brush': [0, 0.013, 0.06],
  'hand-mirror': [0, 0.053, 0.019],
  'non-stick-pan': [0, 0.32, -0.03],
  'can-opener': [-0.022, 0.01, 0.04],
  'peeler-tool': [0.005, 0.012, 0.04],
  'grater-box': [0, 0.228, 0],
  'sieve-mesh': [0, 0.26, -0.046],
  'measuring-jug': [0.095, 0.087, 0],
  'water-filter-jug': [0.112, 0.133, 0],
  'wool-blanket': [0, 0.185, -0.001],
  'mop-and-bucket': [0.099, 0.55, -0.067],
  'broom-stiff': [0, 0.55, 0],
  'dustpan-brush': [-0.045, 0.062, 0.11],
  'floor-cleaner': [0.062, 0.158, 0],
  'glass-cleaner': [-0.014, 0.181, 0],
  'bedside-lamp': [0.012, 0.19, 0],
  'scissors-pair': [0.029, 0.012, 0.067],
  'rubber-stamp': [-0.043, 0.08, -0.011],
  'hand-torch-led': [-0.03, 0.035, 0],
  'tripod-stand': [0.043, 0.36, 0],
  'ring-light': [0, 0.15, -0.004],
  'iron-steam': [-0.01, 0.125, -0.019],
  'vacuum-small': [-0.082, 0.504, -0.064],
  'tool-box-basic': [0, 0.2, -0.004],
  'claw-hammer': [0, 0.08, 0.014],
  'adjustable-spanner': [0, 0.083, 0.011],
  'pliers-pair': [-0.014, 0.09, 0.009],
  'hand-saw': [-0.16, 0.1, 0],
  'power-drill': [-0.053, 0.1, 0],
  'paint-tin': [0, 0.152, 0.09],
  'paint-roller': [0.053, 0.065, 0.1],
  'work-light': [0, 0.26, 0.01],
  'bike-pump': [0, 0.416, -0.006],
  'first-aid-kit': [0, 0.208, -0.002],
  'cabin-case': [0, 0.384, 0.009],
  'large-suitcase': [0, 0.523, 0.009],
  'duffel-bag': [0, 0.236, -0.036],
  'folding-bag': [0, 0.33, 0],
  'beach-towel': [0, 0.16, -0.016],
  'acoustic-guitar': [0, 0.42, -0.02],
  'yoga-mat': [0, 0.17, 0],
  'dumbbell-pair': [0, 0.036, -0.053],
  'tennis-racket': [-0.006, 0.1, 0.01],
  'bike-lock': [0, 0.2, -0.001],
  'fishing-rod': [0, 0.11, 0.019],
  'picnic-blanket': [0, 0.165, -0.002],
  'novelty-mug': [0.07, 0.053, 0],
  'wind-chime': [0, 0.34, 0],
};

/** Kept upright whatever the wrist does: soil, water, wax and things stacked loose. */
export const KEPT_LEVEL: ReadonlySet<string> = new Set([
  'bowl-set',
  'mug-set',
  'plate-set',
  'glass-set',
  'cook-pot-big',
  'reed-diffuser',
  'candle-set',
  'fruit-bowl',
  'herb-pots',
  'desk-cactus',
  'small-succulent',
  'tall-palm',
  'hanging-plant',
  'flowering-plant',
  'bonsai-tree',
  'window-box',
  'fake-plant',
  'coin-tray',
  'clothes-pegs',
  'novelty-mug',
  'water-filter-jug',
]);
