/**
 * One purchase, once: the intent a till is handed and the receipt it keeps.
 *
 * `buyItem` makes money and ownership move together. It does not know that it
 * has been asked before, and a shop is asked twice all the time: a thumb
 * lands on Buy twice, a retry follows a slow answer, a reconnect replays the
 * last message. So every purchase carries an intent id made once, when the
 * player opens the till, and this file is the only way an intent becomes a
 * purchase:
 *
 * - An intent never seen before goes through `buyItem` and leaves a receipt.
 * - The same intent again changes nothing and hands the same receipt back,
 *   marked `replayed`. The wallet is charged once however often it is sent.
 * - An id reused for a different thing or count is refused: it is a bug or a
 *   forgery, and neither buys anything.
 * - A thing that is owned once (anything worn, any keepsake) is refused when
 *   it is already owned, here and not only on the screen.
 *
 * The receipt book travels with the holdings as one value, a `Till`, so the
 * side that owns the truth (the save on a solo device, the room on a server)
 * stores all three together. Pure: ids come from the caller, time from the
 * sim clock.
 */

import { TILL, buyable, onSale, type Buyable } from '@roomate/content';
import { purseIntentIdSchema, type PurseRefusal } from '@roomate/shared';
import { canAfford, type WalletClock } from '../economy/wallet.js';
import { owns, type ItemPlace } from './owned.js';
import { buyItem, type Holdings } from './purchase.js';

/** What the player asked for. The price is never part of it. */
export interface PurchaseIntent {
  /** Made once per open till, and sent again unchanged on a retry. */
  readonly id: string;
  readonly itemId: string;
  readonly count: number;
}

/** What a purchase came to, kept so it can be handed back unchanged. */
export interface PurchaseReceipt {
  readonly intentId: string;
  readonly itemId: string;
  readonly count: number;
  readonly paidMinor: number;
  readonly unitPriceMinor: number;
  /** The balance straight after this purchase, as the wallet reported it. */
  readonly leftMinor: number;
  readonly place: ItemPlace;
  /** The inventory line it wrote or added to. */
  readonly lineId: number;
  /** The ledger entry that took the coins. */
  readonly txnId: number;
  readonly day: number;
  readonly minuteOfDay: number;
}

/** The coins, the things and the receipt book: stored together. */
export interface Till {
  readonly holdings: Holdings;
  /** Oldest first, capped at `TILL.receiptsKept`. */
  readonly receipts: readonly PurchaseReceipt[];
}

/**
 * Why the till said no. These are a subset of the wire's refusal codes
 * (`PURSE_REFUSALS` in `packages/shared`), which is where the list lives:
 * the server passes a till refusal on without translating it.
 */
export type TillRefusalCode = Extract<
  PurseRefusal,
  'invalid' | 'mismatch' | 'unknown' | 'owned' | 'short'
>;

export interface TillRefusal {
  readonly ok: false;
  readonly code: TillRefusalCode;
  /** A sentence a player can read. */
  readonly reason: string;
  /** For `short`: how many more coins it would take. Zero otherwise. */
  readonly shortByMinor: number;
}

export interface TillDone {
  readonly ok: true;
  readonly till: Till;
  readonly receipt: PurchaseReceipt;
  /** True when this intent had already been settled and nothing moved. */
  readonly replayed: boolean;
}

export type TillResult = TillDone | TillRefusal;

export const TILL_REFUSAL: Readonly<Record<TillRefusalCode, string>> = {
  invalid: 'The till did not understand that. Try again.',
  mismatch: 'The till did not understand that. Try again.',
  unknown: 'Nobody sells that.',
  owned: 'You already own that one.',
  short: 'Not enough coins for that yet.',
};

/** Whether a string can be an intent id at all: the wire's own format. */
export function isIntentId(id: string): boolean {
  return purseIntentIdSchema.safeParse(id).success;
}

/** A thing a player holds one of: anything worn, and any keepsake. */
export function ownedOnce(item: Buyable): boolean {
  return item.wearSlot !== undefined || (!item.consumable && !item.placeable);
}

function refuse(code: TillRefusalCode, shortByMinor = 0, reason?: string): TillRefusal {
  return { ok: false, code, reason: reason ?? TILL_REFUSAL[code], shortByMinor };
}

/**
 * Whether this purchase would go through, without making it.
 *
 * The screen asks this to draw the button honestly; `buyOnce` asks the same
 * question before it moves anything, so the two cannot disagree.
 */
export function reviewPurchase(
  holdings: Holdings,
  itemId: string,
  count = 1,
  unitPriceMinor?: number,
): TillRefusal | { readonly ok: true; readonly totalMinor: number } {
  if (!Number.isInteger(count) || count <= 0) return refuse('invalid');
  const item = buyable(itemId);
  /* Not for sale is the same answer as not existing: nobody sells that. */
  if (item === undefined || !onSale(itemId)) return refuse('unknown');
  if (ownedOnce(item) && (count > 1 || owns(holdings.inventory, itemId))) return refuse('owned');
  const unit = unitPriceMinor ?? item.priceMinor;
  if (!Number.isInteger(unit) || unit <= 0) return refuse('invalid');
  const total = unit * count;
  if (!canAfford(holdings.wallet, total)) {
    return refuse('short', Math.max(0, total - holdings.wallet.balanceMinor));
  }
  return { ok: true, totalMinor: total };
}

/**
 * Settle one intent, once.
 *
 * `unitPriceMinor` is the venue's price, looked up by the authority from its
 * own data exactly as `buyItem` describes. It is never read off the intent.
 */
export function buyOnce(
  till: Till,
  intent: PurchaseIntent,
  at: WalletClock,
  unitPriceMinor?: number,
): TillResult {
  if (!isIntentId(intent.id)) return refuse('invalid');

  const settled = till.receipts.find((receipt) => receipt.intentId === intent.id);
  if (settled !== undefined) {
    if (settled.itemId !== intent.itemId || settled.count !== intent.count) {
      return refuse('mismatch');
    }
    return { ok: true, till, receipt: settled, replayed: true };
  }

  const review = reviewPurchase(till.holdings, intent.itemId, intent.count, unitPriceMinor);
  if (!review.ok) return review;

  const done = buyItem(till.holdings, intent.itemId, at, intent.count, unitPriceMinor);
  if (!done.ok) return refuse('invalid', 0, done.reason);
  const txn = done.holdings.wallet.ledger.at(-1);
  if (txn === undefined) return refuse('invalid');

  const receipt: PurchaseReceipt = {
    intentId: intent.id,
    itemId: intent.itemId,
    count: intent.count,
    paidMinor: done.paidMinor,
    unitPriceMinor: done.unitPriceMinor,
    leftMinor: done.leftMinor,
    place: done.place,
    lineId: done.item.id,
    txnId: txn.id,
    day: at.day,
    minuteOfDay: at.minuteOfDay,
  };
  return {
    ok: true,
    till: {
      holdings: done.holdings,
      receipts: [...till.receipts, receipt].slice(-TILL.receiptsKept),
    },
    receipt,
    replayed: false,
  };
}
