/**
 * The sim clock, kept across a reload (W-09).
 *
 * One rule for saving, one for coming back, and one way to book time on the
 * clock. Nothing here reads a wall clock: the caller hands in the real
 * millisecond it measured, so the same save restores to the same minute in a
 * test, on the client and on the server.
 */

import { CLOCK, CLOCK_SAVE } from '@roomate/content';
import { advanceMinutes, simMinutesFor, type SimClock } from './clock.js';

/** The clock as it is written down: the reading and when it was taken. */
export interface SavedClock {
  readonly day: number;
  readonly minuteOfDay: number;
  /** Real milliseconds since the epoch, measured by whoever saved. */
  readonly savedAtMs: number;
}

/** What coming back did to the clock. */
export interface RestoredClock {
  readonly clock: SimClock;
  /** Sim minutes the time away was worth, before the cap. */
  readonly awayMinutes: number;
  /** Sim minutes really applied: `awayMinutes`, capped. */
  readonly appliedMinutes: number;
  /** Midnights crossed while away. The owner of rent and recaps reads this. */
  readonly daysTurned: number;
}

/**
 * One whole number per sim minute, on the same count the agents, the Mend and
 * the wallet already use (`day * 1440 + minuteOfDay`), so a hold can be
 * compared with any of them.
 */
export function wholeMinute(clock: SimClock): number {
  return Math.floor(clock.day * CLOCK.minutesPerDay + clock.minuteOfDay);
}

/** The reading an absolute minute stands for. The inverse of the above. */
export function clockAtMinute(minute: number): SimClock {
  const whole = Math.max(CLOCK.minutesPerDay, Math.floor(minute));
  const day = Math.floor(whole / CLOCK.minutesPerDay);
  return { day, minuteOfDay: whole - day * CLOCK.minutesPerDay };
}

export function saveClock(clock: SimClock, nowMs: number): SavedClock {
  return { day: clock.day, minuteOfDay: clock.minuteOfDay, savedAtMs: nowMs };
}

/**
 * Sim minutes a spell away is worth: the live rate, capped.
 *
 * A device clock that went backwards (a time zone, a corrected clock) is no
 * time at all, never a rewind.
 */
export function offlineMinutes(awayMs: number): number {
  if (!Number.isFinite(awayMs) || awayMs <= 0) return 0;
  return Math.min(simMinutesFor(awayMs / 1000), CLOCK_SAVE.offlineCapMinutes);
}

/** Whether a stored reading is one this clock could have written. */
export function isSaneSavedClock(saved: SavedClock): boolean {
  return (
    Number.isInteger(saved.day) &&
    saved.day >= CLOCK.startDay &&
    saved.day <= CLOCK_SAVE.maxDay &&
    Number.isFinite(saved.minuteOfDay) &&
    saved.minuteOfDay >= 0 &&
    saved.minuteOfDay < CLOCK.minutesPerDay &&
    Number.isFinite(saved.savedAtMs) &&
    saved.savedAtMs >= 0
  );
}

/** The clock to start on, given what was saved and what the time is now. */
export function restoreClock(saved: SavedClock, nowMs: number): RestoredClock {
  const awayMs = nowMs - saved.savedAtMs;
  const awayMinutes = !Number.isFinite(awayMs) || awayMs <= 0 ? 0 : simMinutesFor(awayMs / 1000);
  const appliedMinutes = offlineMinutes(awayMs);
  const before: SimClock = { day: saved.day, minuteOfDay: saved.minuteOfDay };
  const clock = advanceMinutes(before, appliedMinutes);
  return { clock, awayMinutes, appliedMinutes, daysTurned: clock.day - before.day };
}

/**
 * Whether the clock has moved far enough since the last write to write again.
 * A clock that went backwards (a wipe, a new raccoon) always writes.
 */
export function shouldSaveClock(last: SimClock | null, now: SimClock): boolean {
  if (last === null) return true;
  const moved = wholeMinute(now) - wholeMinute(last);
  return moved >= CLOCK_SAVE.saveEveryMinutes || moved < 0;
}

/**
 * A stretch of the clock somebody has booked: a hotel night, a court slot, a
 * seat on the last train. Held in absolute minutes, so a reload, a midnight
 * and a week all read it the same way.
 */
export interface ClockHold {
  readonly id: string;
  /** What it is, for whoever shows it: `hotel-night`, `court-slot`. */
  readonly kind: string;
  /** First absolute minute it holds. */
  readonly fromMinute: number;
  /** First absolute minute it no longer holds. */
  readonly untilMinute: number;
}

export type HoldStanding = 'upcoming' | 'active' | 'lapsed';

export function holdStanding(hold: ClockHold, clock: SimClock): HoldStanding {
  const now = wholeMinute(clock);
  if (now < hold.fromMinute) return 'upcoming';
  return now < hold.untilMinute ? 'active' : 'lapsed';
}

/**
 * Books whole nights from today: in at `checkInHour` today (or now, if that
 * hour has passed), out at `checkOutHour` on the morning after the last night.
 * Null when there is nothing to book.
 */
export function holdNights(
  id: string,
  kind: string,
  clock: SimClock,
  nights: number,
  checkInHour: number,
  checkOutHour: number,
): ClockHold | null {
  if (!Number.isInteger(nights) || nights < 1) return null;
  const dayStart = clock.day * CLOCK.minutesPerDay;
  const fromMinute = Math.max(wholeMinute(clock), dayStart + checkInHour * 60);
  const untilMinute = dayStart + nights * CLOCK.minutesPerDay + checkOutHour * 60;
  return untilMinute > fromMinute ? { id, kind, fromMinute, untilMinute } : null;
}

/** Adds a hold, replacing one with the same id and dropping what has lapsed. */
export function keepHold(
  holds: readonly ClockHold[],
  hold: ClockHold,
  clock: SimClock,
): readonly ClockHold[] {
  const live = holds.filter((h) => h.id !== hold.id && holdStanding(h, clock) !== 'lapsed');
  return [...live, hold].slice(-CLOCK_SAVE.maxHolds);
}
