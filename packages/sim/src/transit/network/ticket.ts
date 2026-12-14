/**
 * Tickets: a quote first, then the Jar's debit, then the ticket.
 *
 * Nothing is issued and nothing is announced until `debit` has succeeded. A
 * refusal changes nothing: the wallet comes back as it went in. A journey
 * made free by the day cap issues its ticket without touching the Jar.
 * The quote is computed here from the timetable, the fare table and today's
 * spend; a price carried on a client message is never read.
 */

import {
  RAIL_COPY,
  TAILWAY_EXIT_GRACE_MINUTES,
  tailwayStop,
  type RailCopyKey,
  type TailwayClass,
  type TailwayFareId,
} from '@roomate/content';
import { createRng, nextInt, seedFromString, type RngState } from '../../core/rng.js';
import { debit, type Txn, type Wallet, type WalletClock } from '../../economy/wallet.js';
import { tailwayFareForRides, type TailwayFareOptions, type TailwayRide } from './fares.js';
import { tailwayRouteBetween } from './planner.js';

export type TailwayQuoteRefusal =
  'unknown-stop' | 'same-stop' | 'listed' | 'no-route' | 'first-not-sold';

export interface TailwayTicketQuote {
  readonly fromStop: string;
  readonly toStop: string;
  readonly cls: TailwayClass;
  /** Absolute sim minute the quote was made at. */
  readonly minute: number;
  readonly rides: readonly TailwayRide[];
  readonly products: readonly TailwayFareId[];
  readonly grossMinor: number;
  readonly capReliefMinor: number;
  /** What the Jar will lose. The only amount a purchase debits. */
  readonly fareMinor: number;
  /** The part of the fare that counts towards today's cap. */
  readonly cappedMinor: number;
  readonly capReached: boolean;
  readonly validMinutes: number;
  /** The planned journey's first departure and final arrival. */
  readonly departs: number;
  readonly arrives: number;
}

export type TailwayQuoteResult =
  | { readonly ok: true; readonly quote: TailwayTicketQuote }
  | { readonly ok: false; readonly reason: TailwayQuoteRefusal };

/** A price for a ticket from one stop to another, by the next journey the network can carry. */
export function quoteTailwayTicket(
  fromStop: string,
  toStop: string,
  minute: number,
  options: TailwayFareOptions = {},
): TailwayQuoteResult {
  const from = tailwayStop(fromStop);
  const to = tailwayStop(toStop);
  if (from === undefined || to === undefined) return { ok: false, reason: 'unknown-stop' };
  if (from.id === to.id) return { ok: false, reason: 'same-stop' };
  if (from.status !== 'open' || to.status !== 'open') return { ok: false, reason: 'listed' };
  const rides = tailwayRouteBetween(fromStop, toStop, minute);
  const first = rides?.[0];
  const final = rides?.[rides.length - 1];
  if (rides === null || first === undefined || final === undefined) {
    return { ok: false, reason: 'no-route' };
  }
  const cls = options.cls ?? 'standard';
  const total = tailwayFareForRides(rides, options);
  const products = total.items.map((it) => it.fare);
  if (cls === 'first' && !products.includes('express')) {
    return { ok: false, reason: 'first-not-sold' };
  }
  return {
    ok: true,
    quote: {
      fromStop,
      toStop,
      cls,
      minute,
      rides,
      products,
      grossMinor: total.grossMinor,
      capReliefMinor: total.capReliefMinor,
      fareMinor: total.fareMinor,
      cappedMinor: total.cappedMinor,
      capReached: total.capReached,
      validMinutes: total.validMinutes,
      departs: first.departs,
      arrives: final.arrives,
    },
  };
}

export interface TailwayTicket {
  /** Shown in Papers and read by the gates. From the seeded generator. */
  readonly code: string;
  readonly fromStop: string;
  readonly toStop: string;
  readonly cls: TailwayClass;
  readonly products: readonly TailwayFareId[];
  readonly priceMinor: number;
  /** The part of the price that counted towards the day cap. */
  readonly cappedMinor: number;
  readonly capReached: boolean;
  /** The press that bought it: a repeat of it buys nothing more. */
  readonly requestId: string;
  /** Absolute sim minutes. */
  readonly issuedAt: number;
  readonly expiresAt: number;
}

export type TailwayPurchase =
  | {
      readonly ok: true;
      readonly wallet: Wallet;
      readonly ticket: TailwayTicket;
      /** The Jar's line, or null when the day cap made the journey free. */
      readonly txn: Txn | null;
      readonly rng: RngState;
    }
  | { readonly ok: false; readonly reason: string };

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;

/** A ticket code from the seeded generator: `TW-` and six unambiguous characters. */
function ticketCode(rng: RngState): { code: string; rng: RngState } {
  let state = rng;
  let code = 'TW-';
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    const roll = nextInt(state, CODE_ALPHABET.length);
    state = roll.state;
    code += CODE_ALPHABET[roll.value] ?? 'X';
  }
  return { code, rng: state };
}

/** Buys a quoted ticket: debits the Jar first, and issues the ticket only if that succeeded. */
export function buyTailwayTicket(
  wallet: Wallet,
  quote: TailwayTicketQuote,
  rng: RngState,
  clock: WalletClock,
  requestId = '',
): TailwayPurchase {
  const fromName = tailwayStop(quote.fromStop)?.name ?? quote.fromStop;
  const toName = tailwayStop(quote.toStop)?.name ?? quote.toStop;
  let paid: { wallet: Wallet; txn: Txn | null } = { wallet, txn: null };
  if (quote.fareMinor > 0) {
    const result = debit(
      wallet,
      quote.fareMinor,
      'spend',
      `Ticket, ${fromName} to ${toName}`,
      clock,
    );
    if (!result.ok) return { ok: false, reason: result.reason };
    paid = { wallet: result.wallet, txn: result.txn };
  }
  const issuedAt = clock.day * 1440 + clock.minuteOfDay;
  const made = ticketCode(rng);
  const ticket: TailwayTicket = {
    code: made.code,
    fromStop: quote.fromStop,
    toStop: quote.toStop,
    cls: quote.cls,
    products: quote.products,
    priceMinor: quote.fareMinor,
    cappedMinor: quote.cappedMinor,
    capReached: quote.capReached,
    requestId,
    issuedAt,
    expiresAt: Math.max(issuedAt + quote.validMinutes, quote.arrives + TAILWAY_EXIT_GRACE_MINUTES),
  };
  return { ok: true, wallet: paid.wallet, ticket, txn: paid.txn, rng: made.rng };
}

/** Why a sale did not happen. `short`: the Jar cannot cover the fare. */
export type TailwaySaleRefusal = TailwayQuoteRefusal | 'short';

/** The line each refusal shows, from `RAIL_COPY`. */
const SALE_LINES: Readonly<Record<TailwaySaleRefusal, RailCopyKey>> = {
  'unknown-stop': 'refuse.noRoute',
  'same-stop': 'refuse.sameStop',
  listed: 'refuse.listed',
  'no-route': 'refuse.noRoute',
  'first-not-sold': 'refuse.firstNotSold',
  short: 'refuse.short',
};

export interface TailwaySaleInput {
  readonly wallet: Wallet;
  /** The tickets this player already holds: today's spend and repeats are read from them. */
  readonly tickets: readonly TailwayTicket[];
  readonly fromStop: string;
  readonly toStop: string;
  readonly cls?: TailwayClass;
  readonly clock: WalletClock;
  /** This press's own id: the same id twice buys one ticket. */
  readonly requestId: string;
}

export type TailwaySale =
  | {
      readonly ok: true;
      /** True when this press had already bought: nothing moved this time. */
      readonly repeat: boolean;
      readonly wallet: Wallet;
      readonly tickets: readonly TailwayTicket[];
      readonly ticket: TailwayTicket;
      readonly txn: Txn | null;
    }
  | {
      readonly ok: false;
      readonly code: TailwaySaleRefusal;
      readonly reason: string;
      /** How much more the Jar needs, for `short`. */
      readonly shortMinor: number;
    };

/** Capped fares already paid on the clock's day, from the tickets held. */
export function tailwaySpentToday(tickets: readonly TailwayTicket[], day: number): number {
  return tickets
    .filter((ticket) => Math.floor(ticket.issuedAt / 1440) === day)
    .reduce((sum, ticket) => sum + ticket.cappedMinor, 0);
}

/**
 * Sell one ticket, decided from the timetable, the fare table and the
 * tickets already held: the one call the server and the offline client
 * both make. Nothing from a client carries a price. A repeat request id
 * returns the first sale and moves nothing; the ticket code is drawn from
 * the request id, so both sides make the same one.
 */
export function sellTailwayTicket(input: TailwaySaleInput): TailwaySale {
  const earlier = input.tickets.find((ticket) => ticket.requestId === input.requestId);
  if (earlier !== undefined) {
    return { ok: true, repeat: true, wallet: input.wallet, tickets: input.tickets, ticket: earlier, txn: null };
  }
  const minute = input.clock.day * 1440 + input.clock.minuteOfDay;
  const quoted = quoteTailwayTicket(input.fromStop, input.toStop, minute, {
    cls: input.cls ?? 'standard',
    spentTodayMinor: tailwaySpentToday(input.tickets, input.clock.day),
  });
  if (!quoted.ok) {
    return { ok: false, code: quoted.reason, reason: RAIL_COPY[SALE_LINES[quoted.reason]], shortMinor: 0 };
  }
  if (input.wallet.balanceMinor < quoted.quote.fareMinor) {
    return {
      ok: false,
      code: 'short',
      reason: RAIL_COPY[SALE_LINES.short],
      shortMinor: quoted.quote.fareMinor - input.wallet.balanceMinor,
    };
  }
  const bought = buyTailwayTicket(
    input.wallet,
    quoted.quote,
    createRng(seedFromString(input.requestId)),
    input.clock,
    input.requestId,
  );
  if (!bought.ok) {
    return { ok: false, code: 'short', reason: bought.reason, shortMinor: 0 };
  }
  return {
    ok: true,
    repeat: false,
    wallet: bought.wallet,
    tickets: [...input.tickets, bought.ticket],
    ticket: bought.ticket,
    txn: bought.txn,
  };
}
