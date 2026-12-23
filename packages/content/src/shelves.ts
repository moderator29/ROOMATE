/**
 * The shop's shelves: what is on sale, sorted into a few rooms of the flat.
 *
 * Only things with real art are here (`hasArt`), so the shelf is short and
 * every card on it is a true picture. A shelf with nothing on it is not
 * returned, so a tab never opens onto an empty room, and a thin one is
 * folded into its neighbour (`foldThin`) rather than standing as a tab with
 * one plant behind it. When a registry gains models those things appear, and
 * a shelf that fills up stands on its own again, without this file changing.
 */

import { hasArt, onSale } from './art.js';
import { buyable, type Buyable } from './buyables.js';
import { CATALOGUE } from './catalogue/index.js';
import type { CatalogueCategory } from './catalogue/types.js';
import { foodFor } from './larder/food.js';
import { soldAsGood } from './shopGoods.js';
import { SHOP_ITEMS, getShopItem, type ShopCategory } from './shop.js';
import { fitsWearer } from './wornModels.js';

export type ShelfId = 'furniture' | 'home' | 'plants' | 'wear' | 'food' | 'kit';

export interface Shelf {
  readonly id: ShelfId;
  /** One or two words, sentence case: the tab. */
  readonly label: string;
  /** One line in the shop's own voice, twelve words or fewer. */
  readonly line: string;
  readonly items: readonly Buyable[];
}

/** In the order the tabs are drawn: what a new player can afford and wants comes first. */
const SHELF_LABEL: Readonly<Record<ShelfId, string>> = {
  food: 'Food',
  wear: 'Clothes',
  furniture: 'Furniture',
  home: 'Home',
  plants: 'Plants',
  kit: 'Kit',
};

const BY_CATALOGUE: Readonly<Record<CatalogueCategory, ShelfId>> = {
  produce: 'food',
  pantry: 'food',
  readymade: 'food',
  drink: 'food',
  clothing: 'wear',
  footwear: 'wear',
  headwear: 'wear',
  accessory: 'wear',
  furniture: 'furniture',
  homeware: 'home',
  kitchen: 'home',
  bedding: 'home',
  plants: 'plants',
  tech: 'kit',
  tools: 'kit',
  cleaning: 'kit',
  hobby: 'kit',
  beauty: 'kit',
  stationery: 'kit',
  travel: 'kit',
  oddment: 'kit',
};

const BY_SHOP: Readonly<Record<ShopCategory, ShelfId>> = {
  food: 'food',
  home: 'home',
  style: 'wear',
  kit: 'kit',
  tech: 'home',
  odd: 'kit',
};

/** What the shop says about each shelf. */
const SHELF_LINE: Readonly<Record<ShelfId, string>> = {
  furniture: 'Somewhere to sit that is not the floor.',
  home: 'Things that make the flat less of a crime scene.',
  plants: 'Alive when you buy them. After that it is on you.',
  wear: 'Nobody needs it. Everybody notices it.',
  food: 'Eat now, regret later. Fills the raccoon.',
  kit: 'Tools. They make the chores hurt less.',
};

/** Fewer things than this is a thin shelf: two rows of a phone's grid is the least worth a tab. */
export const SHELF_FOLDS_UNDER = 4;

/**
 * Where a thin shelf's things go, in the order they are folded. Food and
 * clothes never fold: nobody looks for a jacket among the sofas.
 */
const FOLDS_INTO: readonly (readonly [ShelfId, ShelfId])[] = [
  ['plants', 'home'],
  ['kit', 'home'],
  ['home', 'furniture'],
];

/** The furniture shelf once it holds more than furniture. */
const FLAT_LABEL = 'For the flat';
const FLAT_LINE = 'Somewhere to sit, and something alive to look at.';

/** Fold every thin shelf into its neighbour. Nothing is lost, only moved. */
export function foldThin<T>(
  shelves: ReadonlyMap<ShelfId, readonly T[]>,
): ReadonlyMap<ShelfId, readonly T[]> {
  const folded = new Map(shelves);
  for (const [from, into] of FOLDS_INTO) {
    const things = folded.get(from) ?? [];
    if (things.length === 0 || things.length >= SHELF_FOLDS_UNDER) continue;
    folded.delete(from);
    folded.set(into, [...(folded.get(into) ?? []), ...things]);
  }
  return folded;
}

/** Every shelf with something on it, cheapest first within a shelf. */
export function shopShelves(characterId?: string): readonly Shelf[] {
  const placed = new Map<string, ShelfId>();
  for (const item of SHOP_ITEMS) placed.set(item.id, BY_SHOP[item.category]);
  for (const item of CATALOGUE) {
    if (!placed.has(item.id)) placed.set(item.id, BY_CATALOGUE[item.category]);
  }
  const shelves = new Map<ShelfId, Buyable[]>();
  for (const [itemId, shelf] of placed) {
    if (!hasArt(itemId) || !onSale(itemId)) continue;
    /* The three hundred small goods are bought over a counter, from somebody. */
    if (soldAsGood(itemId)) continue;
    /* Clothes that do not fit this raccoon are not put in front of him. */
    if (!fitsWearer(itemId, characterId)) continue;
    const item = buyable(itemId);
    if (item === undefined) continue;
    shelves.set(shelf, [...(shelves.get(shelf) ?? []), item]);
  }
  const folded = foldThin(shelves);
  /* Only a fold changes what is on the furniture shelf, so only then is it renamed. */
  const mixed = folded.get('furniture')?.length !== shelves.get('furniture')?.length;
  return (Object.keys(SHELF_LABEL) as ShelfId[]).flatMap((id) => {
    const items = folded.get(id);
    if (items === undefined) return [];
    const flat = id === 'furniture' && mixed;
    return [
      {
        id,
        label: flat ? FLAT_LABEL : SHELF_LABEL[id],
        line: flat ? FLAT_LINE : SHELF_LINE[id],
        /* Food is shelved best first: what fills most, then what costs least. */
        items: [...items].sort(
          (a, b) =>
            (id === 'food' ? (fillsOf(b.id) ?? 0) - (fillsOf(a.id) ?? 0) : 0) ||
            a.priceMinor - b.priceMinor ||
            a.id.localeCompare(b.id),
        ),
      },
    ];
  });
}

/**
 * How much of a full belly one of this fills, out of a hundred, or undefined
 * for a thing that is not eaten. The number the game itself applies: what
 * the corner shop's own food gives when used, or what a grocery gives eaten
 * as it is. A card shows it because it is what the choice is about.
 */
export function fillsOf(itemId: string): number | undefined {
  const shelf = getShopItem(itemId);
  const used = shelf?.use?.needDeltas.hunger;
  if (used !== undefined) return used > 0 ? used : undefined;
  if (shelf !== undefined) return undefined;
  const raw = foodFor(itemId)?.rawHunger;
  return raw !== undefined && raw > 0 ? raw : undefined;
}
