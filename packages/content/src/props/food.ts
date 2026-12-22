/**
 * The food the game has a real model of, by the id `buyable` knows it by.
 *
 * A row is the claim that the picture is of that food: one food, one kind,
 * nothing standing in for anything else. A food with no row is not shown in
 * the shop. The shapes themselves are built in the client's
 * `scene/props/food`, one builder for each `kind` here.
 */

import type { ObjectKind } from '../apartment/types.js';

export interface FoodProp {
  /** The builder's key. */
  readonly kind: ObjectKind;
  /** Metres, a little larger than life so that it fills a paw. */
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  /**
   * Where a paw closes on it: the middle of the palm in the food's own
   * space, and the turn, in radians XYZ, that points the palm's normal (its
   * own +z) at the food.
   */
  readonly grip: {
    readonly position: readonly [number, number, number];
    readonly rotation: readonly [number, number, number];
  };
  /** Triangles drawn near to; the client's test holds the builder to it. */
  readonly triangles: number;
  /** A baked picture under the client's public files, used before a live one. */
  readonly thumbnail?: string;
}

type Grip = FoodProp['grip'];

/** One paw round it from its left, thumb to the front. */
const round = (radius: number, height: number): Grip => ({
  position: [-radius, height, 0],
  rotation: [0, Math.PI / 2, 0],
});
/** A palm flat under it, fingers forward. */
const under = (x = 0): Grip => ({ position: [x, 0, 0], rotation: [-Math.PI / 2, 0, 0] });

export const FOOD_PROPS: Readonly<Record<string, FoodProp>> = {
  'bread-loaf': {
    kind: 'food-bread-loaf',
    width: 0.346,
    depth: 0.154,
    height: 0.151,
    grip: under(0.04),
    triangles: 836,
  },
  'fresh-milk': {
    kind: 'food-fresh-milk',
    width: 0.113,
    depth: 0.113,
    height: 0.232,
    grip: round(0.056, 0.08),
    triangles: 410,
  },
  'eggs-dozen': {
    kind: 'food-eggs-dozen',
    width: 0.278,
    depth: 0.133,
    height: 0.087,
    grip: under(-0.07),
    triangles: 1552,
  },
  'apple-bag': {
    kind: 'food-apple-bag',
    width: 0.216,
    depth: 0.187,
    height: 0.198,
    grip: under(),
    triangles: 1838,
  },
  'noodle-bowl': {
    kind: 'food-noodle-bowl',
    width: 0.156,
    depth: 0.156,
    height: 0.161,
    grip: round(0.06, 0.05),
    triangles: 1296,
  },
  'tinned-beans': {
    kind: 'food-tinned-beans',
    width: 0.115,
    depth: 0.116,
    height: 0.15,
    grip: round(0.058, 0.07),
    triangles: 772,
  },
  'jam-jar': {
    kind: 'food-jam-jar',
    width: 0.108,
    depth: 0.109,
    height: 0.134,
    grip: round(0.054, 0.055),
    triangles: 640,
  },
  'fresh-juice': {
    kind: 'food-fresh-juice',
    width: 0.103,
    depth: 0.104,
    height: 0.253,
    grip: round(0.05, 0.1),
    triangles: 998,
  },
  'long-pull-dry': {
    kind: 'food-noodle-pail',
    width: 0.142,
    depth: 0.132,
    height: 0.188,
    grip: under(),
    triangles: 480,
  },
  'instant-noodles': {
    kind: 'food-instant-noodles',
    width: 0.17,
    depth: 0.053,
    height: 0.142,
    grip: round(0.085, 0.06),
    triangles: 516,
  },
  'good-coffee': {
    kind: 'food-good-coffee',
    width: 0.12,
    depth: 0.069,
    height: 0.183,
    grip: round(0.06, 0.077),
    triangles: 230,
  },
  'biscuit-tin': {
    kind: 'food-biscuit-tin',
    width: 0.18,
    depth: 0.181,
    height: 0.078,
    grip: under(),
    triangles: 498,
  },
  'cheese-slice': {
    kind: 'food-cheese-slice',
    width: 0.16,
    depth: 0.11,
    height: 0.071,
    grip: under(),
    triangles: 260,
  },
  'cold-pizza': {
    kind: 'food-cold-pizza',
    width: 0.158,
    depth: 0.203,
    height: 0.031,
    grip: under(),
    triangles: 1156,
  },
  'ice-cream-tub': {
    kind: 'food-ice-cream-tub',
    width: 0.143,
    depth: 0.144,
    height: 0.112,
    grip: round(0.071, 0.047),
    triangles: 434,
  },
  'butter-block': {
    kind: 'food-butter-block',
    width: 0.152,
    depth: 0.076,
    height: 0.06,
    grip: under(),
    triangles: 114,
  },
  'block-cheese': {
    kind: 'food-block-cheese',
    width: 0.231,
    depth: 0.084,
    height: 0.082,
    grip: under(),
    triangles: 326,
  },
  'dried-pasta': {
    kind: 'food-dried-pasta',
    width: 0.115,
    depth: 0.058,
    height: 0.215,
    grip: round(0.058, 0.09),
    triangles: 640,
  },
  'long-rice': {
    kind: 'food-long-rice',
    width: 0.179,
    depth: 0.133,
    height: 0.215,
    grip: under(),
    triangles: 1136,
  },
  'tinned-tomatoes': {
    kind: 'food-tinned-tomatoes',
    width: 0.107,
    depth: 0.108,
    height: 0.138,
    grip: round(0.054, 0.058),
    triangles: 648,
  },
  'tinned-fish': {
    kind: 'food-tinned-fish',
    width: 0.163,
    depth: 0.105,
    height: 0.041,
    grip: under(),
    triangles: 546,
  },
  'peanut-butter': {
    kind: 'food-peanut-butter',
    width: 0.1,
    depth: 0.101,
    height: 0.142,
    grip: round(0.05, 0.06),
    triangles: 690,
  },
  'honey-jar': {
    kind: 'food-honey-jar',
    width: 0.11,
    depth: 0.098,
    height: 0.125,
    grip: round(0.055, 0.052),
    triangles: 314,
  },
  'hot-sauce': {
    kind: 'food-hot-sauce',
    width: 0.066,
    depth: 0.065,
    height: 0.206,
    grip: round(0.033, 0.087),
    triangles: 690,
  },
  'tea-bags': {
    kind: 'food-tea-bags',
    width: 0.162,
    depth: 0.087,
    height: 0.102,
    grip: under(),
    triangles: 278,
  },
  'chocolate-bar': {
    kind: 'food-chocolate-bar',
    width: 0.189,
    depth: 0.022,
    height: 0.082,
    grip: round(0.095, 0.034),
    triangles: 602,
  },
  'yoghurt-pot': {
    kind: 'food-yoghurt-pot',
    width: 0.107,
    depth: 0.108,
    height: 0.096,
    grip: round(0.054, 0.04),
    triangles: 434,
  },
  'water-bottle': {
    kind: 'food-water-bottle',
    width: 0.082,
    depth: 0.082,
    height: 0.236,
    grip: round(0.041, 0.099),
    triangles: 1306,
  },
  'fizz-can': {
    kind: 'food-fizz-can',
    width: 0.084,
    depth: 0.085,
    height: 0.144,
    grip: round(0.042, 0.06),
    triangles: 512,
  },
};
