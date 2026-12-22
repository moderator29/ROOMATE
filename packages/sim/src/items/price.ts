/**
 * What a thing costs: the one place a price is worked out.
 *
 * The shelf card, the till, the receipt and the server all ask here, so a
 * shop can only ever charge what it shows. A price is the catalogue's price,
 * times the multiplier of the venue selling it, rounded to a whole coin and
 * never under one. No client message carries a price; the side that settles
 * a purchase calls this itself.
 */
import {
  COIN_MINOR,
  MARKET_ROW_MARKET,
  brandById,
  brandShelfStock,
  buyable,
  onSale,
  shopShelves,
  venueById,
  venueStock,
} from '@roomate/content';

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

/**
 * Who is selling. Every place that takes coins for a catalogue thing is one
 * of these, and each keeps its multiplier in its own table:
 * the corner shop (none), a venue (`VENUES`), a mall or street brand
 * (`BRANDS`, its shelves) and a market stall (`MARKET_ROW_MARKET`, times the
 * market's own index).
 */
export type Seller =
  | { readonly kind: 'shop' }
  | { readonly kind: 'venue'; readonly id: string }
  | { readonly kind: 'brand'; readonly id: string }
  | { readonly kind: 'stall'; readonly id: string };

/** This seller's multiplier, or undefined when no table knows them. */
export function sellerMultiplier(seller: Seller): number | undefined {
  switch (seller.kind) {
    case 'shop':
      return 1;
    case 'venue':
      return venueById(seller.id)?.priceMultiplier;
    case 'brand': {
      const brand = brandById(seller.id);
      return brand === undefined ? undefined : (brand.shelves?.priceMultiplier ?? 1);
    }
    case 'stall': {
      const stall = MARKET_ROW_MARKET.stalls.find((one) => one.id === seller.id);
      return stall === undefined ? undefined : stall.priceMultiplier * MARKET_ROW_MARKET.priceIndex;
    }
  }
}

/**
 * What one of this thing costs from this seller: the one price path.
 *
 * Undefined when nobody sells the thing or no table knows the seller. It
 * says what the price is, not whether the seller stocks it; stock, hours and
 * arms are the seller's own gates.
 */
export function priceAt(itemId: string, seller: Seller): number | undefined {
  const multiplier = sellerMultiplier(seller);
  return multiplier === undefined ? undefined : priceOf(itemId, multiplier);
}

/**
 * Whether this seller has anything at all to sell today.
 *
 * A stall whose whole rail is clothes has nothing until clothes are fitted;
 * the world asks this to decide whether a door is open or shuttered. A brand
 * that serves a menu or a service is never bare on account of its shelves.
 * False for a seller no table knows.
 */
export function hasStock(seller: Seller): boolean {
  switch (seller.kind) {
    case 'shop':
      return shopShelves().length > 0;
    case 'venue': {
      const venue = venueById(seller.id);
      return venue !== undefined && venueStock(venue).length > 0;
    }
    case 'brand': {
      const brand = brandById(seller.id);
      if (brand === undefined) return false;
      if (brand.shelves === undefined) return true;
      return (brand.menu?.length ?? 0) > 0 || brandShelfStock(brand).length > 0;
    }
    case 'stall': {
      const stall = MARKET_ROW_MARKET.stalls.find((one) => one.id === seller.id);
      return stall !== undefined && stall.itemIds.some((itemId) => onSale(itemId));
    }
  }
}
