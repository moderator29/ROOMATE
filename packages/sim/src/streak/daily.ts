/**
 * The real-day streak's rules, pure.
 *
 * A "day" is an integer the server hands in: its own UTC date shifted by the
 * player's saved time zone, counted in whole days. Nothing here reads a
 * clock, so the client cannot make a day by changing its own, and the
 * database function that pays (`keep_streak_day()`) follows these same
 * steps; `daily.test.ts` holds the two to one table of cases.
 *
 * - Keeping the same day twice changes nothing.
 * - The next day adds one.
 * - One missed day is forgiven once in each rest week (a "rest day"); the
 *   week is the one the missed day falls in.
 * - Anything more starts again at one. The best never goes down.
 * - A milestone is reached the day the count first equals it; paying it once
 *   is the database's unique key, not this function's memory.
 */

import { DAILY_STREAK, type StreakMilestone } from '@roomate/content';

export interface DailyStreak {
  readonly current: number;
  readonly best: number;
  /** The last day kept, or -1 for never. */
  readonly lastDay: number;
  /** The rest week whose rest day was used, or -1. */
  readonly restWeek: number;
}

export function newDailyStreak(): DailyStreak {
  return { current: 0, best: 0, lastDay: -1, restWeek: -1 };
}

export interface DailyStreakChange {
  readonly streak: DailyStreak;
  /** Today was kept by this call (false for a repeat or a day in the past). */
  readonly kept: boolean;
  /** A rest day carried the count over a missed day. */
  readonly rested: boolean;
  /** The count started again from one after it had been above zero. */
  readonly broke: boolean;
  /** Milestones whose day this is. */
  readonly reached: readonly StreakMilestone[];
}

function weekOf(day: number): number {
  return Math.floor(day / DAILY_STREAK.restWeekDays);
}

export function keepDay(streak: DailyStreak, today: number): DailyStreakChange {
  const same = { streak, kept: false, rested: false, broke: false, reached: [] };
  if (!Number.isInteger(today) || today < 0 || today <= streak.lastDay) return same;

  const gap = streak.lastDay < 0 ? Infinity : today - streak.lastDay;
  const missed = streak.lastDay + 1;
  const canRest = gap === 2 && streak.restWeek !== weekOf(missed);
  const carries = gap === 1 || canRest;
  const current = carries ? streak.current + 1 : 1;
  const next: DailyStreak = {
    current,
    best: Math.max(streak.best, current),
    lastDay: today,
    restWeek: canRest ? weekOf(missed) : streak.restWeek,
  };
  return {
    streak: next,
    kept: true,
    rested: canRest,
    broke: !carries && streak.current > 0,
    reached: DAILY_STREAK.milestones.filter((milestone) => milestone.days === current),
  };
}

/**
 * The count to show today: the streak as it stands if it can still be
 * carried by keeping today, else zero (it broke; the chip fades, never red).
 */
export function shownCount(streak: DailyStreak, today: number): number {
  if (streak.lastDay < 0) return 0;
  const gap = today - streak.lastDay;
  if (gap <= 1) return streak.current;
  if (gap === 2 && streak.restWeek !== weekOf(streak.lastDay + 1)) return streak.current;
  return 0;
}

/** Today is not kept yet, there is a streak to lose, and it is the player's evening. */
export function streakAtRisk(streak: DailyStreak, today: number, localMinute: number): boolean {
  return (
    streak.lastDay !== today &&
    shownCount(streak, today) > 0 &&
    localMinute >= DAILY_STREAK.atRiskFromMinute
  );
}
