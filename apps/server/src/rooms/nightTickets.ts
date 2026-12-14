/**
 * The box office: selling a ticket for a night out, decided here.
 *
 * What arrives from a client is a night's id and a request id, never a
 * price. The night is rebuilt from content and this room's own seed
 * (`nightEventById`), so a client cannot invent a night, move one to
 * another day or name what it costs. The pure rule (`buyTicket`) checks
 * the sale and debits the wallet; nothing is written and nothing is
 * announced until it said yes.
 *
 * The sale is judged on the room's own calendar (`HouseRoom`'s
 * `calendarAt`, `packages/sim/src/clock/calendar.ts`), never on a clock a
 * client reports: that one could be wound back to buy last week's
 * sold-out night.
 */

import { NIGHT_LINES } from '@roomate/content';
import {
  buyTicket,
  nightEventById,
  type NightTicket,
  type SimClock,
  type Wallet,
} from '@roomate/sim';
import type { TicketBoughtMessage, TicketRefusedMessage } from '@roomate/shared';

export interface BoxOfficeInput {
  readonly wallet: Wallet;
  /** This player's tickets, any night. */
  readonly tickets: readonly NightTicket[];
  /** Every ticket held in this room, for the night's sold count. */
  readonly roomTickets: readonly NightTicket[];
  readonly eventId: string;
  readonly requestId: string;
  readonly clock: SimClock;
  readonly seed: number;
}

export type BoxOfficeAnswer =
  | {
      readonly ok: true;
      readonly wallet: Wallet;
      readonly tickets: readonly NightTicket[];
      readonly message: TicketBoughtMessage;
    }
  | { readonly ok: false; readonly message: TicketRefusedMessage };

/** Sell one ticket, or say why not. Pure: the room writes what this returns. */
export function sellTicket(input: BoxOfficeInput): BoxOfficeAnswer {
  const { eventId, requestId } = input;
  const event = nightEventById(eventId, input.seed);
  if (event === undefined) {
    return {
      ok: false,
      message: {
        requestId,
        eventId,
        code: 'unknown',
        reason: NIGHT_LINES.unknown,
        shortByMinor: 0,
      },
    };
  }
  const soldToPlayers = input.roomTickets.filter((ticket) => ticket.eventId === event.id).length;
  const sale = buyTicket({
    wallet: input.wallet,
    tickets: input.tickets,
    event,
    clock: input.clock,
    requestId,
    soldToPlayers,
  });
  if (!sale.ok) {
    return {
      ok: false,
      message: {
        requestId,
        eventId,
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
      requestId,
      eventId: event.id,
      paidMinor: sale.ticket.paidMinor,
      leftMinor: sale.wallet.balanceMinor,
    },
  };
}
