/**
 * A seat on a flight: what it costs, buying it, checking in, and the pass.
 *
 * Integer arithmetic in minor units and basis points throughout, as the
 * cab fares do. Buying returns the charge and the ticket together; the
 * caller takes the money first and keeps the ticket only once the wallet
 * said yes, so a ticket never exists for a charge that did not happen.
 */

import { FLIGHTS, routeById, type CabinId, type CarrierId } from '@roomate/content';
import { nextInt, type RngState } from '../core/rng.js';
import { checkInOpen, type FlightDeparture } from './schedule.js';

const MINUTES_PER_DAY = 1440;

/** Basis points of a whole. */
const BP = 10_000;

const applyBp = (amount: number, bp: number): number => Math.round((amount * bp) / BP);

/** The day's fare for a cabin on a departure, before any extra. Null if the cabin is not flown. */
export function fareFor(
  departure: Pick<FlightDeparture, 'routeId' | 'carrier' | 'scheduledAt'>,
  cabin: CabinId,
  bookedAt: number,
): number | null {
  const route = routeById(departure.routeId);
  if (route === undefined) return null;
  const base =
    cabin === 'economy' && route.budget !== undefined && route.budget.carrier === departure.carrier
      ? route.budget.economyMinor
      : route.fares[cabin];
  if (base === undefined) return null;
  const daysAhead =
    Math.floor(departure.scheduledAt / MINUTES_PER_DAY) - Math.floor(bookedAt / MINUTES_PER_DAY);
  if (daysAhead <= 0) return applyBp(base, FLIGHTS.demandSameDayBp);
  if (daysAhead === 1) return applyBp(base, FLIGHTS.demandNextDayBp);
  return base;
}

/** The price of a hold bag with this carrier and cabin. */
export function holdBagFor(carrier: CarrierId, cabin: CabinId): number {
  if (carrier === 'bandit' && cabin !== 'economy') return 0;
  return carrier === 'hopscotch' ? FLIGHTS.holdBagHopscotchMinor : FLIGHTS.holdBagMinor;
}

export interface TicketLine {
  readonly id: 'fare' | 'walk-up' | 'hold-bag';
  readonly amountMinor: number;
}

/** A ticket, checked in, with its boarding pass. */
export interface Ticket {
  /** Six characters from the seeded generator. */
  readonly code: string;
  readonly flightId: string;
  readonly label: string;
  readonly toName: string;
  readonly cabin: CabinId;
  readonly seat: string;
  readonly gate: string;
  readonly group: 1 | 2 | 3 | 4;
  readonly departsAt: number;
  readonly boardsAt: number;
  readonly holdBag: boolean;
  readonly lines: readonly TicketLine[];
  readonly paidMinor: number;
  /** Through the pass gates and airside. */
  readonly cleared: boolean;
}

/** What the desk quotes for a walk-up ticket: every line, and the total. */
export function quoteWalkUp(
  departure: FlightDeparture,
  cabin: CabinId,
  holdBag: boolean,
  now: number,
): { readonly lines: readonly TicketLine[]; readonly totalMinor: number } | null {
  const day = fareFor(departure, cabin, now);
  if (day === null) return null;
  const lines: TicketLine[] = [
    { id: 'fare', amountMinor: day },
    { id: 'walk-up', amountMinor: applyBp(day, FLIGHTS.walkUpBp) - day },
  ];
  if (holdBag) lines.push({ id: 'hold-bag', amountMinor: holdBagFor(departure.carrier, cabin) });
  return { lines, totalMinor: lines.reduce((sum, line) => sum + line.amountMinor, 0) };
}

export type DeskRefusal = 'closed' | 'not-flown' | 'cannot-afford' | 'already-booked';

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Buy a seat at the desk and check in, in one go, as a walk-up passenger
 * does. Returns the charge with the ticket; nothing has happened until the
 * caller's wallet takes the charge.
 */
export function buyAtDesk(input: {
  readonly departure: FlightDeparture;
  readonly cabin: CabinId;
  readonly holdBag: boolean;
  readonly now: number;
  readonly purseMinor: number;
  readonly rng: RngState;
  readonly current: Ticket | null;
}):
  | {
      readonly ok: true;
      readonly ticket: Ticket;
      readonly chargeMinor: number;
      readonly rng: RngState;
    }
  | { readonly ok: false; readonly reason: DeskRefusal } {
  const { departure, cabin, holdBag, now } = input;
  if (input.current !== null && input.current.departsAt > now) {
    return { ok: false, reason: 'already-booked' };
  }
  if (!checkInOpen(departure, now)) return { ok: false, reason: 'closed' };
  const quote = quoteWalkUp(departure, cabin, holdBag, now);
  if (quote === null) return { ok: false, reason: 'not-flown' };
  if (quote.totalMinor > input.purseMinor) return { ok: false, reason: 'cannot-afford' };

  let rng = input.rng;
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    const roll = nextInt(rng, CODE_LETTERS.length);
    rng = roll.state;
    code += CODE_LETTERS[roll.value] ?? 'A';
  }
  const rowRoll = nextInt(rng, FLIGHTS.jetRows);
  rng = rowRoll.state;
  const letterRoll = nextInt(rng, 6);
  rng = letterRoll.state;
  const row =
    cabin === 'economy' ? 5 + (rowRoll.value % (FLIGHTS.jetRows - 4)) : 1 + (rowRoll.value % 4);
  const seat = `${row}${'ABCDEF'[letterRoll.value] ?? 'A'}`;
  /* Front rows board first, then the back of the cabin forward. */
  const group: Ticket['group'] = cabin !== 'economy' ? 1 : row >= 20 ? 2 : row >= 12 ? 3 : 4;

  return {
    ok: true,
    chargeMinor: quote.totalMinor,
    rng,
    ticket: {
      code,
      flightId: departure.flightId,
      label: departure.label,
      toName: departure.toName,
      cabin,
      seat,
      gate: departure.gate,
      group,
      departsAt: departure.departsAt,
      boardsAt: departure.departsAt - FLIGHTS.boardingOpensSimMinutes,
      holdBag,
      lines: quote.lines,
      paidMinor: quote.totalMinor,
      cleared: false,
    },
  };
}

export type GateRefusal = 'no-ticket' | 'departed';

/** Through the pass gates: the ticket is scanned and the holder is airside. */
export function passSecurity(
  ticket: Ticket | null,
  now: number,
):
  | { readonly ok: true; readonly ticket: Ticket }
  | { readonly ok: false; readonly reason: GateRefusal } {
  if (ticket === null) return { ok: false, reason: 'no-ticket' };
  if (now >= ticket.departsAt) return { ok: false, reason: 'departed' };
  return { ok: true, ticket: { ...ticket, cleared: true } };
}
