/**
 * The Tailway's timetable on the sim clock.
 *
 * A line's trips leave its first stop every headway from its first to its
 * last departure (or at its fixed times), each direction separately: the
 * reverse direction starts its own day at the other end at the same times.
 * Running time between two stops is the track length at the line's speed
 * plus an allowance for pulling away and braking, unless the line overrides
 * it. Every arrival and departure is a **whole** sim minute, rounded up, so
 * a board, a ticket and a gate never disagree about a fraction.
 *
 * Minutes here are **absolute sim minutes**: day × 1440 + minute of day. A
 * trip that runs after midnight belongs to the service day it started on,
 * so a query just after midnight looks at the previous day's trips too.
 *
 * Pure. Nothing random, nothing read from a clock.
 */

import type { TailwayLine } from '@roomate/content';
import { tailwayTrack } from './geometry.js';

/** 0 runs the stops in their listed order, 1 runs them backwards. */
export type TailwayDirection = 0 | 1;

const DAY = 1440;

/** The directions a line runs: a ring runs one way only. */
export function tailwayDirections(line: TailwayLine): readonly TailwayDirection[] {
  return line.ring ? [0] : [0, 1];
}

/** Stop ids in the order a trip calls at them. A ring ends back at its first. */
export function tailwayStopOrder(
  line: TailwayLine,
  direction: TailwayDirection,
): readonly string[] {
  const first = line.stops[0];
  if (line.ring) return first === undefined ? [] : [...line.stops, first];
  return direction === 0 ? line.stops : [...line.stops].reverse();
}

/** Track distances (outbound sense) of each stop in the order a trip calls at them. */
export function tailwayStopDistances(
  line: TailwayLine,
  direction: TailwayDirection,
): readonly number[] {
  const { stopDistances } = tailwayTrack(line);
  return direction === 0 || line.ring ? stopDistances : [...stopDistances].reverse();
}

/** Departure minutes from the first stop, as minutes of the service day. */
export function tailwayServiceMinutes(line: TailwayLine): readonly number[] {
  if (line.fixedDepartures !== undefined) return line.fixedDepartures;
  const out: number[] = [];
  if (line.headwayMinutes <= 0) return out;
  for (let at = line.service.first; at <= line.service.last; at += line.headwayMinutes)
    out.push(at);
  return out;
}

/** The longest gap between two departures: the headway, or the widest fixed gap. */
export function tailwayLongestGap(line: TailwayLine): number {
  const minutes = tailwayServiceMinutes(line);
  let gap = line.headwayMinutes;
  for (let i = 1; i < minutes.length; i += 1) {
    gap = Math.max(gap, (minutes[i] ?? 0) - (minutes[i - 1] ?? 0));
  }
  return gap;
}

/** The timing a schedule needs: a Tailway line, or the Loop's legacy route. */
export interface TailwayTiming {
  readonly speedKph: number;
  readonly accelMinutes: number;
  readonly dwellMinutes: number;
  readonly runMinutes?: Readonly<Record<string, number>>;
}

/** Sim minutes rolling from one stop to the next, exact to a tenth. */
export function tailwayRunMinutes(
  timing: TailwayTiming,
  from: string,
  to: string,
  metres: number,
): number {
  const fixed = timing.runMinutes?.[`${from}>${to}`] ?? timing.runMinutes?.[`${to}>${from}`];
  if (fixed !== undefined) return fixed;
  const metresPerMinute = (timing.speedKph * 1000) / 60;
  return Math.ceil((metres / metresPerMinute + timing.accelMinutes) * 10) / 10;
}

/**
 * Whole-minute arrive and depart offsets for a run of stops, from the moment
 * the first one is left. The one rule every timetable in the game uses, the
 * Loop's own screen included, so no two of them can disagree.
 */
export function tailwaySchedule(
  timing: TailwayTiming,
  stopIds: readonly string[],
  metres: readonly number[],
): readonly { readonly arrive: number; readonly depart: number }[] {
  const out: { arrive: number; depart: number }[] = [];
  let leaves = 0;
  stopIds.forEach((stopId, index) => {
    if (index === 0) {
      out.push({ arrive: 0, depart: 0 });
      return;
    }
    const previous = stopIds[index - 1] ?? stopId;
    const arrive = Math.ceil(
      leaves + tailwayRunMinutes(timing, previous, stopId, metres[index] ?? 0),
    );
    const depart = index === stopIds.length - 1 ? arrive : Math.ceil(arrive + timing.dwellMinutes);
    out.push({ arrive, depart });
    leaves = depart;
  });
  return out;
}

/** How long a vehicle stands at its first and last stop with its doors open. */
export function tailwayLayoverMinutes(line: TailwayLine): number {
  return Math.max(1, Math.ceil(line.dwellMinutes));
}

/** One call: the stop, and the arrive and depart offsets from the trip's start. */
export interface TailwayCall {
  readonly stopId: string;
  readonly index: number;
  readonly arrive: number;
  readonly depart: number;
  /** Track distance in the outbound sense. */
  readonly distance: number;
}

const CALLS = new Map<string, readonly TailwayCall[]>();

/**
 * Every call of a trip, as whole-minute offsets from the moment it leaves its
 * first stop. Every trip of a line in one direction has the same shape.
 */
export function tailwayCalls(
  line: TailwayLine,
  direction: TailwayDirection,
): readonly TailwayCall[] {
  const key = `${line.id}:${direction}`;
  const known = CALLS.get(key);
  if (known !== undefined) return known;
  const order = tailwayStopOrder(line, direction);
  const distances = tailwayStopDistances(line, direction);
  const hops = distances.map((distance, i) => Math.abs(distance - (distances[i - 1] ?? distance)));
  const times = tailwaySchedule(line, order, hops);
  const calls: TailwayCall[] = order.map((stopId, index) => ({
    stopId,
    index,
    arrive: times[index]?.arrive ?? 0,
    depart: times[index]?.depart ?? 0,
    distance: distances[index] ?? 0,
  }));
  CALLS.set(key, calls);
  return calls;
}

/** One trip: which line, which way, which service day, and when it leaves. */
export interface TailwayTrip {
  readonly lineId: string;
  readonly direction: TailwayDirection;
  readonly serviceDay: number;
  /** Counted from the first of the service day, from zero. */
  readonly number: number;
  /** Absolute sim minute it leaves its first stop. */
  readonly starts: number;
  /** Whether it is the last of its service day in this direction. */
  readonly last: boolean;
}

/** Every trip of one service day, in one direction. */
export function tailwayTripsOf(
  line: TailwayLine,
  direction: TailwayDirection,
  serviceDay: number,
): readonly TailwayTrip[] {
  const minutes = tailwayServiceMinutes(line);
  return minutes.map((minute, number) => ({
    lineId: line.id,
    direction,
    serviceDay,
    number,
    starts: serviceDay * DAY + minute,
    last: number === minutes.length - 1,
  }));
}

/** The service day an absolute minute falls in, by the calendar. */
export function tailwayDayOf(minute: number): number {
  return Math.floor(minute / DAY);
}

/**
 * Trips whose call at `index` happens inside [from, to], in time order.
 * `at` picks the arrive or the depart offset.
 */
export function tailwayTripsCalling(
  line: TailwayLine,
  direction: TailwayDirection,
  index: number,
  from: number,
  to: number,
  at: 'arrive' | 'depart' = 'depart',
): readonly TailwayTrip[] {
  const call = tailwayCalls(line, direction)[index];
  if (call === undefined || to < from) return [];
  const offset = at === 'arrive' ? call.arrive : call.depart;
  const out: TailwayTrip[] = [];
  for (let day = tailwayDayOf(from) - 1; day <= tailwayDayOf(to); day += 1) {
    for (const trip of tailwayTripsOf(line, direction, day)) {
      const when = trip.starts + offset;
      if (when >= from && when <= to) out.push(trip);
    }
  }
  return out;
}
