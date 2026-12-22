/**
 * The things a raccoon holds to do something with: what each is, how big,
 * where the paw closes on it and which end goes to his mouth.
 *
 * Shapes are the client's (`scene/handheld/shapes.ts`); a thing the shop
 * already has a real model of (`FOOD_PROPS`) is that model, so the bottle
 * in his paw is the bottle on the shelf. Sizes are metres, a little larger
 * than life so that a thing fills a paw, as the foods are.
 */

import { wrapped, type InPaw, type PawVec } from './paw.js';

export const HANDHELD_PROP_IDS = ['water-bottle', 'bottle-cap', 'mug'] as const;
export type HandheldPropId = (typeof HANDHELD_PROP_IDS)[number];

export interface HandheldProp {
  /** The shop's own model of it (`FOOD_PROPS`), where there is one. */
  readonly food?: string;
  /** Metres: across, tall, deep, standing on its base. */
  readonly size: PawVec;
  /** How the right paw holds it. The left is the mirror. */
  readonly grip: InPaw;
  /** The point that meets his lips, on the thing, and the way from the paw to it. */
  readonly mouth?: { readonly point: PawVec; readonly axis: PawVec };
  /** Holds a drink: the level falls as he drinks. */
  readonly liquid?: true;
  /** Eaten in bites: how many it takes to finish it. */
  readonly bites?: number;
  /** Kept level in the paw, whatever the wrist does: a mug, a full pan. */
  readonly level?: true;
}

const UP: PawVec = [0, 1, 0];

/** Where on a mug's rim his lips go: 0.036 out from its middle, between the palm's side and his own. */
const MUG_LIP: PawVec = [0.036 * Math.SQRT1_2, 0.088, -0.036 * Math.SQRT1_2];

export const HANDHELD_PROPS: Readonly<Record<HandheldPropId, HandheldProp>> = {
  /*
   * The shop's bottle (`food-water-bottle`), held round its shoulder, just
   * under the neck: a raccoon's arm is a third of a metre under a big head,
   * and held lower the rim cannot come to his mouth.
   */
  'water-bottle': {
    food: 'water-bottle',
    size: [0.082, 0.236, 0.082],
    grip: wrapped(0.038, 0.162),
    mouth: { point: [0, 0.236, 0], axis: UP },
    liquid: true,
    level: true,
  },
  /*
   * A mug of tea, the paw wrapped round its body with the handle left
   * sticking out past the knuckles: a mitten cannot thread a handle, and a
   * mug held round its middle is how cold paws hold one anyway. It meets
   * his lips at its rim's edge, a quarter turn round from the palm.
   */
  mug: {
    size: [0.08, 0.088, 0.08],
    grip: wrapped(0.04, 0.044, 0),
    mouth: { point: MUG_LIP, axis: UP },
    liquid: true,
    level: true,
  },
  /* Its cap, off, in the other paw. */
  'bottle-cap': {
    size: [0.036, 0.018, 0.036],
    grip: wrapped(0.018, 0.009),
  },
};

/** What a mug is made of and how its tea steams (`scene/handheld/shapes.ts`). */
export const MUG = {
  glaze: '#f1e7d6',
  tea: '#8a4a22',
  wallM: 0.005,
  handleM: 0.006,
  steam: {
    colour: '#ffffff',
    thickM: 0.0035,
    /** Each wisp: where on the tea it rises from (x, z) and how tall it stands, metres. */
    wisps: [
      [-0.012, 0.006, 0.075],
      [0.011, -0.008, 0.06],
    ],
    swayPerSecond: 2.4,
    /** How far over a full breath lays it, radians. */
    blownRadians: 1.1,
  },
} as const satisfies {
  glaze: string;
  tea: string;
  wallM: number;
  handleM: number;
  steam: {
    colour: string;
    thickM: number;
    wisps: readonly (readonly [number, number, number])[];
    swayPerSecond: number;
    blownRadians: number;
  };
};
