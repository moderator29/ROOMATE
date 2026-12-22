/**
 * Wearables the catalogue lists that have no model yet, and so are not sold.
 *
 * A thing bought to wear and then not drawn is a refund request, so until an
 * item has a mesh it stays off every shelf (`forSale`). This list is a
 * ratchet: `apps/client/src/scene/wornModels.test.ts` fails if anything
 * sold to wear has no mesh and is not listed here, and fails again if an
 * item listed here has since been modelled, so the list can only shrink.
 * Written 15 December from what the test found: 36 items in the body, legs,
 * feet, neck and hands slots, then 32 more tops and trousers once "drawn"
 * came to mean drawn on the raccoon, not merely given a shape.
 *
 * Modelled in the order players see most: body, then feet (shoes are an
 * opt-in; barefoot is the default), then legs, neck and hands, then the
 * folding umbrella.
 */

import { catalogueItem } from './catalogue/index.js';
import { sellableWithoutArt } from './foodWithoutArt.js';
import { fitToSell } from './placeables.js';
import { FOOD_PROPS } from './props/food.js';
import { soldAsGood } from './shopGoods.js';
import { wearableFor, type WearSlot } from './wearables.js';
import { isReleased } from './wornModels.js';

export interface MissingWearable {
  readonly id: string;
  readonly slot: WearSlot;
}

export const MISSING_WEARABLES: readonly MissingWearable[] = [
  { id: 'print-shirt', slot: 'body' },
  { id: 'evening-dress', slot: 'body' },
  { id: 'day-dress', slot: 'body' },
  { id: 'wrap-dress', slot: 'body' },
  { id: 'pleated-skirt', slot: 'legs' },
  { id: 'party-shirt', slot: 'body' },
  { id: 'fur-slippers', slot: 'feet' },
  { id: 'flip-flops', slot: 'feet' },
  { id: 'rubber-sandals', slot: 'feet' },
  { id: 'canvas-shoes', slot: 'feet' },
  { id: 'running-trainers', slot: 'feet' },
  { id: 'court-trainers', slot: 'feet' },
  { id: 'chunky-trainers', slot: 'feet' },
  { id: 'leather-loafers', slot: 'feet' },
  { id: 'dress-shoes', slot: 'feet' },
  { id: 'work-boots', slot: 'feet' },
  { id: 'chelsea-boots', slot: 'feet' },
  { id: 'wellington-boots', slot: 'feet' },
  { id: 'hiking-boots', slot: 'feet' },
  { id: 'heeled-shoes', slot: 'feet' },
  { id: 'ballet-flats', slot: 'feet' },
  { id: 'thick-socks', slot: 'feet' },
  { id: 'sport-socks', slot: 'feet' },
  { id: 'gold-neck-chain', slot: 'neck' },
  { id: 'silver-chain', slot: 'neck' },
  { id: 'bead-necklace', slot: 'neck' },
  { id: 'pendant-locket', slot: 'neck' },
  { id: 'neck-tie', slot: 'neck' },
  { id: 'bow-tie', slot: 'neck' },
  { id: 'rubber-glove-pair', slot: 'hands' },
  { id: 'wool-gloves', slot: 'hands' },
  { id: 'leather-gloves', slot: 'hands' },
  { id: 'work-gloves', slot: 'hands' },
  { id: 'wrist-watch', slot: 'hands' },
  { id: 'smart-band', slot: 'hands' },
  { id: 'beaded-bracelet', slot: 'hands' },
  { id: 'umbrella-folding', slot: 'hands' },
  /*
   * Tops and trousers with a shape in `garmentShapes.ts` that is never put
   * on a raccoon (`UNDRAWN` in `WornItems.tsx`): a rigid shell read as a
   * pack on the back. Each comes off as it is cut as skinned cloth and seen
   * on all nine rigs. Added 15 December: anything not drawn is not sold.
   */
  { id: 'boiler-suit', slot: 'body' },
  { id: 'bomber-jacket', slot: 'outer' },
  { id: 'denim-jacket', slot: 'outer' },
  { id: 'denim-shirt', slot: 'body' },
  { id: 'dressing-gown', slot: 'outer' },
  { id: 'dungarees', slot: 'body' },
  { id: 'faded-tee', slot: 'body' },
  { id: 'full-suit', slot: 'body' },
  { id: 'gym-vest', slot: 'body' },
  { id: 'hi-vis-vest', slot: 'body' },
  { id: 'hooded-top', slot: 'body' },
  { id: 'leather-jacket', slot: 'outer' },
  { id: 'linen-shirt', slot: 'body' },
  { id: 'plain-tee', slot: 'body' },
  { id: 'poncho-wrap', slot: 'outer' },
  { id: 'puffer-coat', slot: 'outer' },
  { id: 'rain-coat', slot: 'outer' },
  { id: 'rubber-apron', slot: 'body' },
  { id: 'smart-blazer', slot: 'outer' },
  { id: 'striped-tee', slot: 'body' },
  { id: 'track-top', slot: 'body' },
  { id: 'waistcoat', slot: 'body' },
  { id: 'wool-overcoat', slot: 'outer' },
  { id: 'work-shirt', slot: 'body' },
  { id: 'zip-hoodie', slot: 'body' },
  { id: 'cargo-trousers', slot: 'legs' },
  { id: 'cotton-shorts', slot: 'legs' },
  { id: 'jeans-black', slot: 'legs' },
  { id: 'jeans-blue', slot: 'legs' },
  { id: 'smart-trousers', slot: 'legs' },
  { id: 'swim-shorts', slot: 'legs' },
  { id: 'tracksuit-bottoms', slot: 'legs' },
  /* Cut as skinned cloth and on the wear grid, not yet passed on all nine rigs (`released`). */
  { id: 'wool-jumper', slot: 'body' },
  { id: 'knit-cardigan', slot: 'body' },
  { id: 'fleece-top', slot: 'body' },
  { id: 'pyjama-set', slot: 'body' },
];

/** Whether this thing is worn at all, by either list that can say so. */
function isWornThing(itemId: string): boolean {
  return wearableFor(itemId) !== undefined || catalogueItem(itemId)?.wearSlot !== undefined;
}

/**
 * Whether a shelf or a counter may offer this item.
 *
 * - A worn thing needs a fitted model that has been released
 *   (`isReleased`): a mesh of boxes is not enough to charge for, and neither
 *   is real cloth nobody has passed yet. The list above plays no part: it
 *   says what the scene cannot draw, and the registry says what is sold.
 * - Food and drink with a model are sold with their picture; food without
 *   one is the one exception to "no art, no sale" (`foodWithoutArt.ts`).
 * - Everything else needs an object that is truly it good enough to
 *   charge for: a piece that stands in a room (`fitToSell`), or one of the
 *   shops' own goods (`soldAsGood`).
 *
 * `onSale` in `art.ts` is the same answer for the till, and adds the meals a
 * brand serves; `art.test.ts` holds the two together.
 */
export function forSale(itemId: string): boolean {
  if (isWornThing(itemId)) return isReleased(itemId);
  return (
    sellableWithoutArt(itemId) || itemId in FOOD_PROPS || fitToSell(itemId) || soldAsGood(itemId)
  );
}
