/**
 * What a shop unit sells, and buying it, through the one wallet.
 *
 * A unit sells its brand's menu lines and its brand's shelf stock, nothing
 * else: a line from another brand is refused here before any money moves.
 * Shelf items cost the catalogue price times the brand's multiplier,
 * rounded to a whole Coin and never under one, the same rule a venue uses
 * (`priceAtVenue` in `packages/world`). The purchase itself is `buyItem`,
 * so the wallet is debited and the bag filled in one step or not at all,
 * and the screen announces nothing until it returns `ok`.
 */

import { brandMenuLine, brandShelfStock, type Brand } from '@roomate/content';
import type { WalletClock } from '../economy/wallet.js';
import { priceOf, scaledPriceMinor } from '../items/price.js';
import { buyItem, type Holdings, type PurchaseResult } from '../items/purchase.js';

export type UnitLineKind = 'menu' | 'shelf';

export interface UnitLine {
  readonly id: string;
  readonly name: string;
  readonly line: string;
  readonly priceMinor: number;
  readonly kind: UnitLineKind;
}

/** A catalogue price at this brand: whole Coins, never below one. */
export function brandShelfPrice(brand: Brand, basePriceMinor: number): number {
  return scaledPriceMinor(basePriceMinor, brand.shelves?.priceMultiplier ?? 1);
}

/** Every line the unit sells, the menu first, then the shelves. */
export function unitLines(brand: Brand): readonly UnitLine[] {
  const menu: UnitLine[] = (brand.menu ?? []).map((entry) => ({
    id: entry.id,
    name: entry.name,
    line: entry.line,
    priceMinor: entry.priceMinor,
    kind: 'menu',
  }));
  const shelf: UnitLine[] = brandShelfStock(brand).map((item) => ({
    id: item.id,
    name: item.name,
    line: item.line,
    /* The one price path: the base is `buyable`'s, as the till charges from. */
    priceMinor:
      priceOf(item.id, brand.shelves?.priceMultiplier ?? 1) ?? brandShelfPrice(brand, item.price),
    kind: 'shelf',
  }));
  return [...menu, ...shelf];
}

/** Words for a line the unit does not sell. Twelve or fewer. */
export const NOT_SOLD_HERE = 'They do not sell that here.';

/** Buy one of a line in this unit, or a refusal in words. */
export function buyInUnit(
  holdings: Holdings,
  brand: Brand,
  lineId: string,
  at: WalletClock,
): PurchaseResult {
  const line = unitLines(brand).find((entry) => entry.id === lineId);
  if (line === undefined) return { ok: false, reason: NOT_SOLD_HERE };
  if (line.kind === 'menu') {
    const served = brandMenuLine(lineId);
    if (served?.brand.id !== brand.id) return { ok: false, reason: NOT_SOLD_HERE };
    return buyItem(holdings, lineId, at);
  }
  return buyItem(holdings, lineId, at, 1, line.priceMinor);
}
