/**
 * The shop's shelves: what is on sale, sorted into a few rooms of the flat.
 *
 * Only things with real art are here (`hasArt`), so the shelf is short and
 * every card on it is a true picture. A shelf with nothing on it is not
 * returned, so a tab never opens onto an empty room. When a registry gains
 * models (food, clothes) those things appear without this file changing.
 */

import { hasArt, onSale } from './art.js';
import { buyable, type Buyable } from './buyables.js';
import { CATALOGUE } from './catalogue/index.js';
import type { CatalogueCategory } from './catalogue/types.js';
import { SHOP_ITEMS, type ShopCategory } from './shop.js';
import { fitsBuild } from './wornModels.js';

export type ShelfId = 'furniture' | 'home' | 'plants' | 'wear' | 'food' | 'kit';

export interface Shelf {
  readonly id: ShelfId;
  /** One or two words, sentence case: the tab. */
  readonly label: string;
  /** One line in the shop's own voice, twelve words or fewer. */
  readonly line: string;
  readonly items: readonly Buyable[];
}

/** In the order the tabs are drawn. */
const SHELF_LABEL: Readonly<Record<ShelfId, string>> = {
  furniture: 'Furniture',
  home: 'Home',
  plants: 'Plants',
  wear: 'Clothes',
  food: 'Food',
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

/** What the shop says when every shelf is showing. */
export const SHOP_LINE = 'Real things for a real flat. Rent not included.';

/** Every shelf with something on it, cheapest first within a shelf. */
export function shopShelves(build?: { readonly girth: number }): readonly Shelf[] {
  const placed = new Map<string, ShelfId>();
  for (const item of SHOP_ITEMS) placed.set(item.id, BY_SHOP[item.category]);
  for (const item of CATALOGUE) {
    if (!placed.has(item.id)) placed.set(item.id, BY_CATALOGUE[item.category]);
  }
  const shelves = new Map<ShelfId, Buyable[]>();
  for (const [itemId, shelf] of placed) {
    if (!hasArt(itemId) || !onSale(itemId)) continue;
    /* Clothes that do not fit this raccoon are not put in front of him. */
    if (!fitsBuild(itemId, build)) continue;
    const item = buyable(itemId);
    if (item === undefined) continue;
    shelves.set(shelf, [...(shelves.get(shelf) ?? []), item]);
  }
  return (Object.keys(SHELF_LABEL) as ShelfId[]).flatMap((id) => {
    const items = shelves.get(id);
    if (items === undefined) return [];
    return [
      {
        id,
        label: SHELF_LABEL[id],
        line: SHELF_LINE[id],
        items: [...items].sort((a, b) => a.priceMinor - b.priceMinor || a.id.localeCompare(b.id)),
      },
    ];
  });
}
