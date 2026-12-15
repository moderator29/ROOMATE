/**
 * The roof bar: one order, priced from content, paid through the wallet.
 *
 * Pure, like the desk. The menu and its prices are `THE_OVERNIGHT.bar`; the
 * hours are `STAY`. A request id makes a double tap pour one drink: the
 * caller keeps the ids it has served and hands them back in.
 */

import {
  OVERNIGHT_COPY,
  STAY,
  hotelById,
  type BarItemDef,
  type StayRefusal,
} from '@roomate/content';
import { debit, type Wallet, type WalletClock } from '../economy/wallet.js';

/** Whether the bar is pouring at this minute of the day. The close runs past midnight. */
export function barOpen(minuteOfDay: number): boolean {
  const hour = (((minuteOfDay % 1440) + 1440) % 1440) / 60;
  const closes = STAY.barClosesHour - 24;
  return hour >= STAY.barOpensHour || hour < closes;
}

export interface BarOrderInput {
  readonly wallet: Wallet;
  readonly hotelId: string;
  readonly itemId: string;
  readonly at: WalletClock;
  readonly requestId: string;
  /** Request ids already served, so a repeat pours nothing. */
  readonly served: readonly string[];
}

export type BarOrderResult =
  | {
      readonly ok: true;
      readonly wallet: Wallet;
      readonly item: BarItemDef;
      readonly paidMinor: number;
      readonly repeat: boolean;
    }
  | {
      readonly ok: false;
      readonly code: StayRefusal;
      readonly reason: string;
      readonly shortMinor: number;
    };

const refuse = (code: StayRefusal, shortMinor = 0): BarOrderResult => ({
  ok: false,
  code,
  reason: OVERNIGHT_COPY.refusal[code],
  shortMinor,
});

/** Pour one, or say why not: a shut bar, a name not on the menu, a short purse. */
export function pourAtHotelBar(input: BarOrderInput): BarOrderResult {
  const hotel = hotelById(input.hotelId);
  const item = hotel?.bar.find((candidate) => candidate.id === input.itemId);
  if (item === undefined) return refuse('not-on-menu');
  if (input.served.includes(input.requestId)) {
    return { ok: true, wallet: input.wallet, item, paidMinor: 0, repeat: true };
  }
  if (!barOpen(input.at.minuteOfDay)) return refuse('bar-closed');
  const paid = debit(input.wallet, item.priceMinor, 'spend', item.name, input.at);
  if (!paid.ok) return refuse('short', Math.max(0, item.priceMinor - input.wallet.balanceMinor));
  return { ok: true, wallet: paid.wallet, item, paidMinor: item.priceMinor, repeat: false };
}
