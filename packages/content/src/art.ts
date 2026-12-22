/**
 * Whether a thing has real art: a model of its own that the game draws, and
 * so a true picture of itself. Nothing without it is put on a shelf.
 *
 * The answer is derived from the registries of models and never typed by
 * hand beside an item:
 *
 * - **Things for the flat** have a model when the placeables registry holds
 *   one that is truly that thing: the same object that stands in the room is
 *   what the picture is rendered from. A row marked `standIn` (a bean bag
 *   drawn as a stool) can be placed but has no picture of its own.
 *   A row marked `rough` (a lamp that is a faceted cone) is the right thing
 *   drawn too plainly to charge for: it is withdrawn until its model is raised.
 * - **Things that are worn** have a model when `WORN_MODELS` holds a row.
 *   Having one is not being sold: a row is sold once it is `released`, and
 *   only to the characters it fits (`onSale`, `fitsWearer`). It is empty on purpose (22 December): every worn thing in the game
 *   was a few boxes and spheres built in code, and none sat right on a head.
 *   `docs/team/garment-inventory.md` lists them and the files needed.
 * - **Food and drink** have a model when the shared food registry
 *   (`FOOD_PROPS` in `props/food.ts`) holds a row for them. A food without
 *   one is still sold, as a name and a price (`foodWithoutArt.ts`).
 * - **The shops' own goods**, from a hammer to a rubber duck, have one when
 *   `soldAsGood` says so: built in code, looked at, and not held back.
 * - Anything else has none.
 *
 * An item with no art stays in the data, owned things stay owned and worn
 * things stay worn; it is only not offered for sale.
 */

import { brandMenuLine } from './brands/index.js';
import { buyable } from './buyables.js';
import { sellableWithoutArt } from './foodWithoutArt.js';
import { fitToSell } from './placeables.js';
import { FOOD_PROPS } from './props/food.js';
import { soldAsGood } from './shopGoods.js';
import { hasWornModel, isReleased } from './wornModels.js';

/** Whether the game has a real model, and so a real picture, of this thing. */
export function hasArt(itemId: string): boolean {
  const item = buyable(itemId);
  if (item === undefined) return false;
  if (item.wearSlot !== undefined) return hasWornModel(itemId);
  if (item.consumable) return itemId in FOOD_PROPS || soldAsGood(itemId);
  return fitToSell(itemId) || soldAsGood(itemId);
}

/**
 * Whether the till will sell this thing at all.
 *
 * Real art, or the food exception, or a meal a brand serves over its own
 * counter. The purchase rule (`reviewPurchase` in `packages/sim`) asks this
 * before anything else, so a thing that is not on sale cannot be bought by
 * naming its id, on a device or on the server.
 */
export function onSale(itemId: string): boolean {
  /* A worn thing with a model is art; it is sold only once it is released. */
  if (buyable(itemId)?.wearSlot !== undefined) return isReleased(itemId);
  return hasArt(itemId) || sellableWithoutArt(itemId) || brandMenuLine(itemId) !== undefined;
}
