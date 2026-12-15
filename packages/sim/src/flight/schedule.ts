/**
 * The day's departures, and what each one is doing at a given minute.
 *
 * Pure: the schedule is drawn from the seed and the sim day, never from the
 * wall clock, so every player and the server read the same board. Rules and
 * numbers are `packages/content/src/flight/routes.ts` (`docs/design/AIRPORT.md`).
 */

import {
  FLIGHTS,
  ROUTES,
  airportById,
  carrierById,
  type AirportId,
  type CarrierId,
  type RouteDef,
} from '@roomate/content';
import { createRng, nextInt, seedFromString } from '../core/rng.js';

const MINUTES_PER_DAY = 1440;

/** One departure on one sim day. */
export interface FlightDeparture {
  /** Route, day and departure index: the same flight on every client. */
  readonly flightId: string;
  readonly routeId: string;
  readonly carrier: CarrierId;
  /** The carrier's full name and a number: "Bandit Air 214". Never a two-letter code. */
  readonly label: string;
  readonly from: AirportId;
  readonly to: AirportId;
  /** Where it is going, as the board says it. */
  readonly toName: string;
  /** Sim minutes since day one began, as `simMinute` counts them. */
  readonly scheduledAt: number;
  /** Seeded, 0 to `FLIGHTS.delayMaxSimMinutes`. */
  readonly delayMinutes: number;
  readonly departsAt: number;
  readonly arrivesAt: number;
  readonly gate: string;
}

export type DepartureStatus = 'scheduled' | 'check-in' | 'boarding' | 'closed' | 'departed';

/** Which carrier flies a route's departure: they take it in turns. */
function carrierFor(route: RouteDef, index: number, day: number): CarrierId {
  const carriers = route.carriers;
  return carriers[(index + day) % carriers.length] ?? carriers[0] ?? 'bandit';
}

/** Every departure from an airport on a sim day, in time order. */
export function flightsFrom(airport: AirportId, day: number, seed: number): FlightDeparture[] {
  const gates = airportById(airport)?.gates ?? ['1'];
  const out: FlightDeparture[] = [];
  for (const route of ROUTES) {
    if (route.from !== airport) continue;
    route.departures.forEach((minute, index) => {
      const carrier = carrierFor(route, index, day);
      const flightId = `${route.id}-d${day}-${index}`;
      let rng = createRng(seed ^ seedFromString(flightId));
      const delayed = nextInt(rng, FLIGHTS.delayOneIn);
      rng = delayed.state;
      const delay = nextInt(rng, FLIGHTS.delayMaxSimMinutes + 1);
      const delayMinutes = delayed.value === 0 ? Math.max(5, delay.value) : 0;
      const scheduledAt = (day - 1) * MINUTES_PER_DAY + minute;
      const number = (carrierById(carrier)?.numberBase ?? 100) + ROUTES.indexOf(route) * 10 + index;
      out.push({
        flightId,
        routeId: route.id,
        carrier,
        label: `${carrierById(carrier)?.name ?? carrier} ${number}`,
        from: route.from,
        to: route.to,
        toName: airportById(route.to)?.boardName ?? route.to,
        scheduledAt,
        delayMinutes,
        departsAt: scheduledAt + delayMinutes,
        arrivesAt: scheduledAt + delayMinutes + route.simMinutes,
        gate: '',
      });
    });
  }
  out.sort((a, b) => a.scheduledAt - b.scheduledAt || a.flightId.localeCompare(b.flightId));
  /*
   * Gates in turn, through the day: a gate is not handed out again until the
   * flight before it at that gate has gone, so no two departures share a gate
   * at the same time. Of the free gates, the one free longest is used, so
   * every gate has its aircraft through the day rather than one doing all
   * the work while the other's window stays empty.
   */
  const freeAt = new Map<string, number>();
  return out.map((departure) => {
    const opens = departure.departsAt - FLIGHTS.boardingOpensSimMinutes;
    const free = gates
      .filter((g) => (freeAt.get(g) ?? -Infinity) <= opens)
      .sort((a, b) => (freeAt.get(a) ?? -Infinity) - (freeAt.get(b) ?? -Infinity));
    const gate = free[0] ?? gates[out.indexOf(departure) % gates.length] ?? '1';
    freeAt.set(gate, departure.departsAt);
    return { ...departure, gate };
  });
}

/** What a departure is doing at a sim minute: what the board says beside it. */
export function departureStatus(departure: FlightDeparture, now: number): DepartureStatus {
  const until = departure.departsAt - now;
  if (until <= 0) return 'departed';
  if (until <= FLIGHTS.gateClosesSimMinutes) return 'closed';
  if (until <= FLIGHTS.boardingOpensSimMinutes) return 'boarding';
  if (until <= FLIGHTS.checkInOpensSimMinutes) return 'check-in';
  return 'scheduled';
}

/** Whether the desk can still check a passenger in for this departure. */
export function checkInOpen(departure: FlightDeparture, now: number): boolean {
  const until = departure.departsAt - now;
  return until <= FLIGHTS.checkInOpensSimMinutes && until > FLIGHTS.checkInClosesSimMinutes;
}

/**
 * The board: the next departures that have not yet gone, today's and then
 * tomorrow's, as many as a board shows.
 */
export function boardAt(airport: AirportId, now: number, seed: number): FlightDeparture[] {
  const day = Math.floor(now / MINUTES_PER_DAY) + 1;
  return [...flightsFrom(airport, day, seed), ...flightsFrom(airport, day + 1, seed)]
    .filter((departure) => departure.departsAt > now)
    .slice(0, FLIGHTS.boardRows);
}
