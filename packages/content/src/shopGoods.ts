/**
 * Which things are sold because the shops have a model of them.
 *
 * Something that can be stood in a room is asked only for the object it
 * stands as (`fitToSell`): a floor cushion with a good model on the shelf
 * that turns into a stool at home is not sold. Everything else, a hammer or a
 * rubber duck, is carried and used, and the shelf's own model is the thing.
 */

import { isPlaceable } from './placeables.js';
import { hasGoodsModel, sameGood } from './props/goodsSale.js';

export function soldAsGood(itemId: string): boolean {
  return hasGoodsModel(itemId) && !isPlaceable(itemId) && !isPlaceable(sameGood(itemId));
}
