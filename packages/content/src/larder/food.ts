/**
 * What a grocery actually is, once it is food rather than a price.
 *
 * The catalogue in `catalogue/grocery.ts` knows what a thing costs and what
 * it is called. This knows the three things the kitchen needs: how long it
 * keeps, how many times you can eat it, and what it brings to a pot.
 *
 * Every number here is tuning. The rules that read them — going off,
 * cooking, eating — live in `packages/sim/src/larder`.
 *
 * Two deliberate choices:
 *
 * - **Tags, not named dishes.** A recipe asks for something starchy and two
 *   vegetables, never for one country's ingredient. That is what lets the
 *   same eight recipes read right anywhere, and it is why a food's tags
 *   matter more than its name.
 * - **Defaults by shelf.** A hundred and sixteen groceries do not need a
 *   hand-written line each to be edible. What is written out by hand is what
 *   a recipe can use or what keeps unusually well or badly; everything else
 *   falls back to what its shelf is like.
 */

import { catalogueItem, type CatalogueCategory } from '../catalogue/index.js';

/** What a food brings to a pot. A food can bring more than one thing. */
export type FoodTag = 'starch' | 'veg' | 'protein' | 'fat' | 'flavour' | 'sweet' | 'drink';

export const FOOD_TAGS: readonly FoodTag[] = [
  'starch',
  'veg',
  'protein',
  'fat',
  'flavour',
  'sweet',
  'drink',
];

/** What a slot in a recipe is called when the player is short of one. */
export const FOOD_TAG_LABEL: Readonly<Record<FoodTag, string>> = {
  starch: 'something starchy',
  veg: 'a vegetable',
  protein: 'something filling',
  fat: 'oil or butter',
  flavour: 'a flavour',
  sweet: 'something sweet',
  drink: 'something to drink',
};

/**
 * The same thing, counted.
 *
 * Two of "a vegetable" is not "2 a vegetable", and a recipe line that reads
 * like that is the fastest way to look unfinished. Both forms are written
 * out rather than built with a rule, because a rule for plurals is an
 * English rule and this game ships everywhere.
 */
export const FOOD_TAG_PLURAL: Readonly<Record<FoodTag, string>> = {
  starch: 'starchy things',
  veg: 'vegetables',
  protein: 'filling things',
  fat: 'fats',
  flavour: 'flavours',
  sweet: 'sweet things',
  drink: 'drinks',
};

/** A kind of food, counted the way a player would say it. */
export function foodTagPhrase(tag: FoodTag, count: number): string {
  return count === 1 ? FOOD_TAG_LABEL[tag] : `${String(count)} ${FOOD_TAG_PLURAL[tag]}`;
}

export interface FoodDef {
  /** The catalogue id. One food is one grocery. */
  readonly id: string;
  /** Sim days it keeps on the shelf. The chiller multiplies this. */
  readonly keepsDays: number;
  /**
   * Hunger eating the whole thing raw gives.
   *
   * Deliberately small. A thing is one thing and it is used up in one go —
   * there is no half a bag of rice in this kitchen — so raw food is a stop
   * gap and cooking is what actually feeds a raccoon.
   */
  readonly rawHunger: number;
  /** What it brings to a pot. Empty means it can be eaten but not cooked with. */
  readonly tags: readonly FoodTag[];
}

/** What a shelf is like, when a food has no line of its own. */
const BY_CATEGORY: Readonly<
  Record<string, { readonly keepsDays: number; readonly rawHunger: number }>
> = {
  produce: { keepsDays: 3, rawHunger: 8 },
  pantry: { keepsDays: 60, rawHunger: 12 },
  readymade: { keepsDays: 1, rawHunger: 24 },
  drink: { keepsDays: 60, rawHunger: 5 },
};

/** Which categories are food at all. Anything else is not eaten. */
const FOOD_CATEGORIES: readonly CatalogueCategory[] = ['produce', 'pantry', 'readymade', 'drink'];

function food(id: string, keepsDays: number, rawHunger: number, tags: readonly FoodTag[]): FoodDef {
  return { id, keepsDays, rawHunger, tags };
}

/**
 * The written-out foods: anything a recipe can use, and anything whose life
 * is not what its shelf would suggest.
 *
 * Read as three columns: days it keeps, hunger eaten raw, and its tags.
 */
const FOODS: readonly FoodDef[] = [
  // Starch. Cheap per portion, and the backbone of every pot.
  food('long-rice', 90, 4, ['starch']),
  food('dried-pasta', 90, 6, ['starch']),
  food('plain-flour', 120, 4, ['starch']),
  food('rolled-oats', 90, 7, ['starch']),
  food('maize-meal', 90, 6, ['starch']),
  food('semolina-bag', 90, 6, ['starch']),
  food('instant-noodle-pack', 120, 12, ['starch']),
  food('potato-sack', 24, 8, ['starch']),
  food('sweet-potato', 18, 9, ['starch', 'sweet']),
  food('yam-tuber', 20, 9, ['starch']),
  food('cassava-root', 10, 8, ['starch']),
  food('green-plantain', 7, 8, ['starch']),
  food('sliced-bread', 4, 9, ['starch']),
  food('bread-loaf', 2, 10, ['starch']),
  food('breakfast-cereal', 120, 10, ['starch', 'sweet']),

  // Vegetables. Short lives, and the reason the chiller matters.
  food('red-tomato', 4, 7, ['veg']),
  food('white-onion', 20, 5, ['veg', 'flavour']),
  food('bell-pepper', 6, 7, ['veg']),
  food('leafy-greens', 2, 7, ['veg']),
  food('white-cabbage', 9, 7, ['veg']),
  food('carrot-bunch', 10, 7, ['veg']),
  food('okra-pods', 3, 6, ['veg']),
  food('aubergine', 5, 8, ['veg']),
  food('cucumber', 5, 5, ['veg']),
  food('green-beans', 4, 6, ['veg']),
  food('spring-onion', 4, 4, ['veg', 'flavour']),
  food('pumpkin-wedge', 6, 8, ['veg']),
  food('beetroot', 12, 7, ['veg']),
  food('corn-cobs', 4, 9, ['veg', 'starch']),
  food('lettuce-head', 3, 4, ['veg']),
  food('mushroom-box', 3, 7, ['veg']),

  // Filling things.
  food('dried-beans', 120, 9, ['protein']),
  food('tinned-beans', 180, 16, ['protein']),
  food('tinned-fish', 180, 18, ['protein']),
  food('eggs-dozen', 14, 11, ['protein']),
  food('dried-fish', 60, 15, ['protein', 'flavour']),
  food('groundnuts', 40, 12, ['protein', 'fat']),
  food('peanut-butter', 40, 13, ['protein', 'fat']),
  food('block-cheese', 12, 14, ['protein', 'fat']),

  // Fat.
  food('cooking-oil', 120, 2, ['fat']),
  food('butter-block', 12, 5, ['fat']),

  // Flavour. Small, cheap, and what makes a pot worth eating.
  food('garlic-bulb', 30, 2, ['flavour']),
  food('ginger-root', 14, 2, ['flavour']),
  food('chilli-pepper', 7, 2, ['flavour']),
  food('lemon-pair', 10, 3, ['flavour']),
  food('lime-pair', 10, 3, ['flavour']),
  food('fresh-herbs', 3, 2, ['flavour']),
  food('curry-powder', 180, 1, ['flavour']),
  food('mixed-spice', 180, 1, ['flavour']),
  food('stock-cubes', 180, 3, ['flavour']),
  food('table-salt', 365, 1, ['flavour']),
  food('black-pepper', 365, 1, ['flavour']),
  food('tomato-paste', 120, 5, ['flavour', 'veg']),
  food('tinned-tomatoes', 180, 8, ['flavour', 'veg']),
  food('soy-sauce', 180, 2, ['flavour']),
  food('hot-sauce', 180, 2, ['flavour']),
  food('vinegar-bottle', 365, 1, ['flavour']),

  // Sweet. Mostly fruit, and fruit does not wait.
  food('sweet-banana', 4, 8, ['sweet']),
  food('ripe-plantain', 3, 9, ['sweet', 'starch']),
  food('mango-fruit', 4, 9, ['sweet']),
  food('pineapple-whole', 5, 8, ['sweet']),
  food('strawberry-punnet', 1, 6, ['sweet']),
  food('apple-bag', 10, 7, ['sweet']),
  food('orange-net', 9, 7, ['sweet']),
  food('grape-bunch', 5, 6, ['sweet']),
  food('papaya-fruit', 4, 8, ['sweet']),
  food('guava-fruit', 5, 7, ['sweet']),
  food('watermelon-half', 3, 6, ['sweet']),
  food('honey-jar', 365, 6, ['sweet']),
  food('white-sugar', 365, 4, ['sweet']),
  food('jam-jar', 90, 6, ['sweet']),

  // Things that go off while you are deciding what to do with them.
  food('fresh-milk', 3, 7, ['drink', 'fat']),
  food('milk-powder', 180, 5, ['drink', 'fat']),
  food('avocado-pair', 2, 11, ['fat', 'veg']),
  food('coconut-whole', 14, 9, ['fat', 'sweet']),
];

const BY_ID: ReadonlyMap<string, FoodDef> = new Map(FOODS.map((entry) => [entry.id, entry]));

/** Every food written out by hand, for the tests and the recipe book. */
export const WRITTEN_FOODS: readonly FoodDef[] = FOODS;

/**
 * What this grocery is as food, or undefined when it is not food at all.
 *
 * A written-out line wins. Otherwise the shelf it is sold from decides, so a
 * grocery that nobody has tuned yet is still edible rather than invisible.
 */
export function foodFor(itemId: string): FoodDef | undefined {
  const written = BY_ID.get(itemId);
  if (written !== undefined) return written;
  const entry = catalogueItem(itemId);
  if (entry === undefined) return undefined;
  if (!FOOD_CATEGORIES.includes(entry.category)) return undefined;
  const shelf = BY_CATEGORY[entry.category];
  if (shelf === undefined) return undefined;
  return {
    id: itemId,
    keepsDays: shelf.keepsDays,
    rawHunger: shelf.rawHunger,
    tags: entry.category === 'drink' ? ['drink'] : [],
  };
}

/** Whether this grocery can stand in for a recipe's slot. */
export function foodHasTag(itemId: string, tag: FoodTag): boolean {
  return foodFor(itemId)?.tags.includes(tag) ?? false;
}

/**
 * Where the lines sit between fresh, turning and gone.
 *
 * `turningFrom` is a share of a food's life: at three quarters of the way
 * through, it starts warning. That is early enough to cook it instead of
 * losing it, which is the only reason a warning is worth drawing.
 */
export const SPOILAGE = {
  turningFrom: 0.75,
  /**
   * What a spoiled thing costs beyond the coins: a raccoon who opens the
   * chiller and finds it gone takes it personally.
   */
  sanityPerSpoiled: 2,
  /** The most sanity one morning of bad news can take. */
  sanityPerDayCap: 8,
} as const;

/**
 * What to buy when a pot is short of something, cheapest value first.
 *
 * Value is coins per hunger point, not price: the cheapest thing on the
 * stall is rarely the thing that feeds anybody, and a list that sends a
 * player home with four lemons is a list nobody opens twice. Written foods
 * only, so a suggestion is always something tuned.
 */
export function shoppingPicks(tag: FoodTag, limit = 3): readonly string[] {
  const priced: { readonly id: string; readonly value: number }[] = [];
  for (const entry of WRITTEN_FOODS) {
    if (!entry.tags.includes(tag)) continue;
    const sold = catalogueItem(entry.id);
    if (sold === undefined) continue;
    priced.push({ id: entry.id, value: sold.price / Math.max(1, entry.rawHunger) });
  }
  priced.sort((a, b) => a.value - b.value || (a.id < b.id ? -1 : 1));
  return priced.slice(0, limit).map((entry) => entry.id);
}
