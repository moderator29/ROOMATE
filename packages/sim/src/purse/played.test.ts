import { describe, expect, it } from 'vitest';
import { DAILY_STREAK, PLAYED } from '@roomate/content';
import {
  carryOver,
  daysShown,
  newPlayedBook,
  playDay,
  playMinute,
  playedKey,
  prizesDue,
  type PlayedBook,
} from './played.js';

const NOON = Date.parse('2026-12-22T12:00:00Z');
const DAY = 86_400_000;
const MINUTE = PLAYED.minuteSeconds * 1000;
const today = Math.floor(NOON / DAY);

/** A player there from `from`, calling every `every` milliseconds, `calls` times. */
function there(book: PlayedBook, from: number, calls: number, every = MINUTE): PlayedBook {
  let next = book;
  for (let n = 0; n < calls; n += 1) next = playMinute(next, from + n * every);
  return next;
}

describe('a day played', () => {
  it('counts once, however often it is played, and never falls', () => {
    let book = newPlayedBook(false);
    for (const [gone, days] of [
      [0, 1],
      [0, 1],
      [1, 2],
      [40, 3],
      [400, 4],
      [399, 4],
    ] as const) {
      book = playDay(book, NOON + gone * DAY);
      expect(book.days).toBe(days);
    }
  });

  it('is played after its minutes, by the server’s clock and no faster', () => {
    const calls = PLAYED.minutesForADay + 1;
    expect(there(newPlayedBook(false), NOON, calls - 1).days).toBe(0);
    expect(there(newPlayedBook(false), NOON, calls).days).toBe(1);
    // A thousand calls in one minute are the one call.
    expect(there(newPlayedBook(false), NOON, 1000, MINUTE / 1000).minutes).toBe(0);
    // Coming back an hour later is one more minute, not sixty.
    expect(playMinute(there(newPlayedBook(false), NOON, 2), NOON + 60 * MINUTE).minutes).toBe(2);
  });

  it('does not carry minutes over midnight', () => {
    const late = there(newPlayedBook(false), NOON + DAY / 2 - 5 * MINUTE, 5);
    expect(late.minutes).toBe(4);
    expect(playMinute(late, NOON + DAY / 2 + 1).minutes).toBe(0);
  });
});

describe('the count from before', () => {
  it('is waited for, and no number is said until it is in', () => {
    const waiting = playDay(newPlayedBook(true), NOON);
    expect(daysShown(waiting, NOON)).toBeNull();
    expect(prizesDue({ ...waiting, days: 200 }, [])).toEqual([]);
    expect(daysShown(newPlayedBook(false), NOON)).toEqual({ played: 0, today: false });
  });

  it('joins the days seen meanwhile, and a day both counted is one', () => {
    let book = newPlayedBook(true);
    for (const day of [0, 1, 2]) book = playDay(book, NOON + day * DAY);
    const joined = carryOver(book, { days: 45, lastDay: today + 1 });
    expect(daysShown(joined, NOON + 2 * DAY)).toEqual({ played: 46, today: true });
    // Once: another answer later changes nothing.
    expect(carryOver(joined, { days: 900, lastDay: today })).toBe(joined);
    expect(carryOver(book, null).days).toBe(3);
  });
});

describe('the mileposts', () => {
  it('are due once each, on the day they are reached', () => {
    let book = newPlayedBook(false);
    const paid: string[] = [];
    const got: number[] = [];
    for (let day = 0; day < 120; day += 1) {
      book = playDay(book, NOON + day * DAY);
      for (const prize of prizesDue(book, paid)) {
        expect(prize.days).toBe(book.days);
        got.push(prize.days);
        paid.push(playedKey(prize.days));
      }
    }
    expect(got).toEqual(DAILY_STREAK.milestones.map((one) => one.days));
  });

  it('already passed when they were carried over are not paid until that is ruled', () => {
    expect(PLAYED.payMilepostsCarriedOver).toBe(false);
    const book = carryOver(newPlayedBook(true), { days: 45, lastDay: today });
    expect(prizesDue(book, [])).toEqual([]);
    const on = { ...book, days: 60 };
    expect(prizesDue(on, []).map((one) => one.days)).toEqual([60]);
  });
});
