/**
 * What the hour of the day pulls a raccoon towards.
 *
 * A band biases a score; it never forces a goal. That is the whole difference
 * between a routine and a timetable: the Boss is pulled towards work at ten in
 * the morning, but a starving Boss still eats.
 */

import type { GoalId, RoommateDef, ScheduleBand } from '@roomate/content';
import { clockHour, type SimClock } from '../clock/clock.js';

/** Bands wrap past midnight when `toHour` is the smaller number. */
export function bandCovers(band: ScheduleBand, hour: number): boolean {
  if (band.fromHour <= band.toHour) return hour >= band.fromHour && hour < band.toHour;
  return hour >= band.fromHour || hour < band.toHour;
}

export function bandAt(def: RoommateDef, clock: SimClock): ScheduleBand | undefined {
  const hour = clockHour(clock);
  return def.schedule.find((band) => bandCovers(band, hour));
}

/** The multiplier this roommate's schedule puts on a goal right now. */
export function scheduleBias(def: RoommateDef, clock: SimClock, goal: GoalId): number {
  return bandAt(def, clock)?.bias[goal] ?? 1;
}

/**
 * True when the clock has just crossed one of this roommate's own band
 * boundaries, which is one of the decision points in the design.
 */
export function crossedBand(def: RoommateDef, before: SimClock, after: SimClock): boolean {
  return bandAt(def, before) !== bandAt(def, after);
}
