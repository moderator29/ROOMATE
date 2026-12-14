/**
 * Level crossings: when the barriers are down, from where the trains are.
 *
 * A crossing is a point on a line's track. Every trip that passes it brings
 * the barriers down `CROSSING_TUNING.warnMinutes` before its front reaches
 * the point and lifts them `clearMinutes` after its tail has gone; windows
 * that touch merge into one, as real barriers stay down for a second train.
 * The pass times come from the same eased motion `tailwayVehiclesOn` draws,
 * so the barrier and the train agree. Pure, and in absolute sim minutes.
 */

import { CROSSING_TUNING, type CityPoint, type TailwayLine } from '@roomate/content';
import { tailwayNearestOnTrack, tailwayTrack } from './geometry.js';
import { tailwayCalls, tailwayDayOf, tailwayDirections, tailwayTripsOf } from './timetable.js';
import { tailwayEaseRun } from './vehicles.js';

/** Where a point lies along a line's track (outbound sense), and how far off it. */
export function tailwayTrackDistanceAt(
  line: TailwayLine,
  at: CityPoint,
): { readonly distance: number; readonly offset: number } {
  const track = tailwayTrack(line);
  return tailwayNearestOnTrack(track.points, track.cumulative, at);
}

/** The minute a trip's front passes a track distance, or null if it never does. */
function passMinute(
  line: TailwayLine,
  direction: 0 | 1,
  starts: number,
  distance: number,
): number | null {
  const calls = tailwayCalls(line, direction);
  for (let i = 1; i < calls.length; i += 1) {
    const a = calls[i - 1];
    const b = calls[i];
    if (a === undefined || b === undefined) continue;
    const lo = Math.min(a.distance, b.distance);
    const hi = Math.max(a.distance, b.distance);
    if (distance < lo || distance > hi || hi === lo) continue;
    /* Share of the run covered at that distance, then the time by bisection on the easing. */
    const share = (distance - a.distance) / (b.distance - a.distance);
    let low = 0;
    let high = 1;
    for (let k = 0; k < 30; k += 1) {
      const mid = (low + high) / 2;
      if (tailwayEaseRun(mid) < share) low = mid;
      else high = mid;
    }
    return starts + a.depart + ((low + high) / 2) * (b.arrive - a.depart);
  }
  return null;
}

export interface CrossingWindow {
  /** Absolute sim minutes: barriers start down, and are up again. */
  readonly down: number;
  readonly up: number;
  /** The trips that pass inside this window, as `lineId:direction:day:trip`. */
  readonly trips: readonly string[];
}

/**
 * The barrier-down windows at a crossing on a line, overlapping [from, to].
 * `distance` is the crossing's place on the track (`tailwayTrackDistanceAt`).
 */
export function tailwayCrossingWindows(
  line: TailwayLine,
  distance: number,
  from: number,
  to: number,
): readonly CrossingWindow[] {
  const trainMinutes = (line.cars * CROSSING_TUNING.carMetres) / ((line.speedKph * 1000) / 60);
  const raw: CrossingWindow[] = [];
  for (const direction of tailwayDirections(line)) {
    for (let day = tailwayDayOf(from) - 1; day <= tailwayDayOf(to); day += 1) {
      for (const trip of tailwayTripsOf(line, direction, day)) {
        const pass = passMinute(line, direction, trip.starts, distance);
        if (pass === null) continue;
        const down = pass - CROSSING_TUNING.warnMinutes;
        const up = pass + trainMinutes + CROSSING_TUNING.clearMinutes;
        if (up < from || down > to) continue;
        raw.push({
          down,
          up,
          trips: [`${line.id}:${direction}:${trip.serviceDay}:${trip.number}`],
        });
      }
    }
  }
  raw.sort((a, b) => a.down - b.down);
  const merged: CrossingWindow[] = [];
  for (const window of raw) {
    const last = merged[merged.length - 1];
    if (last !== undefined && window.down <= last.up) {
      merged[merged.length - 1] = {
        down: last.down,
        up: Math.max(last.up, window.up),
        trips: [...last.trips, ...window.trips],
      };
    } else {
      merged.push(window);
    }
  }
  return merged;
}

/** Whether the barriers are down at a minute, and when that next changes. */
export function tailwayCrossingAt(
  line: TailwayLine,
  distance: number,
  minute: number,
): { readonly down: boolean; readonly changesAt: number | null } {
  const windows = tailwayCrossingWindows(line, distance, minute - 60, minute + 24 * 60);
  for (const window of windows) {
    if (minute >= window.down && minute < window.up) return { down: true, changesAt: window.up };
    if (window.down > minute) return { down: false, changesAt: window.down };
  }
  return { down: false, changesAt: null };
}
