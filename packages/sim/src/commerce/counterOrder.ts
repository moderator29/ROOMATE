/**
 * An order at a brand's counter, decided.
 *
 * What a player names is a brand, a menu line or a shelf item, how many and
 * a request id: never a price. The price is read from the brand's own menu
 * or its shelf price (`unitLines`: the catalogue times its multiplier), the
 * brand must be open on the clock the caller owns, and the wallet is debited
 * in one step or not at all. A repeat request id returns the first receipt
 * and moves nothing, so a double tap on a phone buys one coffee.
 *
 * Pure: no clock of its own, no random, no I/O. The server runs it for a
 * room; the client runs the same rule for a solo game.
 */

import { brandById, COUNTER_LINES, COUNTER_ORDER, mallTenantById } from '@roomate/content';
import type { CounterRefusal } from '@roomate/shared';
import type { SimClock } from '../clock/clock.js';
import { debit, type Txn, type Wallet } from '../economy/wallet.js';
import { isOpenAt } from '../navigation/hours.js';
import { unitLines } from '../mall/browse.js';

/** What the till printed. Kept so a repeat tap can be answered with it. */
export interface CounterReceipt {
  readonly requestId: string;
  readonly brandId: string;
  readonly lineId: string;
  readonly count: number;
  readonly paidMinor: number;
  readonly day: number;
}

export interface CounterOrderInput {
  readonly wallet: Wallet;
  /** This player's receipts, newest last. */
  readonly receipts: readonly CounterReceipt[];
  readonly brandId: string;
  readonly lineId: string;
  readonly count: number;
  readonly requestId: string;
  readonly clock: SimClock;
}

export type CounterOrderResult =
  | {
      readonly ok: true;
      readonly wallet: Wallet;
      readonly receipts: readonly CounterReceipt[];
      readonly receipt: CounterReceipt;
      /** Undefined on a repeat: nothing moved. */
      readonly txn: Txn | undefined;
      readonly repeat: boolean;
    }
  | {
      readonly ok: false;
      readonly code: CounterRefusal;
      readonly reason: string;
      /** How far short, for "Short by 3 Coins". Zero unless `short`. */
      readonly shortMinor: number;
    };

function refuse(code: CounterRefusal, shortMinor = 0): CounterOrderResult {
  return { ok: false, code, reason: COUNTER_LINES[code], shortMinor };
}

/** Menu kinds that make a meal worth arguing over when it comes home. */
const MEAL_KINDS: ReadonlySet<string> = new Set(['main', 'combo']);

/**
 * Whether a receipt is a meal someone will want to know about: a main or a
 * combo. A coffee, a side or a dessert sets off no delivery argument (COM-154).
 */
export function isMealReceipt(receipt: Pick<CounterReceipt, 'brandId' | 'lineId'>): boolean {
  const line = brandById(receipt.brandId)?.menu?.find((entry) => entry.id === receipt.lineId);
  return line !== undefined && MEAL_KINDS.has(line.kind);
}

export function orderAtCounter(input: CounterOrderInput): CounterOrderResult {
  const { wallet, receipts, brandId, lineId, count, requestId, clock } = input;
  const earlier = receipts.find((receipt) => receipt.requestId === requestId);
  if (earlier !== undefined) {
    if (earlier.brandId !== brandId || earlier.lineId !== lineId || earlier.count !== count) {
      // The same id for a different order is a client bug, never a second sale.
      return refuse('unknown');
    }
    return { ok: true, wallet, receipts, receipt: earlier, txn: undefined, repeat: true };
  }
  /* A city brand, or one of the mall's own shops. */
  const brand = mallTenantById(brandId);
  if (brand === undefined) return refuse('unknown');
  /* The menu, and the shelves: a shop's till sells what is on its shelves at its own price. */
  const line = unitLines(brand).find((entry) => entry.id === lineId);
  if (line === undefined) return refuse('not-on-menu');
  if (!Number.isInteger(count) || count < 1 || count > COUNTER_ORDER.maxCount) {
    return refuse('count');
  }
  if (!isOpenAt(brand.hours, clock.minuteOfDay)) return refuse('closed');
  const total = line.priceMinor * count;
  if (wallet.balanceMinor < total) return refuse('short', total - wallet.balanceMinor);
  const note =
    count === 1 ? `${line.name}, ${brand.name}` : `${count} x ${line.name}, ${brand.name}`;
  const paid = debit(wallet, total, 'spend', note, clock);
  if (!paid.ok) return refuse('short', total - wallet.balanceMinor);
  const receipt: CounterReceipt = {
    requestId,
    brandId,
    lineId,
    count,
    paidMinor: total,
    day: clock.day,
  };
  const kept = [...receipts, receipt].slice(-COUNTER_ORDER.receiptsKept);
  return { ok: true, wallet: paid.wallet, receipts: kept, receipt, txn: paid.txn, repeat: false };
}
