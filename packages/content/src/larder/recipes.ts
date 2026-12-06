/**
 * The recipe book: eight things a raccoon can make out of shopping.
 *
 * A recipe asks for kinds of food, not for named ingredients. "Something
 * starchy, two vegetables and a flavour" is a pot of plenty whether the
 * starch is rice, yam or last night's bread, which does three things at
 * once: it reads the same in every country, it means a market run is never
 * wasted, and it lets the kitchen tell a player exactly what they are short
 * of in words they can shop with.
 *
 * Tuning only. `packages/sim/src/larder/cooking.ts` holds the rules.
 */

import type { ApplianceId } from './places.js';
import type { FoodTag } from './food.js';

/** One thing a recipe needs, and how many of them. */
export interface RecipeSlot {
  readonly tag: FoodTag;
  readonly count: number;
}

export interface RecipeDef {
  /** Stable for ever: a save file holds a cooked meal's recipe id. */
  readonly id: string;
  /** Three words at most. It sits on a tile. */
  readonly name: string;
  /** What it is, in twelve words or fewer. Written, never generated. */
  readonly line: string;
  /** What it takes. */
  readonly needs: readonly RecipeSlot[];
  /** Where it is made. A recipe that wants heat is poorer without it. */
  readonly appliance: ApplianceId;
  /** Sim minutes at the stove. Long pots make more and keep the day honest. */
  readonly minutes: number;
  /** How many eatings come out of it. */
  readonly portions: number;
  /** Hunger one portion gives at the middle grade. */
  readonly hunger: number;
  /** Mood one portion gives at the middle grade. The good ones lift it. */
  readonly sanity: number;
}

export const RECIPES: readonly RecipeDef[] = [
  {
    id: 'morning-mash',
    name: 'Morning mash',
    line: 'Hot, soft, and the only thing you can face.',
    needs: [
      { tag: 'starch', count: 1 },
      { tag: 'sweet', count: 1 },
    ],
    appliance: 'cooker',
    minutes: 15,
    portions: 2,
    hunger: 26,
    sanity: 2,
  },
  {
    id: 'quick-pan',
    name: 'Quick pan',
    line: 'Whatever is going soft, saved by a hot pan.',
    needs: [
      { tag: 'veg', count: 1 },
      { tag: 'fat', count: 1 },
    ],
    appliance: 'cooker',
    minutes: 10,
    portions: 1,
    hunger: 24,
    sanity: 1,
  },
  {
    id: 'cold-plate',
    name: 'Cold plate',
    line: 'No heat, no washing up, no argument.',
    needs: [
      { tag: 'veg', count: 2 },
      { tag: 'protein', count: 1 },
    ],
    appliance: 'counter',
    minutes: 8,
    portions: 2,
    hunger: 22,
    sanity: 2,
  },
  {
    id: 'pot-of-plenty',
    name: 'Pot of plenty',
    line: 'One pot, four bowls, and nobody asks what is in it.',
    needs: [
      { tag: 'starch', count: 1 },
      { tag: 'veg', count: 2 },
      { tag: 'flavour', count: 1 },
    ],
    appliance: 'cooker',
    minutes: 35,
    portions: 4,
    hunger: 30,
    sanity: 4,
  },
  {
    id: 'sweet-pot',
    name: 'Sweet pot',
    line: 'Fruit, butter and patience. Mostly patience.',
    needs: [
      { tag: 'sweet', count: 2 },
      { tag: 'fat', count: 1 },
    ],
    appliance: 'cooker',
    minutes: 25,
    portions: 2,
    hunger: 20,
    sanity: 7,
  },
  {
    id: 'big-bake',
    name: 'Big bake',
    line: 'Goes in, nobody touches it, comes out golden.',
    needs: [
      { tag: 'starch', count: 2 },
      { tag: 'protein', count: 1 },
      { tag: 'fat', count: 1 },
    ],
    appliance: 'cooker',
    minutes: 55,
    portions: 4,
    hunger: 32,
    sanity: 5,
  },
  {
    id: 'long-stew',
    name: 'Long stew',
    line: 'Started before noon. Worth every hour of it.',
    needs: [
      { tag: 'protein', count: 1 },
      { tag: 'veg', count: 2 },
      { tag: 'starch', count: 1 },
      { tag: 'flavour', count: 1 },
    ],
    appliance: 'cooker',
    minutes: 70,
    portions: 5,
    hunger: 34,
    sanity: 6,
  },
  {
    id: 'house-brew',
    name: 'House brew',
    line: 'Not food. Still the best part of the morning.',
    needs: [
      { tag: 'drink', count: 1 },
      { tag: 'sweet', count: 1 },
    ],
    appliance: 'cooker',
    minutes: 5,
    portions: 2,
    hunger: 6,
    sanity: 6,
  },
];

export function recipe(id: string): RecipeDef | undefined {
  return RECIPES.find((entry) => entry.id === id);
}

/** Every tag any recipe asks for, in the order the book lists them. */
export function recipeTags(def: RecipeDef): readonly FoodTag[] {
  return def.needs.map((slot) => slot.tag);
}

/** How many things a recipe eats in total: what it costs the larder. */
export function recipeUnits(def: RecipeDef): number {
  return def.needs.reduce((sum, slot) => sum + slot.count, 0);
}
