/**
 * The one way a thing is bought, and the one way it is sold back.
 *
 * The founder asked whether anything bought can be shown in the world. It
 * could not, and the reason was not the scene: it was that buying a thing
 * meant two unrelated edits — a balance went down somewhere and a count went
 * up somewhere else — so nothing could be relied on to know that a lamp now
 * existed. Every shop, stall and showroom in the game calls `buyItem` now,
 * and a purchase is one value: a wallet, an inventory, and the line that was
 * written.
 *
 * The rule this file exists for:
 *
 * **Money and ownership move together or not at all.** There is no path
 * through `buyItem` that debits a wallet and does not write an inventory
 * line, and none that writes a line without taking the coins. The caller is
 * handed one new `Holdings` or a refusal, never half of either — so a shop
 * screen cannot forget the second half, and a refused purchase leaves the
 * player exactly as they were. `purchase.test.ts` holds that.
 *
 * Where a bought thing lands is decided here and nowhere else, from what the
 * catalogue says it is:
 *
 * - Food goes in the bag and **stacks**: a third tin of noodles is a three,
 *   not a third row.
 * - Something worn goes in the bag too. Putting it on is a later, separate
 *   act, so a cap you bought does not shove the cap you like off your head.
 * - Furniture goes to `flat`: owned, meant for the room, **not yet standing
 *   anywhere**. Where it stands is `placement.ts`, which can refuse.
 * - Everything else is a keepsake and goes in the bag.
 *
 * Nothing here is random or clock-dependent: the day and minute come in from
 * the sim clock and ids are the sequences the wallet and inventory own.
 */

import { buyable, type Buyable } from '@roomate/content';
import { canAfford, credit, debit, type Wallet, type WalletClock } from '../economy/wallet.js';
import {
  acquire,
  release,
  resaleMinor,
  type Inventory,
  type ItemPlace,
  type OwnedItem,
} from './owned.js';

/** Everything a purchase touches: the coins and the things. */
export interface Holdings {
  readonly wallet: Wallet;
  readonly inventory: Inventory;
}

/** A purchase that did not happen, and why, in words a player can read. */
export interface PurchaseRefusal {
  readonly ok: false;
  readonly reason: string;
}

/** A purchase that happened. Both halves, and the receipt. */
export interface PurchaseDone {
  readonly ok: true;
  readonly holdings: Holdings;
  /** The line that was written or added to: the "that went in your bag" toast. */
  readonly item: OwnedItem;
  /** What it cost in all, for the receipt. */
  readonly paidMinor: number;
  /** What one cost, which is not always the catalogue's price: see `buyItem`. */
  readonly unitPriceMinor: number;
  /** What is left, so a receipt never recomputes a balance. */
  readonly leftMinor: number;
  /** Where it landed, so the screen knows which way to point the player. */
  readonly place: ItemPlace;
}

export type PurchaseResult = PurchaseDone | PurchaseRefusal;

/** A sale that happened: the coins in, and the thing gone. */
export interface SaleDone {
  readonly ok: true;
  readonly holdings: Holdings;
  /** What the shop paid. */
  readonly paidMinor: number;
  /** The balance afterwards. */
  readonly leftMinor: number;
  /** True when that was the last one and the row has gone. */
  readonly soldOut: boolean;
}

export type SaleResult = SaleDone | PurchaseRefusal;

/** Refusals, as real sentences. No codes reach a screen. */
export const PURCHASE_REFUSAL = {
  unknown: 'Nobody sells that.',
  notPositive: 'That is not an amount of things.',
  notAPrice: 'That is not a price.',
  short: 'Not enough coins in the jar.',
  notOwned: 'You do not own that.',
} as const;

/**
 * Where a bought thing goes first.
 *
 * Exported because the bag and the shop's receipt both want to say where it
 * went before the player has looked, and they must say the same thing the
 * purchase did.
 */
export function firstPlace(item: Buyable): ItemPlace {
  if (item.consumable) return 'carried';
  if (item.wearSlot !== undefined) return 'carried';
  if (item.placeable) return 'flat';
  return 'carried';
}

/** Whether copies of this thing join one line. Only food ever does. */
export function stacksInBag(item: Buyable): boolean {
  return item.consumable;
}

/**
 * Buy `count` of something.
 *
 * The debit is attempted first and the inventory is only touched once the
 * coins have actually gone, so a refusal cannot leave a line behind. The
 * inventory call that follows cannot fail for an amount that has already
 * been checked — and if it ever could, the refusal is returned with the
 * original holdings, not with the debited wallet.
 *
 * `unitPriceMinor` is what one actually costs here, which is not always what
 * the catalogue says: a market sells under the list price and a corner shop
 * over it, and the tag on the shelf has to be the amount the wallet loses or
 * the shelf is lying. Left out, it is the catalogue price, so no existing
 * caller changes.
 *
 * **It is worked out from venue data on the server and never read off a
 * client message.** A client that can name the price it pays is a client that
 * buys a sofa for one coin, so the intent carries the venue and the item and
 * the server looks the multiplier up itself. Nothing in
 * `packages/shared/src/protocol.ts` should ever gain a price field for this;
 * if that seems necessary, the venue lookup has been put in the wrong place.
 */
export function buyItem(
  holdings: Holdings,
  itemId: string,
  at: WalletClock,
  count = 1,
  unitPriceMinor?: number,
): PurchaseResult {
  if (!Number.isInteger(count) || count <= 0) {
    return { ok: false, reason: PURCHASE_REFUSAL.notPositive };
  }
  const item = buyable(itemId);
  if (item === undefined) return { ok: false, reason: PURCHASE_REFUSAL.unknown };

  const unit = unitPriceMinor ?? item.priceMinor;
  // Checked like any other amount of money: whole, above zero, finite. A
  // fraction of a coin would put a balance out of step with its own ledger.
  if (!Number.isInteger(unit) || unit <= 0) {
    return { ok: false, reason: PURCHASE_REFUSAL.notAPrice };
  }

  const total = unit * count;
  if (!canAfford(holdings.wallet, total)) {
    return { ok: false, reason: PURCHASE_REFUSAL.short };
  }

  const place = firstPlace(item);
  const stack = stacksInBag(item);

  /*
   * An unstackable thing bought in twos is two lines, not one line of two:
   * two lamps stand in different corners and are placed, moved and sold one
   * at a time. Doing it here rather than in the inventory keeps `acquire`
   * ignorant of what a lamp is.
   */
  let inventory = holdings.inventory;
  let written: OwnedItem | null = null;
  const lines = stack ? 1 : count;
  const each = stack ? count : 1;
  for (let i = 0; i < lines; i += 1) {
    const got = acquire(inventory, itemId, at.day, {
      place,
      count: each,
      paidMinor: unit * each,
      stack,
    });
    if (!got.ok) return { ok: false, reason: got.reason };
    inventory = got.inventory;
    written = got.item;
  }
  if (written === null) return { ok: false, reason: PURCHASE_REFUSAL.notPositive };

  const paid = debit(holdings.wallet, total, 'spend', item.name, at);
  /*
   * Unreachable: `canAfford` ran on the same wallet and the same amount a few
   * lines up, and a debit has no other condition. Returning the refusal with
   * the holdings untouched rather than asserting means that if a debit ever
   * grows a second condition, this refuses cleanly instead of giving a thing
   * away.
   */
  if (!paid.ok) return { ok: false, reason: paid.reason };

  return {
    ok: true,
    holdings: { wallet: paid.wallet, inventory },
    item: written,
    paidMinor: total,
    unitPriceMinor: unit,
    leftMinor: paid.wallet.balanceMinor,
    place,
  };
}

/**
 * Sell one back.
 *
 * The coins come in through the wallet, so the sale is a line in the Trail
 * like everything else, and the thing goes out of the inventory in the same
 * call. `resaleMinor` decides the price off the catalogue, never off what the
 * player happened to pay, so a shop cannot be farmed by buying in a sale.
 */
export function sellItem(
  holdings: Holdings,
  lineId: number,
  at: WalletClock,
  count = 1,
): SaleResult {
  if (!Number.isInteger(count) || count <= 0) {
    return { ok: false, reason: PURCHASE_REFUSAL.notPositive };
  }
  const line = holdings.inventory.items.find((entry) => entry.id === lineId);
  if (line === undefined) return { ok: false, reason: PURCHASE_REFUSAL.notOwned };
  const item = buyable(line.itemId);
  if (item === undefined) return { ok: false, reason: PURCHASE_REFUSAL.unknown };

  const gone = release(holdings.inventory, lineId, count);
  if (!gone.ok) return { ok: false, reason: gone.reason };

  const amount = resaleMinor(item.priceMinor) * count;
  const paid = credit(holdings.wallet, amount, 'earn', item.name, at);
  if (!paid.ok) return { ok: false, reason: paid.reason };

  return {
    ok: true,
    holdings: { wallet: paid.wallet, inventory: gone.inventory },
    paidMinor: amount,
    leftMinor: paid.wallet.balanceMinor,
    soldOut: gone.item.count === 0,
  };
}

/** What a thing would fetch, for the button that offers the sale. */
export function sellPriceMinor(itemId: string): number {
  const item = buyable(itemId);
  return item === undefined ? 0 : resaleMinor(item.priceMinor);
}
