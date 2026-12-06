/**
 * What the hour of the day pulls a raccoon towards.
 *
 * A band biases a score; it never forces a goal. That is the whole difference
 * between a routine and a timetable: the Boss is pulled towards work at ten in
 * the morning, but a starving Boss still eats.
 */

import type { GoalId, RoommateDef, ScheduleBand } from '@roomate/content';
import { clockHour, type SimClock } from '../clock/clock.js';

/**
 * True when `value` is inside the half-open window `[from, to)` on a dial
 * that wraps — a clock, whether it is counted in hours or in minutes. A
 * window whose end is the smaller number runs through midnight.
 *
 * One function rather than two: the roommates' bands and the city's routines
 * both have to agree about what "22:00 to 06:00" means.
 */
export function coversWrapping(from: number, to: number, value: number): boolean {
  if (from <= to) return value >= from && value < to;
  return value >= from || value < to;
}

/** Bands wrap past midnight when `toHour` is the smaller number. */
export function bandCovers(band: ScheduleBand, hour: number): boolean {
  return coversWrapping(band.fromHour, band.toHour, hour);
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

/**
 * Minutes from now until this roommate's current sleeping band ends.
 *
 * A full night in bed is a 420-minute block the agent cannot interrupt, so a
 * roommate who turned in at four in the morning slept until eleven however
 * early a riser their schedule says they are. Capping the block at the end of
 * their own night keeps a late night late without turning an early riser into
 * someone who sleeps through the morning. Returns null when the roommate is
 * not in a sleeping band at all, so a daytime nap is left alone.
 */
export function minutesLeftInNight(def: RoommateDef, clock: SimClock): number | null {
  const band = bandAt(def, clock);
  if (!band || (band.bias.sleep ?? 1) < 1.5) return null;
  const hour = clockHour(clock);
  const hoursLeft = band.toHour > hour ? band.toHour - hour : band.toHour + 24 - hour;
  return hoursLeft * 60 - (clock.minuteOfDay % 60);
}
