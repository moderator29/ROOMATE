/**
 * What Riverside International's boards say at a sim minute: the departures
 * with their gates and the arrivals with their belts, each with a status
 * that moves through the flight's day on the clock.
 *
 * Read off the same timetable the desk sells and the airfield flies
 * (`schedule.ts`, `airfield.ts`), so a flight the board calls "Departed" is
 * the aircraft that has just pushed back, and "Landed" is the one on the
 * runway. Pure: every player reads the same boards.
 */

import {
  ARRIVALS_SHOW,
  BAGGAGE_BELTS,
  DEPARTURES_SHOW,
  FLIGHTS,
  PARTNER_DEPARTURES,
  airportById,
  partnerLabel,
  type AirlineId,
  type CarrierId,
} from '@roomate/content';
import { seedFromString } from '../core/rng.js';
import { flightsFrom, type FlightDeparture } from './schedule.js';

const MINUTES_PER_DAY = 1440;

export type DepartureBoardStatus =
  | 'on-time'
  | 'delayed'
  | 'check-in'
  | 'go-to-gate'
  | 'boarding'
  | 'final-call'
  | 'gate-closed'
  | 'departed';

export type ArrivalBoardStatus =
  'on-time' | 'delayed' | 'approach' | 'landed' | 'baggage' | 'arrived';

export interface DepartureBoardRow {
  readonly flightId: string;
  readonly label: string;
  readonly carrier: CarrierId;
  readonly toName: string;
  /** The timetable minute, and the minute it really goes. */
  readonly scheduledAt: number;
  readonly expectedAt: number;
  readonly gate: string;
  readonly status: DepartureBoardStatus;
}

export interface ArrivalBoardRow {
  readonly flightId: string;
  readonly label: string;
  readonly carrier: CarrierId;
  readonly fromName: string;
  readonly scheduledAt: number;
  readonly expectedAt: number;
  readonly belt: string;
  readonly status: ArrivalBoardStatus;
}

/** What one departure's row says at a minute. */
export function departureBoardStatus(
  flight: Pick<FlightDeparture, 'scheduledAt' | 'departsAt' | 'delayMinutes'>,
  now: number,
): DepartureBoardStatus {
  const until = flight.departsAt - now;
  if (until <= 0) return 'departed';
  if (until <= FLIGHTS.gateClosesSimMinutes) return 'gate-closed';
  if (until <= FLIGHTS.gateClosesSimMinutes + DEPARTURES_SHOW.finalCallFor) return 'final-call';
  if (until <= FLIGHTS.boardingOpensSimMinutes) return 'boarding';
  if (until <= FLIGHTS.boardingOpensSimMinutes + DEPARTURES_SHOW.goToGateFor) return 'go-to-gate';
  const delayKnown =
    flight.delayMinutes > 0 && flight.scheduledAt - now <= DEPARTURES_SHOW.delayKnownWithin;
  if (until <= FLIGHTS.checkInOpensSimMinutes) return delayKnown ? 'delayed' : 'check-in';
  return delayKnown ? 'delayed' : 'on-time';
}

/** What one arrival's row says at a minute. */
export function arrivalBoardStatus(flight: FlightDeparture, now: number): ArrivalBoardStatus {
  const since = now - flight.arrivesAt;
  if (since >= ARRIVALS_SHOW.bagsAfter + ARRIVALS_SHOW.bagsFor) return 'arrived';
  if (since >= ARRIVALS_SHOW.bagsAfter) return 'baggage';
  if (since >= 0) return 'landed';
  if (since >= -ARRIVALS_SHOW.approachFrom) return 'approach';
  const due = flight.arrivesAt - flight.delayMinutes;
  return flight.delayMinutes > 0 && due - now <= ARRIVALS_SHOW.delayKnownWithin
    ? 'delayed'
    : 'on-time';
}

function daysAround(now: number): number[] {
  const day = Math.floor(now / MINUTES_PER_DAY) + 1;
  return [day - 1, day, day + 1].filter((d) => d >= 1);
}

/**
 * The departures board: the flights still to go, soonest first, with the
 * ones that have just gone kept at the top for a few minutes.
 */
export function departuresBoard(
  now: number,
  seed: number = FLIGHTS.scheduleSeed,
  rows: number = FLIGHTS.boardRows,
): DepartureBoardRow[] {
  return daysAround(now)
    .flatMap((day) => flightsFrom('riverside-intl', day, seed))
    .filter(
      (f) =>
        f.departsAt > now - DEPARTURES_SHOW.keepDeparted &&
        f.scheduledAt < now + DEPARTURES_SHOW.horizon,
    )
    .sort((a, b) => a.scheduledAt - b.scheduledAt || a.flightId.localeCompare(b.flightId))
    .slice(0, rows)
    .map((f) => ({
      flightId: f.flightId,
      label: f.label,
      carrier: f.carrier,
      toName: f.toName,
      scheduledAt: f.scheduledAt,
      expectedAt: f.departsAt,
      gate: f.gate,
      status: departureBoardStatus(f, now),
    }));
}

/** Every arrival into Riverside on the days around a minute, in landing order. */
function arrivalsAround(now: number, seed: number): FlightDeparture[] {
  return daysAround(now)
    .flatMap((day) => [
      ...flightsFrom('saltmere-coast', day, seed),
      ...flightsFrom('whitepine', day, seed),
    ])
    .filter((f) => f.to === 'riverside-intl')
    .sort((a, b) => a.arrivesAt - b.arrivesAt || a.flightId.localeCompare(b.flightId));
}

/** The belt an arrival's bags come out on: fixed by the flight, the same on every board. */
export function beltFor(flightId: string): string {
  return BAGGAGE_BELTS[seedFromString(flightId) % BAGGAGE_BELTS.length] ?? '1';
}

/** The arrivals board: who is landing next, and whose bags are coming out where. */
export function arrivalsBoard(
  now: number,
  seed: number = FLIGHTS.scheduleSeed,
  rows: number = FLIGHTS.boardRows,
): ArrivalBoardRow[] {
  return arrivalsAround(now, seed)
    .filter(
      (f) => f.arrivesAt > now - ARRIVALS_SHOW.keepFor && f.arrivesAt < now + ARRIVALS_SHOW.horizon,
    )
    .slice(0, rows)
    .map((f) => ({
      flightId: f.flightId,
      label: f.label,
      carrier: f.carrier,
      fromName: airportById(f.from)?.boardName ?? f.from,
      scheduledAt: f.scheduledAt + (f.arrivesAt - f.departsAt),
      expectedAt: f.arrivesAt,
      belt: beltFor(f.flightId),
      status: arrivalBoardStatus(f, now),
    }));
}

/** The next departure from a gate that has not yet gone, or the one that just has. */
export function gateBoard(
  gate: string,
  now: number,
  seed: number = FLIGHTS.scheduleSeed,
): DepartureBoardRow | null {
  return departuresBoard(now, seed, 64).find((row) => row.gate === gate) ?? null;
}

/** A partner airline's row: on the board between ROOMATE's flights, never sold, never delayed. */
export interface PartnerBoardRow {
  readonly flightId: string;
  readonly label: string;
  readonly airline: AirlineId;
  readonly toName: string;
  readonly scheduledAt: number;
  readonly gate: string;
  readonly status: DepartureBoardStatus;
}

/**
 * The partner airlines' departures on the board at a minute: the same
 * window and the same status steps as ROOMATE's, on time every day.
 */
export function partnerDeparturesBoard(
  now: number,
  rows: number = FLIGHTS.boardRows,
): PartnerBoardRow[] {
  return daysAround(now)
    .flatMap((day) =>
      PARTNER_DEPARTURES.map((flight) => {
        const scheduledAt = (day - 1) * MINUTES_PER_DAY + flight.at;
        return {
          flightId: `partner-${flight.airline}-${flight.number}-d${day}`,
          label: partnerLabel(flight),
          airline: flight.airline,
          toName: flight.to,
          scheduledAt,
          gate: flight.gate,
          status: departureBoardStatus(
            { scheduledAt, departsAt: scheduledAt, delayMinutes: 0 },
            now,
          ),
        };
      }),
    )
    .filter(
      (f) =>
        f.scheduledAt > now - DEPARTURES_SHOW.keepDeparted &&
        f.scheduledAt < now + DEPARTURES_SHOW.horizon,
    )
    .sort((a, b) => a.scheduledAt - b.scheduledAt || a.flightId.localeCompare(b.flightId))
    .slice(0, rows);
}
