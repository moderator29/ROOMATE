/**
 * The one exception to "nothing is sold without real art": food and drink.
 *
 * A raccoon has to eat, and the game has no food models yet. So food stays
 * buyable at counters and through the larder's list, as a name and a price
 * with no picture, and it is kept out of the Shop grid. This file is the
 * whole exception, and it covers only food with no row in the shared food
 * registry (`FOOD_PROPS`): when every food has one, delete it and the two
 * calls to it.
 */

import { catalogueItem } from './catalogue/index.js';
import type { CatalogueCategory } from './catalogue/types.js';
import { FOOD_PROPS } from './props/food.js';
import { getShopItem } from './shop.js';

const FOOD_SHELVES: ReadonlySet<CatalogueCategory> = new Set<CatalogueCategory>([
  'produce',
  'pantry',
  'readymade',
  'drink',
]);

/** Whether this is food or drink at all. */
function isFood(itemId: string): boolean {
  const shelf = getShopItem(itemId);
  if (shelf !== undefined) return shelf.category === 'food';
  const listed = catalogueItem(itemId);
  return listed !== undefined && FOOD_SHELVES.has(listed.category);
}

/**
 * Whether this is food or drink sold with no picture: food that has no row
 * in the food registry yet. The list shrinks by itself as rows land.
 */
export function sellableWithoutArt(itemId: string): boolean {
  return isFood(itemId) && !(itemId in FOOD_PROPS);
}
