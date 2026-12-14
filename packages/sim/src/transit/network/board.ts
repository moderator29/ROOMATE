/**
 * The departure board: the next departures from a stop, every line and both
 * directions, in time order.
 *
 * A row is On time, Boarding (its doors are open on the platform, by the
 * same show the platform plays), Departed (for one more minute), and the
 * final trip of a service day is flagged as the last. After the last one the
 * board lists nothing for that line and says when it resumes.
 */

import {
  JOURNEY_TUNING,
  TAILWAY_LINES,
  tailwayStop,
  type TailwayLine,
  type TailwayMode,
} from '@roomate/content';
import { clockAt } from '../timetable.js';
import { showDoorsOpen, tailwayShowOf } from './show.js';
import {
  tailwayCalls,
  tailwayDayOf,
  tailwayDirections,
  tailwayLongestGap,
  tailwayTripsOf,
  type TailwayDirection,
} from './timetable.js';

export type RailDepartureStatus = 'on-time' | 'boarding' | 'departed';

export interface RailDeparture {
  readonly lineId: string;
  readonly lineName: string;
  readonly mode: TailwayMode;
  readonly colour: string;
  readonly direction: TailwayDirection;
  readonly serviceDay: number;
  readonly trip: number;
  /** Absolute sim minute the doors close. */
  readonly departs: number;
  /** `HH:MM`, 24-hour. */
  readonly clock: string;
  readonly destinationId: string;
  readonly destination: string;
  /** Platform, bay or berth; null at a plain kerb. */
  readonly platform: string | null;
  /** Whole minutes to go, never below zero. */
  readonly inMinutes: number;
  /** Stop names after this one, in order. */
  readonly callingAt: readonly string[];
  readonly status: RailDepartureStatus;
  /** The final departure of its service day in this direction. */
  readonly last: boolean;
}

/** A line that has finished for now, and when it next leaves this stop. */
export interface RailResumes {
  readonly lineId: string;
  readonly lineName: string;
  readonly direction: TailwayDirection;
  readonly departs: number;
  readonly clock: string;
}

export interface RailBoard {
  readonly stopId: string;
  readonly minute: number;
  readonly rows: readonly RailDeparture[];
  readonly resumes: readonly RailResumes[];
}

function nameOf(stopId: string): string {
  return tailwayStop(stopId)?.name ?? stopId;
}

/** How far ahead a board lists one line: the tuning, or its longest gap. */
function horizonOf(line: TailwayLine): number {
  return Math.max(JOURNEY_TUNING.boardHorizonMinutes, tailwayLongestGap(line));
}

/** The departures one line and direction makes from a stop, near a minute. */
function rowsFor(
  line: TailwayLine,
  direction: TailwayDirection,
  stopId: string,
  minute: number,
): { rows: RailDeparture[]; next: number | null } {
  const calls = tailwayCalls(line, direction);
  const index = calls.findIndex((call) => call.stopId === stopId);
  const final = calls[calls.length - 1];
  const call = calls[index];
  if (call === undefined || final === undefined || index === calls.length - 1) {
    return { rows: [], next: null };
  }
  const shownFrom = minute - JOURNEY_TUNING.departedShownMinutes;
  const shownTo = minute + horizonOf(line);
  const rows: RailDeparture[] = [];
  let next: number | null = null;
  for (let day = tailwayDayOf(minute) - 1; day <= tailwayDayOf(minute) + 2; day += 1) {
    for (const trip of tailwayTripsOf(line, direction, day)) {
      const departs = trip.starts + call.depart;
      if (departs > minute && (next === null || departs < next)) next = departs;
      if (departs < shownFrom || departs > shownTo) continue;
      const doorsOpen = showDoorsOpen(tailwayShowOf(line, trip, stopId, minute));
      const status: RailDepartureStatus =
        departs <= minute ? 'departed' : doorsOpen ? 'boarding' : 'on-time';
      rows.push({
        lineId: line.id,
        lineName: line.name,
        mode: line.mode,
        colour: line.colour,
        direction,
        serviceDay: trip.serviceDay,
        trip: trip.number,
        departs,
        clock: clockAt(departs),
        destinationId: final.stopId,
        /* A ring has no end: it is named by the line, and comes back round. */
        destination: line.ring ? line.name : nameOf(final.stopId),
        platform: line.platforms[stopId]?.[direction] ?? null,
        inMinutes: Math.max(0, Math.ceil(departs - minute)),
        callingAt: calls.slice(index + 1).map((later) => nameOf(later.stopId)),
        status,
        last: trip.last,
      });
    }
  }
  return { rows, next };
}

/** The board at a stop at an absolute sim minute: up to `count` rows, soonest first. */
export function tailwayDeparturesAt(stopId: string, minute: number, count = 8): RailBoard {
  const rows: RailDeparture[] = [];
  const resumes: RailResumes[] = [];
  for (const line of TAILWAY_LINES) {
    if (!line.stops.includes(stopId)) continue;
    for (const direction of tailwayDirections(line)) {
      const found = rowsFor(line, direction, stopId, minute);
      rows.push(...found.rows);
      const upcoming = found.rows.some((row) => row.departs > minute);
      if (!upcoming && found.next !== null) {
        resumes.push({
          lineId: line.id,
          lineName: line.name,
          direction,
          departs: found.next,
          clock: clockAt(found.next),
        });
      }
    }
  }
  rows.sort((a, b) => a.departs - b.departs || a.lineId.localeCompare(b.lineId));
  resumes.sort((a, b) => a.departs - b.departs || a.lineId.localeCompare(b.lineId));
  return { stopId, minute, rows: rows.slice(0, count), resumes };
}
