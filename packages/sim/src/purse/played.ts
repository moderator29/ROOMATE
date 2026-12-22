/**
 * Real days played: a count that only goes up, kept with the purse.
 *
 * The server hands in its own time; nothing here reads a clock and nothing
 * takes a figure from a device. A day is a date in UTC, so there is no time
 * zone to move and make two of one. It is played when the server has settled
 * something the player did, or has been told once a minute, for long enough,
 * that he is there. The minutes are counted no faster than the server's own
 * clock runs, so a changed browser can sit a day out and cannot hurry one.
 *
 * A signed-in player may have a count from before the server kept it. Until
 * that has been read, `waiting` holds the days seen meanwhile and there is no
 * number to show: a smaller one than he had is never said.
 */

import { DAILY_STREAK, PLAYED, type StreakMilestone } from '@roomate/content';

export interface PlayedBook {
  readonly days: number;
  /** The last day counted, in whole UTC days. -1 for none. */
  readonly lastDay: number;
  /** Minutes seen in the day `beatAt` falls in, while it is not played yet. */
  readonly minutes: number;
  readonly beatAt: number | null;
  /** Days seen before the old count was read. Null once there is nothing to wait for. */
  readonly waiting: readonly number[] | null;
  /** How many of `days` were carried over from the old count. */
  readonly carried: number;
}

/** What the count before the server's was, and the last day in it. */
export interface DaysBefore {
  readonly days: number;
  readonly lastDay: number;
}

const DAY_MS = 86_400_000;

export function utcDay(now: number): number {
  return Math.floor(now / DAY_MS);
}

export function newPlayedBook(hasOldCount: boolean): PlayedBook {
  return {
    days: 0,
    lastDay: -1,
    minutes: 0,
    beatAt: null,
    waiting: hasOldCount ? [] : null,
    carried: 0,
  };
}

/** Today is played. The same day twice, or a clock that went back, changes nothing. */
export function playDay(book: PlayedBook, now: number): PlayedBook {
  const today = utcDay(now);
  if (today <= book.lastDay) return book;
  return {
    ...book,
    days: book.days + 1,
    lastDay: today,
    minutes: 0,
    beatAt: null,
    waiting: book.waiting === null ? null : [...book.waiting, today],
  };
}

/** The player is there. The first call of a day starts its minutes. */
export function playMinute(book: PlayedBook, now: number): PlayedBook {
  const today = utcDay(now);
  if (today <= book.lastDay) return book;
  if (book.beatAt === null || utcDay(book.beatAt) !== today) {
    return { ...book, minutes: 0, beatAt: now };
  }
  if (now - book.beatAt < PLAYED.minuteSeconds * 1000) return book;
  const minutes = book.minutes + 1;
  return minutes >= PLAYED.minutesForADay ? playDay(book, now) : { ...book, minutes, beatAt: now };
}

/**
 * The old count joins, once. A day both counted is one day: only those seen
 * after the old count's last are added. Null is a player it never knew.
 */
export function carryOver(book: PlayedBook, before: DaysBefore | null): PlayedBook {
  if (book.waiting === null) return book;
  const old = before ?? { days: 0, lastDay: -1 };
  const since = book.waiting.filter((day) => day > old.lastDay).length;
  return { ...book, days: old.days + since, waiting: null, carried: old.days };
}

/** What a player is shown, or null while his old count has not been read. */
export function daysShown(
  book: PlayedBook,
  now: number,
): { readonly played: number; readonly today: boolean } | null {
  return book.waiting === null ? { played: book.days, today: book.lastDay >= utcDay(now) } : null;
}

/** The once-key of a milepost's prize: the purse's for ever, whatever life it is reached in. */
export function playedKey(days: number): string {
  return `played:${String(days)}`;
}

/** The mileposts reached and not paid. Those carried over as already passed wait for a ruling. */
export function prizesDue(book: PlayedBook, paid: readonly string[]): readonly StreakMilestone[] {
  if (book.waiting !== null) return [];
  return DAILY_STREAK.milestones.filter(
    ({ days }) =>
      days <= book.days &&
      (days > book.carried || PLAYED.payMilepostsCarriedOver) &&
      !paid.includes(playedKey(days)),
  );
}
