/**
 * The calendar a room owns: which sim day and minute it is, read from real
 * time the caller measures.
 *
 * A clock a client reports is a clock a client can wind back, so anything
 * the server judges by date (a ticket for a night, a ledger line) reads
 * this instead. It is anchored once, when the room opens, and never
 * stepped: the reading is always the anchor plus the real time since, so a
 * stalled tick or a slow frame cannot lose or gain a minute.
 *
 * Pure: the real time is an argument, never read here.
 */

import { advanceMinutes, createClock, simMinutesFor, type SimClock } from './clock.js';

export interface Calendar {
  /** The sim time when the calendar was opened. */
  readonly start: SimClock;
  /** The real time, in milliseconds, it was opened at. */
  readonly openedAtMs: number;
}

/** Opens a calendar at `start` (move-in day at the start hour by default). */
export function openCalendar(openedAtMs: number, start: SimClock = createClock()): Calendar {
  return { start, openedAtMs };
}

/**
 * The sim time on the calendar at real time `nowMs`.
 *
 * A reading from before the calendar opened is its first minute: real time
 * that runs backwards cannot rewind the day.
 */
export function calendarAt(calendar: Calendar, nowMs: number): SimClock {
  const seconds = Math.max(0, (nowMs - calendar.openedAtMs) / 1000);
  return advanceMinutes(calendar.start, simMinutesFor(seconds));
}

/** The whole sim minute, as a ledger line and the room's state carry it. */
export function wholeMinute(clock: SimClock): SimClock {
  return { day: clock.day, minuteOfDay: Math.floor(clock.minuteOfDay) };
}
