/**
 * What a thing costs: the one place a price is worked out.
 *
 * The shelf card, the till, the receipt and the server all ask here, so a
 * shop can only ever charge what it shows. A price is the catalogue's price,
 * times the multiplier of the venue selling it, rounded to a whole coin and
 * never under one. No client message carries a price; the side that settles
 * a purchase calls this itself.
 */

import { COIN_MINOR, buyable } from '@roomate/content';

/** A base price at a venue's multiplier, in minor units. */
export function scaledPriceMinor(basePriceMinor: number, multiplier = 1): number {
  if (multiplier === 1) return basePriceMinor;
  const scaled = basePriceMinor * multiplier;
  return Math.max(COIN_MINOR, Math.round(scaled / COIN_MINOR) * COIN_MINOR);
}

/** What one of this thing costs at this multiplier, or undefined if nobody sells it. */
export function priceOf(itemId: string, multiplier = 1): number | undefined {
  const item = buyable(itemId);
  return item === undefined ? undefined : scaledPriceMinor(item.priceMinor, multiplier);
}
