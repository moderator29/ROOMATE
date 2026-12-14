/**
 * Night time: which night a minute belongs to, and whether a window that
 * may run past midnight contains it.
 *
 * A club that opens at 22:00 and closes at 04:00 is open on one night,
 * not two, so every rule here measures in absolute sim minutes (day times
 * the minutes in a day, plus the minute) and asks of a window "which
 * night's opening holds this minute?" rather than comparing clock faces.
 */

import { CLOCK, NIGHT_WEEK, type Weekday } from '@roomate/content';
import type { SimClock } from '../../clock/clock.js';

/** Absolute sim minutes since the start of day 0. */
export function nightMinute(day: number, minuteOfDay: number): number {
  return day * CLOCK.minutesPerDay + minuteOfDay;
}

export function clockNightMinute(clock: SimClock): number {
  return nightMinute(clock.day, clock.minuteOfDay);
}

/** The weekday a sim day falls on; day 1 is move-in day. */
export function nightWeekdayOf(day: number): Weekday {
  const index = (((day - 1 + NIGHT_WEEK.firstWeekday) % 7) + 7) % 7;
  return index as Weekday;
}

/** A span of absolute minutes, start inclusive and end exclusive. */
export interface NightWindow {
  /** The sim day the window opened on: the night it belongs to. */
  readonly day: number;
  readonly start: number;
  readonly end: number;
}

/**
 * The window that opens at `opens` on `day` and closes at `closes`. A
 * close at or before the open is the next morning.
 */
export function nightWindow(day: number, opens: number, closes: number): NightWindow {
  const start = nightMinute(day, opens);
  const rolls = closes <= opens ? CLOCK.minutesPerDay : 0;
  return { day, start, end: nightMinute(day, closes) + rolls };
}

/** Absolute minute of a cut-off (last entry) inside a window that opened at `opens`. */
export function cutOffIn(window: NightWindow, opens: number, cutOff: number): number {
  const rolls = cutOff < opens ? CLOCK.minutesPerDay : 0;
  return nightMinute(window.day, cutOff) + rolls;
}

/**
 * The window holding this minute, checking tonight's opening and last
 * night's (which may still be running at 02:00). Undefined when shut.
 */
export function windowHolding(
  clock: SimClock,
  opens: number,
  closes: number,
): NightWindow | undefined {
  const now = clockNightMinute(clock);
  for (const day of [clock.day, clock.day - 1]) {
    const window = nightWindow(day, opens, closes);
    if (now >= window.start && now < window.end) return window;
  }
  return undefined;
}
