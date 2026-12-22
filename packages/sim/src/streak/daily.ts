/**
 * Real days played, pure: a count that only ever goes up.
 *
 * A "day" is an integer the server hands in: its own UTC date shifted by the
 * player's saved time zone, counted in whole days. Nothing here reads a
 * clock, so the client cannot make a day by changing its own. The database
 * keeps the count itself (`keep_streak_day()`); this is the same rule.
 *
 * - A day played adds one. The same day twice counts once.
 * - Days away do nothing at all: there is no run to break.
 */

import { DAILY_STREAK, type StreakMilestone } from '@roomate/content';

/** Days played, and the last of them. */
export interface DailyStreak {
  readonly days: number;
  /** The last day counted, or -1 for never. */
  readonly lastDay: number;
}

export function newDailyStreak(): DailyStreak {
  return { days: 0, lastDay: -1 };
}

export function keepDay(
  played: DailyStreak,
  today: number,
): { readonly streak: DailyStreak; readonly kept: boolean } {
  if (!Number.isInteger(today) || today < 0 || today <= played.lastDay) {
    return { streak: played, kept: false };
  }
  return { streak: { days: played.days + 1, lastDay: today }, kept: true };
}

/**
 * Where an old save starts, from the days in a row it kept: the larger of the
 * run it was on and the best it had. Never less than it showed.
 */
export function daysFromRuns(run: number, best: number): number {
  return Math.max(run, best);
}

/** The mileposts this many days have passed, nearest first in the table's own order. */
export function daysReached(days: number): readonly StreakMilestone[] {
  return DAILY_STREAK.milestones.filter((milestone) => milestone.days <= days);
}

/** What the chip shows. It never falls, whatever day it is. */
export function shownCount(played: DailyStreak, _today: number): number {
  return played.days;
}

/**
 * Nothing is ever at risk. The chip still asks (`hud/streak/StreakChip.tsx`,
 * the HUD lane's); this goes when its evening ring does.
 */
export function streakAtRisk(_played: DailyStreak, _today: number, _minute: number): boolean {
  return false;
}
