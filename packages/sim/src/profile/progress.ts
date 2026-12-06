/**
 * Levels, streaks and the road behind the player.
 *
 * The profile screen in the references carries three things that are really
 * one thing: a level, a streak of days, and a road of milestones already
 * passed. They answer "what have I actually done here", which is the only
 * question a profile screen exists to answer.
 *
 * Decisions worth knowing:
 *
 * - **A level is a square curve.** Each one costs a little more than the
 *   last, so level four arrives in the first session and level twenty is a
 *   real thing to have. One formula, no table to keep in step with itself.
 * - **A streak counts sim days, not real ones.** Nothing here reads the wall
 *   clock, so a streak replays identically and cannot be farmed by changing
 *   a phone's date.
 * - **A streak forgives the same day twice and nothing else.** Playing twice
 *   on day nine does not make it day ten.
 */

import { XP_BASE } from '@roomate/content';

/** Experience, and what it has bought. */
export interface Progress {
  readonly xp: number;
  /** How many levels have been celebrated, so a level-up fires exactly once. */
  readonly shownLevel: number;
}

export function newProgress(): Progress {
  return { xp: 0, shownLevel: 1 };
}

/**
 * The level a given amount of experience has reached. Levels start at one.
 *
 * Level n begins at `XP_BASE * (n - 1)^2`: 0, 120, 480, 1080, 1920.
 */
export function levelFor(xp: number): number {
  if (xp <= 0) return 1;
  return Math.floor(Math.sqrt(xp / XP_BASE)) + 1;
}

/** The experience needed to reach a level. */
export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return XP_BASE * (level - 1) * (level - 1);
}

/** How far into the current level the player is, and how far the level runs. */
export interface LevelBar {
  readonly level: number;
  readonly into: number;
  readonly span: number;
  /** Nought to one, for the ring on the profile. */
  readonly fraction: number;
}

export function levelBar(xp: number): LevelBar {
  const level = levelFor(xp);
  const floor = xpForLevel(level);
  const ceiling = xpForLevel(level + 1);
  // Each level's span is wider than the last, so it is never zero and the
  // division needs no guard.
  const span = ceiling - floor;
  const into = Math.max(0, xp - floor);
  return { level, into, span, fraction: into / span };
}

export interface ProgressChange {
  readonly progress: Progress;
  /** The level just reached, when this award crossed one. Otherwise undefined. */
  readonly levelledTo?: number;
}

/**
 * Award experience.
 *
 * Returns the level it crossed, if any, so the caller can show the one
 * celebration and nothing else has to work out whether it is new.
 */
export function addXp(progress: Progress, amount: number): ProgressChange {
  if (!Number.isFinite(amount) || amount <= 0) return { progress };
  const xp = progress.xp + Math.floor(amount);
  const level = levelFor(xp);
  if (level > progress.shownLevel) {
    return { progress: { xp, shownLevel: level }, levelledTo: level };
  }
  return { progress: { ...progress, xp } };
}

/* ---------------------------------------------------------------- streaks */

/** Days in a row, and the best run there has been. */
export interface Streak {
  readonly days: number;
  readonly best: number;
  /** The last sim day that counted. Below zero means it has never run. */
  readonly lastDay: number;
}

export function newStreak(): Streak {
  return { days: 0, best: 0, lastDay: -1 };
}

export interface StreakChange {
  readonly streak: Streak;
  /**
   * True when this call made the run longer.
   *
   * False on the day a run is lost and starts again at one, so a "+1 night"
   * toast cannot fire on the night the player actually broke their streak.
   */
  readonly grew: boolean;
  /** True when a run ended and started over, so the screen can be gentle. */
  readonly broke: boolean;
}

/**
 * Mark today played.
 *
 * Called once a day, from wherever the day turns over. Calling it twice on
 * the same day changes nothing, which is what makes it safe to call from a
 * screen that may mount more than once.
 */
export function touchStreak(streak: Streak, today: number): StreakChange {
  if (today === streak.lastDay) return { streak, grew: false, broke: false };
  if (today === streak.lastDay + 1) {
    const days = streak.days + 1;
    return {
      streak: { days, best: Math.max(days, streak.best), lastDay: today },
      grew: true,
      broke: false,
    };
  }
  // A run that existed at all and is now back to one was broken, including
  // a run of one: the player still missed a day.
  const broke = streak.days >= 1;
  return {
    streak: { days: 1, best: Math.max(1, streak.best), lastDay: today },
    grew: !broke,
    broke,
  };
}

/** Whether a run is still alive on this day, or has already lapsed. */
export function streakAlive(streak: Streak, today: number): boolean {
  if (streak.lastDay < 0) return false;
  return today - streak.lastDay <= 1;
}

/* ------------------------------------------------------------------- road */

/**
 * One Milepost: something the player did, or will.
 *
 * The content package holds the list and the words. This file holds only the
 * shape and the sorting, because a milestone is tuning and tuning does not
 * live in system code.
 */
export interface Milestone {
  readonly id: string;
  /** What the player reads: `Paid rent without being asked`. */
  readonly label: string;
  /** Which counter decides it: `rentPaid`, `choresDone`, `level`. */
  readonly metric: string;
  /** The value of that counter at which it is passed. */
  readonly at: number;
}

/** A milestone with the player's own numbers against it. */
export interface RoadStop {
  readonly milestone: Milestone;
  readonly done: boolean;
  readonly have: number;
  /** Nought to one, for the little bar under an unfinished stop. */
  readonly fraction: number;
}

/**
 * Work out the road from a bag of counters.
 *
 * Passed-in counters rather than a fixed state object, so a new milestone
 * never needs this function changed: it needs a number added to the bag.
 */
export function road(
  milestones: readonly Milestone[],
  counters: Readonly<Record<string, number>>,
): readonly RoadStop[] {
  return milestones
    .map((milestone) => {
      const have = counters[milestone.metric] ?? 0;
      const span = milestone.at <= 0 ? 1 : milestone.at;
      return {
        milestone,
        have,
        done: have >= milestone.at,
        fraction: Math.min(1, Math.max(0, have / span)),
      };
    })
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? -1 : 1;
      if (a.done) return b.milestone.at - a.milestone.at;
      return b.fraction - a.fraction;
    });
}

/** The stop the player is closest to finishing: the one worth showing. */
export function nextStop(stops: readonly RoadStop[]): RoadStop | undefined {
  return stops.find((stop) => !stop.done);
}
