/**
 * Every call at one stop in a window: arrivals and departures, every line,
 * both directions. The per-stop timetable read a new station (Lane 37's
 * seafront station) or any screen uses when the departure board is not the
 * right shape: an arrivals board, a "next train through" sign, a crossing.
 */

import { TAILWAY_LINES } from '@roomate/content';
import {
  tailwayCalls,
  tailwayDayOf,
  tailwayDirections,
  tailwayTripsOf,
  type TailwayDirection,
} from './timetable.js';

export interface TailwayStopCall {
  readonly lineId: string;
  readonly direction: TailwayDirection;
  readonly serviceDay: number;
  readonly trip: number;
  /** Absolute sim minutes. At a first stop `arrives` equals `departs`. */
  readonly arrives: number;
  readonly departs: number;
  /** First or last stop of the trip: nobody gets on, or nobody stays on. */
  readonly origin: boolean;
  readonly terminus: boolean;
}

/** Every call at a stop whose arrival or departure falls inside [from, to], in time order. */
export function tailwayCallsAt(
  stopId: string,
  from: number,
  to: number,
): readonly TailwayStopCall[] {
  const out: TailwayStopCall[] = [];
  if (to < from) return out;
  for (const line of TAILWAY_LINES) {
    if (!line.stops.includes(stopId)) continue;
    for (const direction of tailwayDirections(line)) {
      const calls = tailwayCalls(line, direction);
      calls.forEach((call, index) => {
        if (call.stopId !== stopId) return;
        for (let day = tailwayDayOf(from) - 1; day <= tailwayDayOf(to); day += 1) {
          for (const trip of tailwayTripsOf(line, direction, day)) {
            const arrives = trip.starts + call.arrive;
            const departs = trip.starts + call.depart;
            if (departs < from || arrives > to) continue;
            out.push({
              lineId: line.id,
              direction,
              serviceDay: trip.serviceDay,
              trip: trip.number,
              arrives,
              departs,
              origin: index === 0,
              terminus: index === calls.length - 1,
            });
          }
        }
      });
    }
  }
  return out.sort((a, b) => a.arrives - b.arrives || a.lineId.localeCompare(b.lineId));
}
