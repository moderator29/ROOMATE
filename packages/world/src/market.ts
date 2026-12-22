/**
 * The market: the first place in the world that pays for itself.
 *
 * A location with no loop is a backdrop (`docs/global/12-WORLD-AREAS.md`), so
 * the market's loop is the whole point of this module: walk in, browse real
 * goods at real prices, pay real coins, carry it home, use it. It connects to
 * the purse (`packages/sim/src/economy/household.ts`) and to needs through
 * items (`packages/sim/src/items/useItem.ts`).
 *
 * **There is one wallet.** Nothing here holds a balance. A purchase is a pure
 * decision that returns a coin delta, and whoever owns the balance applies
 * it — the server, in the end. Nothing here holds a string a player reads
 * either: refusals come back as codes, so the words stay in `packages/content`
 * and the engine stays country-neutral.
 */

import { scaledPriceMinor } from '@roomate/sim';

export type StallKind = 'produce' | 'street-food' | 'dry-goods' | 'household' | 'secondhand';

export interface MarketStall {
  readonly id: string;
  /** Player-facing, two or three words. */
  readonly name: string;
  readonly kind: StallKind;
  /** Items from the global catalogue this stall sells. */
  readonly itemIds: readonly string[];
  /**
   * What the market does to a price. Below 1 is the market's whole reason to
   * exist: it is the cheapest food in the game, and it costs you the walk.
   */
  readonly priceMultiplier: number;
  /** Where a raccoon stands to be served, in district metres. */
  readonly stand: { readonly x: number; readonly z: number; readonly facing: number };
  /**
   * Who keeps this counter, as a key into `KEEPERS` in `packages/content`.
   *
   * Optional, because a market is a market without one and the engine must
   * not require a cast. `crowdGroundFor` reads it and stands them behind
   * the counter; nothing in the purchase rules looks at it.
   */
  readonly keeperId?: string;
}

export interface MarketDef {
  readonly id: string;
  readonly name: string;
  /** Twelve words or fewer. */
  readonly line: string;
  readonly stalls: readonly MarketStall[];
  /** The city's price index. 1.00 is the global baseline. */
  readonly priceIndex: number;
  /** How much a raccoon can carry home in one trip. */
  readonly carryLimit: number;
}

export function stallOf(market: MarketDef, stallId: string): MarketStall | null {
  return market.stalls.find((stall) => stall.id === stallId) ?? null;
}

export function stallSelling(market: MarketDef, itemId: string): MarketStall | null {
  return market.stalls.find((stall) => stall.itemIds.includes(itemId)) ?? null;
}

/**
 * What one of something costs at this stall, in coins as minor units.
 * Rounded to a whole coin so a price tag never has a fraction on it.
 */
export function priceAt(market: MarketDef, stall: MarketStall, basePrice: number): number {
  return scaledPriceMinor(basePrice, stall.priceMultiplier * market.priceIndex);
}

export type PurchaseRefusal = 'not-stocked' | 'not-enough-coins' | 'hands-full' | 'bad-quantity';

export interface PurchaseRequest {
  readonly stallId: string;
  readonly itemId: string;
  readonly quantity: number;
  /** Coins the household has, in minor units. */
  readonly balance: number;
  /** What the price of one is, from the item catalogue. */
  readonly basePrice: number;
  /** How many things are already being carried. */
  readonly carrying: number;
}

export type PurchaseResult =
  | {
      readonly ok: true;
      readonly itemId: string;
      readonly quantity: number;
      readonly unitPrice: number;
      /** Negative: what to add to the balance. */
      readonly coinDelta: number;
    }
  | { readonly ok: false; readonly reason: PurchaseRefusal };

/**
 * Whether this purchase happens, and what it costs. Pure, so the server and
 * the client's optimistic view cannot disagree about the price.
 */
export function purchase(market: MarketDef, request: PurchaseRequest): PurchaseResult {
  if (!Number.isInteger(request.quantity) || request.quantity < 1) {
    return { ok: false, reason: 'bad-quantity' };
  }
  const stall = stallOf(market, request.stallId);
  if (stall === null || !stall.itemIds.includes(request.itemId)) {
    return { ok: false, reason: 'not-stocked' };
  }
  if (request.carrying + request.quantity > market.carryLimit) {
    return { ok: false, reason: 'hands-full' };
  }
  const unitPrice = priceAt(market, stall, request.basePrice);
  const total = unitPrice * request.quantity;
  if (total > request.balance) return { ok: false, reason: 'not-enough-coins' };

  return {
    ok: true,
    itemId: request.itemId,
    quantity: request.quantity,
    unitPrice,
    coinDelta: -total,
  };
}
