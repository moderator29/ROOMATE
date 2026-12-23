/**
 * A seat on a flight: what it costs, buying it, checking in, and the pass.
 *
 * Integer arithmetic in minor units and basis points throughout, as the
 * cab fares do. Buying returns the charge and the ticket together; the
 * caller takes the money first and keeps the ticket only once the wallet
 * said yes, so a ticket never exists for a charge that did not happen.
 */

import { FLIGHTS, LANDING_PLACES, routeById, type CabinId, type CarrierId } from '@roomate/content';
import { nextInt, type RngState } from '../core/rng.js';
import { checkInOpen, flightsFrom, type FlightDeparture } from './schedule.js';
import { freeSeats, parseSeat, seatInCabin, takenSeats } from './seats.js';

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

/** Every line a ticket's price can have, each at most once. */
export const TICKET_LINE_IDS = ['fare', 'walk-up', 'hold-bag', 'seat', 'change'] as const;

export interface TicketLine {
  readonly id: (typeof TICKET_LINE_IDS)[number];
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
  readonly holdBag: boolean;
  readonly lines: readonly TicketLine[];
  readonly paidMinor: number;
  /** Through the pass gates and airside. */
  readonly cleared: boolean;
  /** A hold bag handed over at the desk and tagged onto the belt. */
  readonly bagDropped: boolean;
  /** Through the gate and on the aircraft. */
  readonly boarded: boolean;
}

/** What the desk quotes for a walk-up ticket: every line, and the total. */
export function quoteWalkUp(
  departure: FlightDeparture,
  cabin: CabinId,
  holdBag: boolean,
  now: number,
  chosenSeat = false,
): { readonly lines: readonly TicketLine[]; readonly totalMinor: number } | null {
  const day = fareFor(departure, cabin, now);
  if (day === null) return null;
  const lines: TicketLine[] = [
    { id: 'fare', amountMinor: day },
    { id: 'walk-up', amountMinor: applyBp(day, FLIGHTS.walkUpBp) - day },
  ];
  if (holdBag) lines.push({ id: 'hold-bag', amountMinor: holdBagFor(departure.carrier, cabin) });
  if (chosenSeat) lines.push({ id: 'seat', amountMinor: FLIGHTS.seatChoiceMinor });
  return { lines, totalMinor: lines.reduce((sum, line) => sum + line.amountMinor, 0) };
}

export type DeskRefusal =
  'closed' | 'not-flown' | 'not-sold' | 'cannot-afford' | 'already-booked' | 'seat-taken' | 'full';

/** Whether the desk sells this flight: only one that lands somewhere the player can be. */
export function soldAtDesk(departure: Pick<FlightDeparture, 'to'>): boolean {
  return LANDING_PLACES.includes(departure.to);
}

/** The desk's list: the next flights from home it sells, soonest first. */
export function deskDepartures(now: number, seed: number): FlightDeparture[] {
  const day = Math.floor(now / MINUTES_PER_DAY) + 1;
  return [
    ...flightsFrom('riverside-intl', day, seed),
    ...flightsFrom('riverside-intl', day + 1, seed),
  ]
    .filter((departure) => departure.departsAt > now && soldAtDesk(departure))
    .slice(0, FLIGHTS.boardRows);
}

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Six characters for a new pass. */
function printCode(from: RngState): { readonly code: string; readonly rng: RngState } {
  let rng = from;
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    const roll = nextInt(rng, CODE_LETTERS.length);
    rng = roll.state;
    code += CODE_LETTERS[roll.value] ?? 'A';
  }
  return { code, rng };
}

/** Front rows board first, then the back of the cabin forward. */
function groupFor(cabin: CabinId, seat: string): Ticket['group'] {
  const row = parseSeat(seat)?.row ?? 1;
  return cabin !== 'economy' ? 1 : row >= 20 ? 2 : row >= 12 ? 3 : 4;
}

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
  /** A seat picked off the map, for the seat fee; null lets the desk choose. */
  readonly seat?: string | null;
  /** The world's flight seed, which says who else is on board. */
  readonly seed: number;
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
  if (!soldAtDesk(departure)) return { ok: false, reason: 'not-sold' };
  if (!checkInOpen(departure, now)) return { ok: false, reason: 'closed' };
  const chosen = input.seat ?? null;
  const quote = quoteWalkUp(departure, cabin, holdBag, now, chosen !== null);
  if (quote === null) return { ok: false, reason: 'not-flown' };
  if (
    chosen !== null &&
    (!seatInCabin(chosen, cabin) || takenSeats(departure.flightId, input.seed).has(chosen))
  ) {
    return { ok: false, reason: 'seat-taken' };
  }
  const free = freeSeats(departure.flightId, input.seed, cabin);
  if (free.length === 0) return { ok: false, reason: 'full' };
  if (quote.totalMinor > input.purseMinor) return { ok: false, reason: 'cannot-afford' };

  const printed = printCode(input.rng);
  const { code } = printed;
  let { rng } = printed;
  let seat = chosen;
  if (seat === null) {
    const seatRoll = nextInt(rng, free.length);
    rng = seatRoll.state;
    /* `free` is not empty (checked above), so the roll always lands on one. */
    seat = free[seatRoll.value] ?? free[0] ?? '1A';
  }
  const group = groupFor(cabin, seat);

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
      holdBag,
      lines: quote.lines,
      paidMinor: quote.totalMinor,
      cleared: false,
      bagDropped: false,
      boarded: false,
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

export type BagRefusal = 'no-ticket' | 'no-hold-bag' | 'already-dropped' | 'closed';

/** Hand the hold bag over at the desk: only a ticket with one, while check-in is open. */
export function dropBag(
  ticket: Ticket | null,
  now: number,
):
  | { readonly ok: true; readonly ticket: Ticket }
  | { readonly ok: false; readonly reason: BagRefusal } {
  if (ticket === null) return { ok: false, reason: 'no-ticket' };
  if (!ticket.holdBag) return { ok: false, reason: 'no-hold-bag' };
  if (ticket.bagDropped) return { ok: false, reason: 'already-dropped' };
  if (ticket.departsAt - now <= FLIGHTS.checkInClosesSimMinutes)
    return { ok: false, reason: 'closed' };
  return { ok: true, ticket: { ...ticket, bagDropped: true } };
}

/** When the gate calls this ticket's group: group 1 at boarding, then one every few minutes. */
export function groupCalledAt(ticket: Pick<Ticket, 'departsAt' | 'group'>): number {
  const opens = ticket.departsAt - FLIGHTS.boardingOpensSimMinutes;
  return opens + (ticket.group - 1) * FLIGHTS.groupCallSimMinutes;
}

export type BoardRefusal =
  | 'no-ticket'
  | 'not-cleared'
  | 'bag-not-dropped'
  | 'not-called'
  | 'gate-closed'
  | 'wrong-gate'
  | 'already-boarded';

/**
 * Through the gate: cleared security, the bag (if any) on the belt, the
 * group called, and the gate not yet closed. A missed gate is never a lost
 * fare without a way on: the desk sells the next flight.
 */
export function boardFlight(
  ticket: Ticket | null,
  now: number,
  /** The gate whose desk the pass is handed to. */
  atGate: string,
):
  | { readonly ok: true; readonly ticket: Ticket }
  | { readonly ok: false; readonly reason: BoardRefusal } {
  if (ticket === null) return { ok: false, reason: 'no-ticket' };
  if (ticket.boarded) return { ok: false, reason: 'already-boarded' };
  if (ticket.gate !== atGate) return { ok: false, reason: 'wrong-gate' };
  if (!ticket.cleared) return { ok: false, reason: 'not-cleared' };
  if (ticket.holdBag && !ticket.bagDropped) return { ok: false, reason: 'bag-not-dropped' };
  if (ticket.departsAt - now <= FLIGHTS.gateClosesSimMinutes)
    return { ok: false, reason: 'gate-closed' };
  if (now < groupCalledAt(ticket)) return { ok: false, reason: 'not-called' };
  return { ok: true, ticket: { ...ticket, boarded: true } };
}

/** Whether this ticket's gate shut without its holder: the flight is missed, gone or not. */
export function missedFlight(ticket: Pick<Ticket, 'boarded' | 'departsAt'>, now: number): boolean {
  return !ticket.boarded && ticket.departsAt - now <= FLIGHTS.gateClosesSimMinutes;
}

/**
 * Whether this ticket is for a day the desk could not have sold it on: more
 * than two days ahead, when it sells today and tomorrow. That happens only
 * when the clock itself started over, so it is nobody's fault and moves free.
 */
export function strandedTicket(
  ticket: Pick<Ticket, 'boarded' | 'departsAt'>,
  now: number,
): boolean {
  return !ticket.boarded && ticket.departsAt - now > 2 * MINUTES_PER_DAY;
}

/** What moving this ticket costs now, or null when there is nothing to move. */
export function moveFee(ticket: Pick<Ticket, 'boarded' | 'departsAt'>, now: number): number | null {
  if (strandedTicket(ticket, now)) return 0;
  return missedFlight(ticket, now) ? FLIGHTS.changeFeeMinor : null;
}

/**
 * The flight a missed ticket moves to: the next one to the same place, today
 * or tomorrow, whose check-in has not closed and which has a seat in the same
 * cabin. Null when there is none yet.
 */
export function nextFlightFor(ticket: Ticket, now: number, seed: number): FlightDeparture | null {
  return (
    deskDepartures(now, seed).find(
      (departure) =>
        departure.toName === ticket.toName &&
        departure.flightId !== ticket.flightId &&
        departure.departsAt - now > FLIGHTS.checkInClosesSimMinutes &&
        fareFor(departure, ticket.cabin, now) !== null &&
        freeSeats(departure.flightId, seed, ticket.cabin).length > 0,
    ) ?? null
  );
}

export type MoveRefusal = 'no-ticket' | 'not-missed' | 'no-next' | 'cannot-afford';

/**
 * Move a missed ticket to the next flight for the change fee.
 *
 * The answer is a new ticket in the old one's place, with a new code: the old
 * one can then neither board nor be moved. What was paid stays paid, the fee
 * is a line of its own, and a bag already on the belt goes with him. He keeps
 * his seat if nobody has it on the new flight. As with buying, nothing has
 * happened until the caller's wallet takes the charge.
 */
export function moveTicket(input: {
  readonly ticket: Ticket | null;
  readonly now: number;
  readonly purseMinor: number;
  readonly rng: RngState;
  readonly seed: number;
}):
  | {
      readonly ok: true;
      readonly ticket: Ticket;
      readonly chargeMinor: number;
      readonly rng: RngState;
    }
  | { readonly ok: false; readonly reason: MoveRefusal } {
  const { ticket, now, seed } = input;
  if (ticket === null) return { ok: false, reason: 'no-ticket' };
  const fee = moveFee(ticket, now);
  if (fee === null) return { ok: false, reason: 'not-missed' };
  const next = nextFlightFor(ticket, now, seed);
  if (next === null) return { ok: false, reason: 'no-next' };
  if (fee > input.purseMinor) return { ok: false, reason: 'cannot-afford' };

  const printed = printCode(input.rng);
  let { rng } = printed;
  const free = freeSeats(next.flightId, seed, ticket.cabin);
  let { seat } = ticket;
  if (!free.includes(seat)) {
    const roll = nextInt(rng, free.length);
    rng = roll.state;
    seat = free[roll.value] ?? free[0] ?? seat;
  }
  /* One line for the fee however often he is late, so the pass never runs out of room. */
  const feesBefore = ticket.lines.find((line) => line.id === 'change')?.amountMinor ?? 0;
  return {
    ok: true,
    chargeMinor: fee,
    rng,
    ticket: {
      ...ticket,
      code: printed.code,
      flightId: next.flightId,
      label: next.label,
      seat,
      gate: next.gate,
      group: groupFor(ticket.cabin, seat),
      departsAt: next.departsAt,
      lines: [
        ...ticket.lines.filter((line) => line.id !== 'change'),
        ...(feesBefore + fee === 0
          ? []
          : [{ id: 'change' as const, amountMinor: feesBefore + fee }]),
      ],
      paidMinor: ticket.paidMinor + fee,
      cleared: false,
      boarded: false,
    },
  };
}
