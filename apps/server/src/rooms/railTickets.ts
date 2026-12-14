/**
 * The Tailway's ticket office on the server: two stop ids and a request id
 * come in, never a price. The journey is planned from the timetable on the
 * room's own calendar, priced from the fare table and this player's tickets
 * today (the day cap), and the wallet is debited by the sim's
 * `sellTailwayTicket`. Nothing is written or announced until it said yes;
 * a repeat request id moves nothing.
 */

import {
  sellTailwayTicket,
  type TailwayTicket,
  type Wallet,
  type WalletClock,
} from '@roomate/sim';
import type {
  RailBuyIntent,
  RailTicketBoughtMessage,
  RailTicketRefusedMessage,
} from '@roomate/shared';

export interface RailOfficeInput {
  readonly wallet: Wallet;
  readonly tickets: readonly TailwayTicket[];
  readonly intent: RailBuyIntent;
  readonly clock: WalletClock;
}

export type RailOfficeAnswer =
  | {
      readonly ok: true;
      readonly wallet: Wallet;
      readonly tickets: readonly TailwayTicket[];
      readonly message: RailTicketBoughtMessage;
    }
  | { readonly ok: false; readonly message: RailTicketRefusedMessage };

/** Sell one Tailway ticket, or say why not. Pure: the room writes what this returns. */
export function sellRailTicket(input: RailOfficeInput): RailOfficeAnswer {
  const { intent } = input;
  const sale = sellTailwayTicket({
    wallet: input.wallet,
    tickets: input.tickets,
    fromStop: intent.fromStop,
    toStop: intent.toStop,
    cls: intent.cls,
    clock: input.clock,
    requestId: intent.requestId,
  });
  if (!sale.ok) {
    return {
      ok: false,
      message: {
        requestId: intent.requestId,
        code: sale.code,
        reason: sale.reason,
        shortByMinor: sale.shortMinor,
      },
    };
  }
  return {
    ok: true,
    wallet: sale.wallet,
    tickets: sale.tickets,
    message: {
      requestId: intent.requestId,
      ticket: { ...sale.ticket, products: [...sale.ticket.products] },
      leftMinor: sale.wallet.balanceMinor,
    },
  };
}
