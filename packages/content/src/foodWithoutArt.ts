/**
 * The one exception to "nothing is sold without real art": food and drink.
 *
 * A raccoon has to eat, and the game has no food models yet. So food stays
 * buyable at counters and through the larder's list, as a name and a price
 * with no picture, and it is kept out of the Shop grid. This file is the
 * whole exception: when the shared food registry (`FOOD_MODELS`) holds a
 * model for everything here, delete it and the two calls to it.
 */

import { catalogueItem } from './catalogue/index.js';
import type { CatalogueCategory } from './catalogue/types.js';
import { getShopItem } from './shop.js';

const FOOD_SHELVES: ReadonlySet<CatalogueCategory> = new Set<CatalogueCategory>([
  'produce',
  'pantry',
  'readymade',
  'drink',
]);

/** Whether this is food or drink that may be sold with no picture. */
export function sellableWithoutArt(itemId: string): boolean {
  const shelf = getShopItem(itemId);
  if (shelf !== undefined) return shelf.category === 'food';
  const listed = catalogueItem(itemId);
  return listed !== undefined && FOOD_SHELVES.has(listed.category);
}
