/**
 * The food the game has a real model of, by the id `buyable` knows it by.
 *
 * A row is the claim that the picture is of that food: one food, one kind,
 * nothing standing in for anything else. A food with no row is not shown in
 * the shop. The shapes themselves are built in the client's
 * `scene/props/food`, one builder for each `kind` here.
 */

import type { ObjectKind } from '../apartment/types.js';

type Point = readonly [number, number, number];

/**
 * How a food is held. Points are metres in the food's own space: it stands
 * on zero with its label towards +z. The holder is behind it, so their right
 * paw is on the food's -x side.
 */
export interface FoodGrip {
  /** The middle of the palm: the right paw where two are used. */
  readonly position: Point;
  /** Radians XYZ: turns the palm's normal (its own +z) towards the food. */
  readonly rotation: Point;
  /** How many paws it takes. */
  readonly hands?: 1 | 2;
  /**
   * `wrap`: fingers round its side. `pinch`: a thin edge between thumb and
   * fingers. `tray`: lying on a flat palm. `handle`: hung from closed fingers.
   */
  readonly type?: 'wrap' | 'pinch' | 'tray' | 'handle';
  /** Metres between thumb and fingers; for a tray, its depth across the palm. */
  readonly opening?: number;
  /** The left palm, where two are used. */
  readonly second?: { readonly position: Point; readonly rotation: Point };
  /**
   * What meets the lips, for food eaten or drunk straight from the paw. Left
   * out for what goes through a pan, a plate or a knife first.
   */
  readonly mouth?: Point;
}

export interface FoodProp {
  /** The builder's key. */
  readonly kind: ObjectKind;
  /** Metres, a little larger than life so that it fills a paw. */
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly grip: FoodGrip;
  /** Triangles drawn near to; the client's test holds the builder to it. */
  readonly triangles: number;
  /** A baked picture under the client's public files, used before a live one. */
  readonly thumbnail?: string;
}

const LEFTWARD: Point = [0, Math.PI / 2, 0];
const RIGHTWARD: Point = [0, -Math.PI / 2, 0];
const UPWARD: Point = [-Math.PI / 2, 0, 0];
const DOWNWARD: Point = [Math.PI / 2, 0, 0];

/** One paw round its side. */
const wrap = (side: number, height: number, opening: number, mouth?: Point): FoodGrip => ({
  position: [-side, height, 0],
  rotation: LEFTWARD,
  hands: 1,
  type: 'wrap',
  opening,
  ...(mouth === undefined ? {} : { mouth }),
});

/** A paw on either side. */
const both = (side: number, height: number, opening: number, mouth?: Point): FoodGrip => ({
  ...wrap(side, height, opening, mouth),
  hands: 2,
  second: { position: [side, height, 0], rotation: RIGHTWARD },
});

/** Flat on a palm, or on two when the second has a place. */
const tray = (opening: number, x = 0, second?: number): FoodGrip => ({
  position: [x, 0, 0],
  rotation: UPWARD,
  hands: second === undefined ? 1 : 2,
  type: 'tray',
  opening,
  ...(second === undefined ? {} : { second: { position: [second, 0, 0], rotation: UPWARD } }),
});

/** A thin edge between thumb and fingers. */
const pinch = (position: Point, rotation: Point, opening: number, mouth?: Point): FoodGrip => ({
  position,
  rotation,
  hands: 1,
  type: 'pinch',
  opening,
  ...(mouth === undefined ? {} : { mouth }),
});

export const FOOD_PROPS: Readonly<Record<string, FoodProp>> = {
  'bread-loaf': {
    kind: 'food-bread-loaf',
    width: 0.346,
    depth: 0.154,
    height: 0.151,
    grip: tray(0.154, -0.1, 0.06),
    triangles: 836,
    thumbnail: '/media/food/bread-loaf.webp',
  },
  'fresh-milk': {
    kind: 'food-fresh-milk',
    width: 0.113,
    depth: 0.113,
    height: 0.232,
    grip: wrap(0.056, 0.08, 0.112, [0, 0.204, 0.043]),
    triangles: 410,
    thumbnail: '/media/food/fresh-milk.webp',
  },
  'eggs-dozen': {
    kind: 'food-eggs-dozen',
    width: 0.278,
    depth: 0.133,
    height: 0.087,
    grip: tray(0.133, -0.08, 0.08),
    triangles: 1552,
    thumbnail: '/media/food/eggs-dozen.webp',
  },
  'apple-bag': {
    kind: 'food-apple-bag',
    width: 0.216,
    depth: 0.187,
    height: 0.198,
    grip: tray(0.15, -0.05, 0.05),
    triangles: 1838,
    thumbnail: '/media/food/apple-bag.webp',
  },
  'noodle-bowl': {
    kind: 'food-noodle-bowl',
    width: 0.156,
    depth: 0.156,
    height: 0.161,
    grip: both(0.061, 0.05, 0.122, [0, 0.092, 0.078]),
    triangles: 1296,
    thumbnail: '/media/food/noodle-bowl.webp',
  },
  'tinned-beans': {
    kind: 'food-tinned-beans',
    width: 0.115,
    depth: 0.116,
    height: 0.15,
    grip: wrap(0.058, 0.07, 0.115),
    triangles: 772,
    thumbnail: '/media/food/tinned-beans.webp',
  },
  'jam-jar': {
    kind: 'food-jam-jar',
    width: 0.108,
    depth: 0.109,
    height: 0.134,
    grip: wrap(0.054, 0.055, 0.108),
    triangles: 640,
    thumbnail: '/media/food/jam-jar.webp',
  },
  'fresh-juice': {
    kind: 'food-fresh-juice',
    width: 0.103,
    depth: 0.104,
    height: 0.253,
    grip: wrap(0.049, 0.1, 0.098, [0, 0.253, 0]),
    triangles: 998,
    thumbnail: '/media/food/fresh-juice.webp',
  },
  'long-pull-dry': {
    kind: 'food-noodle-pail',
    width: 0.142,
    depth: 0.132,
    height: 0.188,
    grip: {
      position: [0, 0.186, 0.013],
      rotation: DOWNWARD,
      hands: 1,
      type: 'handle',
      opening: 0.004,
      mouth: [0, 0.108, 0.066],
    },
    triangles: 480,
    thumbnail: '/media/food/long-pull-dry.webp',
  },
  'instant-noodles': {
    kind: 'food-instant-noodles',
    width: 0.17,
    depth: 0.053,
    height: 0.142,
    grip: pinch([-0.085, 0.071, 0], LEFTWARD, 0.03),
    triangles: 516,
    thumbnail: '/media/food/instant-noodles.webp',
  },
  'good-coffee': {
    kind: 'food-good-coffee',
    width: 0.12,
    depth: 0.069,
    height: 0.183,
    grip: wrap(0.055, 0.077, 0.069),
    triangles: 230,
    thumbnail: '/media/food/good-coffee.webp',
  },
  'biscuit-tin': {
    kind: 'food-biscuit-tin',
    width: 0.18,
    depth: 0.181,
    height: 0.078,
    grip: tray(0.176, -0.05, 0.05),
    triangles: 498,
    thumbnail: '/media/food/biscuit-tin.webp',
  },
  'cheese-slice': {
    kind: 'food-cheese-slice',
    width: 0.16,
    depth: 0.11,
    height: 0.071,
    grip: pinch([0.08, 0.035, 0], RIGHTWARD, 0.071, [-0.08, 0.035, 0]),
    triangles: 296,
    thumbnail: '/media/food/cheese-slice.webp',
  },
  'cold-pizza': {
    kind: 'food-cold-pizza',
    width: 0.158,
    depth: 0.203,
    height: 0.031,
    grip: pinch([0, 0.012, -0.095], [0, 0, 0], 0.031, [0, 0.024, 0.095]),
    triangles: 1156,
    thumbnail: '/media/food/cold-pizza.webp',
  },
  'ice-cream-tub': {
    kind: 'food-ice-cream-tub',
    width: 0.143,
    depth: 0.144,
    height: 0.112,
    grip: both(0.062, 0.047, 0.123, [0, 0.112, 0.068]),
    triangles: 434,
    thumbnail: '/media/food/ice-cream-tub.webp',
  },
  'butter-block': {
    kind: 'food-butter-block',
    width: 0.152,
    depth: 0.076,
    height: 0.06,
    grip: tray(0.076),
    triangles: 114,
    thumbnail: '/media/food/butter-block.webp',
  },
  'block-cheese': {
    kind: 'food-block-cheese',
    width: 0.231,
    depth: 0.084,
    height: 0.082,
    grip: tray(0.084, -0.07, 0.04),
    triangles: 326,
    thumbnail: '/media/food/block-cheese.webp',
  },
  'dried-pasta': {
    kind: 'food-dried-pasta',
    width: 0.115,
    depth: 0.058,
    height: 0.215,
    grip: wrap(0.058, 0.09, 0.052),
    triangles: 640,
    thumbnail: '/media/food/dried-pasta.webp',
  },
  'long-rice': {
    kind: 'food-long-rice',
    width: 0.179,
    depth: 0.133,
    height: 0.215,
    grip: tray(0.125, -0.045, 0.045),
    triangles: 1136,
    thumbnail: '/media/food/long-rice.webp',
  },
  'tinned-tomatoes': {
    kind: 'food-tinned-tomatoes',
    width: 0.107,
    depth: 0.108,
    height: 0.138,
    grip: wrap(0.054, 0.058, 0.107),
    triangles: 648,
    thumbnail: '/media/food/tinned-tomatoes.webp',
  },
  'tinned-fish': {
    kind: 'food-tinned-fish',
    width: 0.163,
    depth: 0.105,
    height: 0.041,
    grip: tray(0.105),
    triangles: 546,
    thumbnail: '/media/food/tinned-fish.webp',
  },
  'peanut-butter': {
    kind: 'food-peanut-butter',
    width: 0.1,
    depth: 0.101,
    height: 0.142,
    grip: wrap(0.05, 0.06, 0.1),
    triangles: 690,
    thumbnail: '/media/food/peanut-butter.webp',
  },
  'honey-jar': {
    kind: 'food-honey-jar',
    width: 0.11,
    depth: 0.098,
    height: 0.125,
    grip: wrap(0.055, 0.052, 0.098),
    triangles: 314,
    thumbnail: '/media/food/honey-jar.webp',
  },
  'hot-sauce': {
    kind: 'food-hot-sauce',
    width: 0.066,
    depth: 0.065,
    height: 0.206,
    grip: wrap(0.033, 0.065, 0.065),
    triangles: 690,
    thumbnail: '/media/food/hot-sauce.webp',
  },
  'breakfast-cereal': {
    kind: 'food-breakfast-cereal',
    width: 0.243,
    depth: 0.112,
    height: 0.304,
    grip: wrap(0.095, 0.12, 0.062),
    triangles: 316,
    thumbnail: '/media/food/breakfast-cereal.webp',
  },
  'tea-bags': {
    kind: 'food-tea-bags',
    width: 0.162,
    depth: 0.087,
    height: 0.102,
    grip: tray(0.087),
    triangles: 278,
    thumbnail: '/media/food/tea-bags.webp',
  },
  'chocolate-bar': {
    kind: 'food-chocolate-bar',
    width: 0.189,
    depth: 0.022,
    height: 0.082,
    grip: pinch([-0.095, 0.041, 0], LEFTWARD, 0.017, [0.094, 0.041, 0]),
    triangles: 602,
    thumbnail: '/media/food/chocolate-bar.webp',
  },
  'yoghurt-pot': {
    kind: 'food-yoghurt-pot',
    width: 0.107,
    depth: 0.108,
    height: 0.096,
    grip: wrap(0.043, 0.04, 0.086, [0, 0.096, 0.05]),
    triangles: 434,
    thumbnail: '/media/food/yoghurt-pot.webp',
  },
  'water-bottle': {
    kind: 'food-water-bottle',
    width: 0.082,
    depth: 0.082,
    height: 0.236,
    grip: wrap(0.041, 0.099, 0.081, [0, 0.236, 0]),
    triangles: 1306,
    thumbnail: '/media/food/water-bottle.webp',
  },
  'fizz-can': {
    kind: 'food-fizz-can',
    width: 0.084,
    depth: 0.085,
    height: 0.144,
    grip: wrap(0.042, 0.06, 0.084, [0, 0.142, 0.036]),
    triangles: 512,
    thumbnail: '/media/food/fizz-can.webp',
  },
};

/** A vegetable or a fruit with a model, by the same rules as `FoodProp`. */
export interface ProduceProp extends Omit<FoodProp, 'kind'> {
  readonly kind: `food-${
    | 'carrot-bunch'
    | 'white-onion'
    | 'mushroom-box'
    | 'potato-sack'
    | 'sweet-potato'
    | 'spring-onion'
    | 'bell-pepper'
    | 'sweet-banana'}`;
}

/**
 * Vegetables and fruit that have a model the cooking game draws. Kept apart
 * from `FOOD_PROPS` on purpose: a row there is a promise to the shop, and
 * the goods lane makes that one when it has looked at them. The grips are
 * measured from the models and have not been tried in a paw.
 */
export const PRODUCE_PROPS: Readonly<Record<string, ProduceProp>> = {
  'carrot-bunch': {
    kind: 'food-carrot-bunch',
    width: 0.33,
    depth: 0.14,
    height: 0.084,
    grip: wrap(0.03, 0.036, 0.06),
    triangles: 2140,
  },
  'white-onion': {
    kind: 'food-white-onion',
    width: 0.188,
    depth: 0.198,
    height: 0.101,
    grip: tray(0.18, -0.04, 0.05),
    triangles: 1404,
  },
  'mushroom-box': {
    kind: 'food-mushroom-box',
    width: 0.216,
    depth: 0.159,
    height: 0.108,
    grip: tray(0.157, -0.06, 0.06),
    triangles: 2284,
  },
  'potato-sack': {
    kind: 'food-potato-sack',
    width: 0.284,
    depth: 0.197,
    height: 0.235,
    grip: both(0.105, 0.09, 0.2),
    triangles: 2088,
  },
  'sweet-potato': {
    kind: 'food-sweet-potato',
    width: 0.237,
    depth: 0.14,
    height: 0.12,
    grip: tray(0.14, -0.06, 0.06),
    triangles: 1620,
  },
  'spring-onion': {
    kind: 'food-spring-onion',
    width: 0.35,
    depth: 0.138,
    height: 0.064,
    grip: wrap(0.035, 0.03, 0.055),
    triangles: 1740,
  },
  'bell-pepper': {
    kind: 'food-bell-pepper',
    width: 0.19,
    depth: 0.172,
    height: 0.118,
    grip: tray(0.17, -0.05, 0.05),
    triangles: 2076,
  },
  'sweet-banana': {
    kind: 'food-sweet-banana',
    width: 0.203,
    depth: 0.206,
    height: 0.112,
    grip: {
      position: [-0.088, 0.098, 0],
      rotation: DOWNWARD,
      hands: 1,
      type: 'handle',
      opening: 0.03,
    },
    triangles: 1840,
  },
};
