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
  TAILWAY_EXIT_GRACE_MINUTES,
  tailwayStop,
  type TailwayClass,
  type TailwayFareId,
} from '@roomate/content';
import { nextInt, type RngState } from '../../core/rng.js';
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
  readonly capReached: boolean;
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
    capReached: quote.capReached,
    issuedAt,
    expiresAt: Math.max(issuedAt + quote.validMinutes, quote.arrives + TAILWAY_EXIT_GRACE_MINUTES),
  };
  return { ok: true, wallet: paid.wallet, ticket, txn: paid.txn, rng: made.rng };
}
