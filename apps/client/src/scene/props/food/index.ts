/**
 * Food and drink as props: one builder for each kind in `FOOD_PROPS`.
 *
 * Every food is shaped once, near or far, the first time anything asks for
 * it, and copied after that. Held in a paw across the room, ask for the far
 * one: under 300 triangles.
 */

import type { InteriorObjectDef } from '@roomate/content';
import type { Part } from '../shapes.tsx';
import type { FoodMaker, Piece } from './piece.ts';
import { apples, beans, eggs, jam, juice, loaf, milk, noodleBowl, pail } from './firstDay.ts';
import * as week from './firstWeek.ts';
import * as fresh from './produce.ts';

const MAKERS = {
  'food-bread-loaf': loaf,
  'food-fresh-milk': milk,
  'food-eggs-dozen': eggs,
  'food-apple-bag': apples,
  'food-noodle-bowl': noodleBowl,
  'food-tinned-beans': beans,
  'food-jam-jar': jam,
  'food-fresh-juice': juice,
  'food-noodle-pail': pail,
  'food-instant-noodles': week.instantNoodles,
  'food-good-coffee': week.coffee,
  'food-biscuit-tin': week.biscuits,
  'food-cheese-slice': week.cheeseSlice,
  'food-cold-pizza': week.pizza,
  'food-ice-cream-tub': week.iceCream,
  'food-butter-block': week.butter,
  'food-block-cheese': week.cheeseBlock,
  'food-dried-pasta': week.pasta,
  'food-long-rice': week.rice,
  'food-tinned-tomatoes': week.tomatoes,
  'food-tinned-fish': week.fish,
  'food-peanut-butter': week.peanut,
  'food-honey-jar': week.honey,
  'food-hot-sauce': week.hotSauce,
  'food-breakfast-cereal': week.cereal,
  'food-tea-bags': week.tea,
  'food-chocolate-bar': week.chocolate,
  'food-yoghurt-pot': week.yoghurt,
  'food-water-bottle': week.water,
  'food-fizz-can': week.fizz,
} as const satisfies Record<string, FoodMaker>;

/**
 * Built, and drawn by the cooking game, but not claimed as art for the shop
 * yet: their rows are in `PRODUCE_PROPS`, which nothing that sells reads.
 */
const PRODUCE = {
  'food-carrot-bunch': fresh.carrots,
  'food-white-onion': fresh.onions,
  'food-mushroom-box': fresh.mushrooms,
  'food-potato-sack': fresh.potatoes,
  'food-sweet-potato': fresh.sweetPotatoes,
  'food-spring-onion': fresh.springOnions,
  'food-bell-pepper': fresh.peppers,
  'food-sweet-banana': fresh.bananas,
} as const satisfies Record<string, FoodMaker>;

export type ProduceKind = keyof typeof PRODUCE;
export const PRODUCE_KINDS = Object.keys(PRODUCE) as readonly ProduceKind[];

const EVERY = { ...MAKERS, ...PRODUCE };

export type FoodKind = keyof typeof MAKERS;
export const FOOD_KINDS = Object.keys(MAKERS) as readonly FoodKind[];

interface Shaped {
  readonly pieces: readonly Piece[];
  readonly tall: number;
}

const shaped = new Map<string, Shaped>();

function shapeOf(kind: FoodKind | ProduceKind, fine: boolean): Shaped {
  const key = `${kind}|${String(fine)}`;
  const known = shaped.get(key);
  if (known !== undefined) return known;
  const pieces = EVERY[kind](fine);
  let tall = 0;
  for (const { shape } of pieces) {
    shape.computeBoundingBox();
    tall = Math.max(tall, shape.boundingBox?.max.y ?? 0);
  }
  const made = { pieces, tall };
  shaped.set(key, made);
  return made;
}

/** The parts of a food, `height` metres tall. */
export function foodParts(kind: FoodKind | ProduceKind, height: number, fine = true): Part[] {
  const { pieces, tall } = shapeOf(kind, fine);
  const size = height / tall;
  return pieces.map(({ surface, colour, shape }) => ({
    shape: { form: 'made', geometry: shape },
    colour,
    surface,
    at: [0, 0, 0],
    scale: [size, size, size],
  }));
}

const builder =
  (kind: FoodKind) =>
  (object: InteriorObjectDef): Part[] =>
    foodParts(kind, object.height);

export const FOOD_BUILDERS = Object.fromEntries(
  FOOD_KINDS.map((kind) => [kind, builder(kind)]),
) as Record<FoodKind, ReturnType<typeof builder>>;
