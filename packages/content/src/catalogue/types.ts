/**
 * The shape of everything that can be bought in ROOMATE.
 *
 * The corner shop in `shop.ts` is thirty-odd things the flat sells. This is
 * the world's catalogue: the hundreds of items that fill a market, a clothing
 * shop, a furniture showroom, a hardware stall and a phone kiosk. It is a
 * separate file from `shop.ts` on purpose — that one is a shelf, this is the
 * economy — but it is deliberately **not** a separate economy. One wallet
 * (`packages/sim/src/economy/wallet.ts`) pays for everything here.
 *
 * Rules:
 * - Every price is whole Coins through `coins()`, in minor units underneath.
 *   No real currency, no symbol, ever (`money.ts` keeps that rule, with a test).
 * - Every item has a written name and a written line. No filler, no "Item 47",
 *   no "coming soon" — if it is in this file a player can read it and buy it.
 * - An id is stable for ever: a save file holds ids, not names.
 * - A wearable names the slot it fills; `wearables.ts` holds the slot model.
 */

import { coins } from '../money.js';
import type { WearSlot } from '../wearables.js';

/**
 * Which stall, shelf or showroom an item belongs to.
 *
 * These are shopping categories, not venues: a market and a supermarket both
 * sell `produce`, and which places stock which category is the world's
 * business, not the catalogue's.
 */
export type CatalogueCategory =
  // Food and drink
  | 'produce'
  | 'pantry'
  | 'readymade'
  | 'drink'
  // Worn
  | 'clothing'
  | 'footwear'
  | 'headwear'
  | 'accessory'
  // The flat
  | 'furniture'
  | 'homeware'
  | 'kitchen'
  | 'bedding'
  | 'plants'
  // Kit
  | 'tech'
  | 'tools'
  | 'cleaning'
  | 'hobby'
  | 'beauty'
  | 'stationery'
  | 'travel'
  | 'oddment';

/** How dear a thing is, for sorting a shelf and for a shop's own banding. */
export type PriceBand = 'cheap' | 'everyday' | 'dear' | 'luxury';

export interface CatalogueItem {
  /** Stable for ever. Save files hold ids. */
  readonly id: string;
  /** Three or four words at most: it sits on a tile. */
  readonly name: string;
  /** What it is, in twelve words or fewer. Written, never generated. */
  readonly line: string;
  readonly category: CatalogueCategory;
  /** Price in minor units. Always built with `coins()`. */
  readonly price: number;
  /** Eaten, drunk or used up. A keepsake is not. */
  readonly consumable: boolean;
  /** The slot it fills when worn, for the four worn categories. */
  readonly wearSlot?: WearSlot;
}

/**
 * Where the bands sit, in whole Coins.
 *
 * Calibrated against the purse in `economy.ts`: the player starts on 250,
 * a chore pays 45, rent is 1,200. So `cheap` is small change, `everyday` is
 * most of a day's chores, `dear` is a few days saved, and `luxury` is a
 * decision you make instead of paying rent this week.
 */
export const PRICE_BAND: Readonly<Record<PriceBand, { readonly upTo: number }>> = {
  cheap: { upTo: 50 },
  everyday: { upTo: 300 },
  dear: { upTo: 2_000 },
  luxury: { upTo: Number.MAX_SAFE_INTEGER },
};

/** Which band a price falls in. */
export function bandOf(priceMinor: number): PriceBand {
  const whole = priceMinor / 100;
  if (whole <= PRICE_BAND.cheap.upTo) return 'cheap';
  if (whole <= PRICE_BAND.everyday.upTo) return 'everyday';
  if (whole <= PRICE_BAND.dear.upTo) return 'dear';
  return 'luxury';
}

/**
 * One catalogue line.
 *
 * Deliberately terse so an entry fits on one readable line and a shelf of a
 * hundred items can be reviewed by eye. `price` is in whole Coins; `coins()`
 * converts it, so no file ever writes minor units by hand and miscounts a
 * zero.
 */
export function item(
  id: string,
  name: string,
  category: CatalogueCategory,
  price: number,
  line: string,
  extra: { readonly consumable?: boolean; readonly wearSlot?: WearSlot } = {},
): CatalogueItem {
  const consumable =
    extra.consumable ??
    (category === 'produce' ||
      category === 'pantry' ||
      category === 'readymade' ||
      category === 'drink');
  return {
    id,
    name,
    line,
    category,
    price: coins(price),
    consumable,
    ...(extra.wearSlot === undefined ? {} : { wearSlot: extra.wearSlot }),
  };
}

/** The four categories whose items are worn, and the slot each defaults to. */
export const WORN_CATEGORIES: Readonly<Record<string, WearSlot>> = {
  clothing: 'body',
  footwear: 'feet',
  headwear: 'head',
  accessory: 'neck',
};
