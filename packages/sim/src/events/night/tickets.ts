/**
 * Tickets: buying a place at a ticketed night through the real wallet.
 *
 * The rule the founder's money directive sets: a ticket exists only after
 * the wallet debit succeeded. `buyTicket` checks everything first (the
 * night is ticketed, on sale, not past, not sold out, not already held,
 * and the wallet covers it), then debits through `economy/wallet.ts` and
 * only then adds the ticket. A refusal moves nothing and names the reason.
 *
 * A request id makes the call idempotent: the same id twice hands back
 * the first ticket and moves no money, so a double tap buys one ticket.
 */

import { CLOCK, NIGHT_LINES, NIGHT_TICKETS, nightVenueById } from '@roomate/content';
import type { SimClock } from '../../clock/clock.js';
import { debit, type Txn, type Wallet } from '../../economy/wallet.js';
import { nightEventWindow, type NightEvent } from './programme.js';
import { clockNightMinute } from './time.js';

export interface NightTicket {
  readonly eventId: string;
  readonly day: number;
  readonly paidMinor: number;
  readonly requestId: string;
}

/** Why a sale did not happen. The sentence comes from `NIGHT_LINES`. */
export type TicketRefusalCode =
  'door-only' | 'not-on-sale' | 'past' | 'sold-out' | 'holding' | 'short';

export interface TicketRefusal {
  readonly ok: false;
  readonly code: TicketRefusalCode;
  readonly reason: string;
  /** How many minor units the wallet is short, for `short`; zero otherwise. */
  readonly shortMinor: number;
}

export interface TicketSale {
  readonly ok: true;
  readonly wallet: Wallet;
  readonly tickets: readonly NightTicket[];
  readonly ticket: NightTicket;
  /** The ledger line, or undefined when this was a repeat of an earlier request. */
  readonly txn: Txn | undefined;
  /** True when the request id had already bought this ticket: nothing moved. */
  readonly repeat: boolean;
}

export type TicketResult = TicketSale | TicketRefusal;

function refuse(code: TicketRefusalCode, shortMinor = 0): TicketRefusal {
  const reason: Record<TicketRefusalCode, string> = {
    'door-only': NIGHT_LINES.doorOnly,
    'not-on-sale': NIGHT_LINES.notOnSale,
    past: NIGHT_LINES.past,
    'sold-out': NIGHT_LINES.soldOut,
    holding: NIGHT_LINES.holding,
    short: NIGHT_LINES.short,
  };
  return { ok: false, code, reason: reason[code], shortMinor };
}

/**
 * Tickets the city has bought before the player gets to them, at this
 * minute: a share of the allocation that climbs from the early share a
 * week out to the late share at the doors, faster on a headline night, and
 * never into the players' reserve.
 */
export function ticketsSoldToCity(event: NightEvent, clock: SimClock): number {
  if (event.entry.kind !== 'ticket') return 0;
  const minutesLeft = nightEventWindow(event).start - clockNightMinute(clock);
  const saleMinutes = NIGHT_TICKETS.onSaleDays * CLOCK.minutesPerDay;
  const left = Math.min(1, Math.max(0, minutesLeft / saleMinutes));
  const base =
    NIGHT_TICKETS.lateShare + (NIGHT_TICKETS.earlyShare - NIGHT_TICKETS.lateShare) * left;
  const share = Math.min(
    1 - NIGHT_TICKETS.playerReserve,
    base * (event.headline ? NIGHT_TICKETS.headlineBoost : 1),
  );
  return Math.floor(event.entry.allocation * share);
}

/** Tickets still on sale to players, given how many players already hold one. */
export function ticketsLeft(event: NightEvent, clock: SimClock, soldToPlayers: number): number {
  if (event.entry.kind !== 'ticket') return 0;
  return Math.max(0, event.entry.allocation - ticketsSoldToCity(event, clock) - soldToPlayers);
}

export interface BuyTicketInput {
  readonly wallet: Wallet;
  /** Every ticket this player holds, any night. */
  readonly tickets: readonly NightTicket[];
  readonly event: NightEvent;
  readonly clock: SimClock;
  readonly requestId: string;
  /** Tickets every player together already holds for this night. */
  readonly soldToPlayers: number;
}

export function buyTicket(input: BuyTicketInput): TicketResult {
  const { wallet, tickets, event, clock, requestId } = input;
  const earlier = tickets.find((ticket) => ticket.requestId === requestId);
  if (earlier !== undefined && earlier.eventId === event.id) {
    return { ok: true, wallet, tickets, ticket: earlier, txn: undefined, repeat: true };
  }
  if (event.entry.kind !== 'ticket') return refuse('door-only');
  const now = clockNightMinute(clock);
  const window = nightEventWindow(event);
  if (now >= window.end) return refuse('past');
  if (window.start - now > NIGHT_TICKETS.onSaleDays * CLOCK.minutesPerDay) {
    return refuse('not-on-sale');
  }
  const held = tickets.filter((ticket) => ticket.eventId === event.id).length;
  if (held >= NIGHT_TICKETS.perPlayer) return refuse('holding');
  if (ticketsLeft(event, clock, input.soldToPlayers) <= 0) return refuse('sold-out');
  const price = event.entry.priceMinor;
  if (wallet.balanceMinor < price) return refuse('short', price - wallet.balanceMinor);

  const venueName = nightVenueById(event.venueId)?.name ?? event.venueId;
  const paid = debit(wallet, price, 'spend', `Ticket, ${venueName}`, clock);
  if (!paid.ok) return refuse('short', price - wallet.balanceMinor);
  const ticket: NightTicket = { eventId: event.id, day: event.day, paidMinor: price, requestId };
  return {
    ok: true,
    wallet: paid.wallet,
    tickets: [...tickets, ticket],
    ticket,
    txn: paid.txn,
    repeat: false,
  };
}

/** Whether the player holds a ticket for this night. */
export function holdsTicket(tickets: readonly NightTicket[], eventId: string): boolean {
  return tickets.some((ticket) => ticket.eventId === eventId);
}
