/**
 * The bar: ordering from a venue's menu through the real wallet.
 *
 * The one purchase path: the line must be on this venue's menu, the venue
 * must be open, and the wallet must cover the price. The drink is in hand
 * only after the debit returned ok; a refusal moves nothing.
 */

import { NIGHT_LINES, type NightMenuLine, type NightVenue } from '@roomate/content';
import type { SimClock } from '../../clock/clock.js';
import { debit, type Txn, type Wallet } from '../../economy/wallet.js';
import { windowHolding } from './time.js';

export type BarRefusalCode = 'bar-shut' | 'not-on-menu' | 'short';

export interface BarRefusal {
  readonly ok: false;
  readonly code: BarRefusalCode;
  readonly reason: string;
  readonly shortMinor: number;
}

export interface BarOrder {
  readonly ok: true;
  readonly wallet: Wallet;
  readonly line: NightMenuLine;
  readonly txn: Txn;
}

export type BarResult = BarOrder | BarRefusal;

export function orderAtBar(
  wallet: Wallet,
  venue: NightVenue,
  lineId: string,
  clock: SimClock,
): BarResult {
  if (windowHolding(clock, venue.hours.opens, venue.hours.closes) === undefined) {
    return { ok: false, code: 'bar-shut', reason: NIGHT_LINES.barShut, shortMinor: 0 };
  }
  const line = venue.menu.find((entry) => entry.id === lineId);
  if (line === undefined) {
    return { ok: false, code: 'not-on-menu', reason: NIGHT_LINES.notOnMenu, shortMinor: 0 };
  }
  const paid = debit(wallet, line.priceMinor, 'spend', `${line.name}, ${venue.name}`, clock);
  if (!paid.ok) {
    return {
      ok: false,
      code: 'short',
      reason: NIGHT_LINES.short,
      shortMinor: Math.max(0, line.priceMinor - wallet.balanceMinor),
    };
  }
  return { ok: true, wallet: paid.wallet, line, txn: paid.txn };
}
