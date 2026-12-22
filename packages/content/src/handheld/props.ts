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

export const HANDHELD_PROP_IDS = ['water-bottle', 'bottle-cap'] as const;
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
  /* Its cap, off, in the other paw. */
  'bottle-cap': {
    size: [0.036, 0.018, 0.036],
    grip: wrapped(0.018, 0.009),
  },
};
