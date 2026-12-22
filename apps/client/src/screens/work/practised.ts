/**
 * How much practice has taught something today: the count behind "half the
 * experience, twice a day".
 *
 * Today is the purse's day when a server keeps the purse, the same day its
 * paid work is counted by, so working the flat's clock round to tomorrow
 * brings no more of it. Where this device pays, today is the flat's own day,
 * as it is for paid work there.
 *
 * It belongs to the purse and not to the raccoon, so it is not part of the
 * save and starting over leaves it standing. Experience is counted on the
 * device all the same: this keeps an honest player honest and nobody else.
 */

import { z } from 'zod';
import { CLOCK, WORK } from '@roomate/content';

const STORAGE_KEY = 'roomate.purse.practised.v1';
/** One day of a purse, in real milliseconds. */
const PURSE_DAY_MS = CLOCK.secondsPerSimHour * 24 * 1000;

export type JobKind = 'shift' | 'odd';

export interface Practised {
  readonly shifts: number;
  readonly oddJobs: number;
}

/** Which day is being counted: the flat's by its number, or the purse's by when it ends. */
export type PractiseDay =
  | { readonly flatDay: number }
  /** Null when no server has said when the purse's day ends. */
  | { readonly endsAt: number | null };

const countSchema = z.object({
  shifts: z.number().int().nonnegative(),
  oddJobs: z.number().int().nonnegative(),
  /** Days on the Roster that taught something. */
  roster: z.number().int().nonnegative().default(0),
  day: z.union([z.object({ flatDay: z.number().int() }), z.object({ endsAt: z.number() })]),
});
type Count = z.infer<typeof countSchema>;

const NONE: Practised = { shifts: 0, oddJobs: 0 };

/** Kept here as well, for a browser that stores nothing. */
let kept: Count | null = null;

function read(): Count | null {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    const parsed = countSchema.safeParse(stored);
    return parsed.success ? parsed.data : kept;
  } catch {
    return kept;
  }
}

/** The count, if it is of this day and not of one gone by. */
function countOf(day: PractiseDay, now: number): Count | null {
  const count = read();
  if (count === null) return null;
  const same =
    'flatDay' in day
      ? 'flatDay' in count.day && count.day.flatDay === day.flatDay
      : 'endsAt' in count.day && now < count.day.endsAt;
  return same ? count : null;
}

/** What has been practised in this day, whichever tab did it. */
export function practisedIn(day: PractiseDay, now: number): Practised {
  const count = countOf(day, now);
  return count === null ? NONE : { shifts: count.shifts, oddJobs: count.oddJobs };
}

/** The day a new count is of. With nobody to say when it ends, it is a whole one from now. */
function freshDay(day: PractiseDay, now: number): Count['day'] {
  if ('flatDay' in day) return day;
  const known = day.endsAt !== null && day.endsAt > now;
  return { endsAt: known ? day.endsAt : now + PURSE_DAY_MS };
}

/** Count one practice, or one day on the Roster, that taught something. */
export function notePractice(kind: JobKind | 'roster', day: PractiseDay, now: number): void {
  const count = countOf(day, now) ?? { ...NONE, roster: 0, day: freshDay(day, now) };
  keep({
    shifts: count.shifts + (kind === 'shift' ? 1 : 0),
    oddJobs: count.oddJobs + (kind === 'odd' ? 1 : 0),
    roster: count.roster + (kind === 'roster' ? 1 : 0),
    day: count.day,
  });
}

/** Whether a day on the Roster still teaches something in this day. */
export function rosterTeaches(day: PractiseDay, now: number): boolean {
  return (countOf(day, now)?.roster ?? 0) < WORK.rosterDaysPerDay;
}

function keep(count: Count): void {
  kept = count;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(kept));
  } catch {
    // Blocked: `kept` holds for this visit.
  }
}

/** How much practice still teaches something today. */
export function practiceLeft(done: Practised): Practised {
  return {
    shifts: Math.max(0, WORK.shiftsPerDay - done.shifts),
    oddJobs: Math.max(0, WORK.oddJobsPerDay - done.oddJobs),
  };
}
