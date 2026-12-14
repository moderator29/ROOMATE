/**
 * One answer to "what is this thing I just bought?".
 *
 * There are two lists of things that exist in ROOMATE and there is a reason
 * for both: `shop.ts` is the corner shop's shelf, thirty-odd items with an
 * icon and a `use` block, and `catalogue/` is the world's economy, five
 * hundred items a market, a showroom and a kiosk draw from. What there must
 * never be is two answers to the same question, because a save file holds
 * ids and a purchase has to know what it bought whichever list sold it.
 *
 * A third list joined on 14 December: the menus of the brand bible
 * (`brands/`). A box of chicken bought at a counter is a thing in the bag
 * like any other, so it answers here too, and it is bought through the same
 * `buyItem` and the same wallet. A menu line is always eaten, never worn and
 * never put down.
 *
 * So this is the seam: one shape, one lookup, and the four facts a purchase
 * needs — what it costs, whether it is eaten, whether it is worn, and whether
 * it can stand in the flat. Nothing here is a third catalogue: every field is
 * read off one of the two lists or off the wearable and placeable tables.
 *
 * `packages/sim/src/items/purchase.ts` is the only caller that matters. It
 * reads this and nothing else about an item, which is what keeps the purchase
 * rules free of shop knowledge.
 */

import { brandMenuLine } from './brands/index.js';
import { catalogueItem } from './catalogue/index.js';
import { isPlaceable } from './placeables.js';
import { getShopItem } from './shop.js';
import { wearableFor, type WearSlot } from './wearables.js';

/** A thing that can be bought, however it was sold. */
export interface Buyable {
  /** Stable for ever. Save files hold ids. */
  readonly id: string;
  readonly name: string;
  /** What it is, in twelve words or fewer. */
  readonly line: string;
  /** Price in minor units, as `money.ts` defines them. */
  readonly priceMinor: number;
  /** Eaten, drunk or used up. A keepsake is not. */
  readonly consumable: boolean;
  /** The slot it fills when worn, or undefined when it is not worn. */
  readonly wearSlot: WearSlot | undefined;
  /** Whether it can be put down in the flat. */
  readonly placeable: boolean;
}

/**
 * Which slot a thing is worn in.
 *
 * The corner shop's wearables are named one by one in `wearables.ts`, because
 * that list came first and the scene reads it; the catalogue declares its own
 * `wearSlot`. Either is an answer, and the shop's wins where both have one,
 * so a cap that is on both lists is only ever worn on one head.
 */
export function slotFor(itemId: string): WearSlot | undefined {
  const named = wearableFor(itemId);
  if (named !== undefined) return named.slot;
  return catalogueItem(itemId)?.wearSlot;
}

/** Whether a bought thing goes on the raccoon. */
export function isWorn(itemId: string): boolean {
  return slotFor(itemId) !== undefined;
}

/**
 * The one description of a bought thing, or undefined when nothing sells it.
 *
 * The shop is asked first: its entries carry a `use` block the catalogue has
 * no field for, so an item on both lists should be the shop's version.
 */
export function buyable(id: string): Buyable | undefined {
  const shelf = getShopItem(id);
  if (shelf !== undefined) {
    return {
      id: shelf.id,
      name: shelf.name,
      line: shelf.line,
      priceMinor: shelf.price,
      consumable: shelf.consumable,
      wearSlot: slotFor(id),
      placeable: isPlaceable(id),
    };
  }
  const listed = catalogueItem(id);
  if (listed === undefined) {
    const served = brandMenuLine(id);
    if (served === undefined) return undefined;
    return {
      id: served.line.id,
      name: served.line.name,
      line: served.line.line,
      priceMinor: served.line.priceMinor,
      consumable: true,
      wearSlot: undefined,
      placeable: false,
    };
  }
  return {
    id: listed.id,
    name: listed.name,
    line: listed.line,
    priceMinor: listed.price,
    consumable: listed.consumable,
    wearSlot: slotFor(id),
    placeable: isPlaceable(id),
  };
}
