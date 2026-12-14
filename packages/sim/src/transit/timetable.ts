/**
 * The Loop's timetable: when it leaves, from where, and how long it takes.
 *
 * A timetable the player can read is the difference between a cheap option
 * and a shrug. Everything here is a pure function of the route data in
 * `packages/content/src/transit/routes.ts` and a minute of day: the same
 * minute gives the same departures on every device, and nothing is rolled.
 *
 * Distances are district metres, times are sim minutes.
 */

import type { TransitRoute, TransitStop } from '@roomate/content';
import { minuteOfDay, withinWindow } from './fare.js';
import { tailwaySchedule } from './network/timetable.js';

export function stopIndexOf(route: TransitRoute, stopId: string): number {
  return route.stops.findIndex((stop) => stop.id === stopId);
}

function gap(from: TransitStop, to: TransitStop): number {
  return Math.hypot(to.x - from.x, to.z - from.z);
}

/** Metres from one stop to the next, the way the ring runs. */
export function legMetres(route: TransitRoute, fromIndex: number): number {
  const count = route.stops.length;
  if (count < 2) return 0;
  const from = route.stops[((fromIndex % count) + count) % count];
  const to = route.stops[(((fromIndex + 1) % count) + count) % count];
  if (from === undefined || to === undefined) return 0;
  return gap(from, to);
}

/** Metres from one stop to another, forwards around the ring. */
export function metresBetween(route: TransitRoute, fromIndex: number, toIndex: number): number {
  const count = route.stops.length;
  if (count < 2) return 0;
  const hops = (((toIndex - fromIndex) % count) + count) % count;
  let metres = 0;
  for (let step = 0; step < hops; step += 1) metres += legMetres(route, fromIndex + step);
  return metres;
}

/** How many kerbs a rider passes, themselves not counted. */
export function stopsBetween(route: TransitRoute, fromIndex: number, toIndex: number): number {
  const count = route.stops.length;
  if (count < 2) return 0;
  return (((toIndex - fromIndex) % count) + count) % count;
}

/**
 * Whole-minute arrive and depart offsets at every kerb, once round the ring
 * and back to the first. The same rule as the Tailway's timetable
 * (`./network/timetable.ts`), where the Loop is line `loop`, so the Kerb
 * screen and the station boards can never disagree about a minute.
 */
function loopSchedule(route: TransitRoute): readonly { arrive: number; depart: number }[] {
  const first = route.stops[0];
  if (first === undefined) return [];
  const ids = [...route.stops.map((stop) => stop.id), first.id];
  const metres = ids.map((_, i) => (i === 0 ? 0 : legMetres(route, i - 1)));
  return tailwaySchedule(
    { speedKph: route.speedKph, accelMinutes: 0, dwellMinutes: route.dwellMinutes },
    ids,
    metres,
  );
}

/** Sim minutes in the vehicle, including the kerbs it stands at on the way. */
export function rideMinutes(route: TransitRoute, fromIndex: number, toIndex: number): number {
  const hops = stopsBetween(route, fromIndex, toIndex);
  if (hops === 0) return 0;
  const count = route.stops.length;
  const times = loopSchedule(route);
  const from = ((fromIndex % count) + count) % count;
  const to = ((toIndex % count) + count) % count;
  const leaves = times[from]?.depart ?? 0;
  const lap = times[count]?.arrive ?? 0;
  const arrives = to > from ? (times[to]?.arrive ?? 0) : lap + (times[to]?.arrive ?? 0);
  return Math.max(1, arrives - leaves);
}

/** Whether the route is running at all at this minute. */
export function routeRunsAt(route: TransitRoute, minute: number): boolean {
  return withinWindow(route.firstMinute, route.lastMinute, minute);
}

/** One departure: the minute of day it leaves, and how long until then. */
export interface Departure {
  readonly minuteOfDay: number;
  readonly inMinutes: number;
}

/**
 * The next departures from one kerb.
 *
 * Vehicles leave the first stop every `headwayMinutes` from `firstMinute`,
 * so a departure from the nth kerb is that, plus the time it takes to get
 * there. Only departures inside the service window are listed: the last one
 * of the night is the last one, not a promise of a vehicle that never comes.
 */
export function departuresFrom(
  route: TransitRoute,
  stopIndex: number,
  minute: number,
  count = 3,
): readonly Departure[] {
  if (route.stops.length === 0 || route.headwayMinutes <= 0) return [];
  const kerbs = route.stops.length;
  const offset = loopSchedule(route)[((stopIndex % kerbs) + kerbs) % kerbs]?.depart ?? 0;
  const now = minuteOfDay(minute);
  const out: Departure[] = [];
  for (
    let leaves = route.firstMinute;
    leaves <= route.lastMinute && out.length < count;
    leaves += route.headwayMinutes
  ) {
    const atKerb = leaves + offset;
    if (atKerb < now) continue;
    out.push({ minuteOfDay: minuteOfDay(atKerb), inMinutes: atKerb - now });
  }
  return out;
}

/** Real seconds a player waits at the kerb for the next one, as sim minutes. */
export function waitMinutesAt(
  route: TransitRoute,
  stopIndex: number,
  minute: number,
): number | null {
  const next = departuresFrom(route, stopIndex, minute, 1)[0];
  return next === undefined ? null : next.inMinutes;
}

/**
 * A minute of day as a clock, 24-hour, zero-padded.
 *
 * No locale is named here: `packages/content/src/numbers.ts` owns the one
 * the game formats numbers with, and a timetable is digits and a colon in
 * every country we will ship in.
 */
export function clockAt(minute: number): string {
  const at = minuteOfDay(minute);
  const hours = Math.floor(at / 60);
  const minutes = at % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}
