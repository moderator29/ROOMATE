/**
 * Saving towards something, by name.
 *
 * The Stash in `banking.ts` is one pot of coins. That is enough to make
 * saving possible and not enough to make it interesting: a number going up
 * is not a reason to go without. A named goal is — "the good chair, 1,400
 * Coins, two thirds of the way there" is a thing a player will skip a taxi
 * for.
 *
 * A goal holds no coins of its own. It is a label and a target over its
 * share of the Stash (`potShares`), so there is exactly one pot of money and
 * the goals can never add up to more than the player actually has.
 */

/** Something being saved for. */
export interface Goal {
  readonly id: number;
  /** Four words at most: `A better chair`. */
  readonly label: string;
  readonly targetMinor: number;
  /** The catalogue id, when the goal is a thing rather than an idea. */
  readonly itemId?: string;
  readonly openedDay: number;
  /** The day it was reached. Absent while it is still being saved for. */
  readonly reachedDay?: number;
}

export interface GoalRefusal {
  readonly ok: false;
  readonly reason: string;
}

export interface GoalMade {
  readonly ok: true;
  readonly goal: Goal;
}

export type GoalResult = GoalMade | GoalRefusal;

export const GOAL_REFUSAL = {
  noLabel: 'Give it a name you will recognise.',
  notPositive: 'A goal needs an amount above zero.',
  notWhole: 'That is not an amount of money.',
  tooMany: 'Finish one of these first.',
} as const;

/** How many goals a player may have at once. More than this is a list, not a plan. */
export const MAX_GOALS = 5;

export function openGoal(
  id: number,
  label: string,
  targetMinor: number,
  openedDay: number,
  open: readonly Goal[] = [],
  itemId?: string,
): GoalResult {
  if (label.trim() === '') return { ok: false, reason: GOAL_REFUSAL.noLabel };
  if (!Number.isFinite(targetMinor) || !Number.isInteger(targetMinor)) {
    return { ok: false, reason: GOAL_REFUSAL.notWhole };
  }
  if (targetMinor <= 0) return { ok: false, reason: GOAL_REFUSAL.notPositive };
  if (unreached(open).length >= MAX_GOALS) return { ok: false, reason: GOAL_REFUSAL.tooMany };
  return {
    ok: true,
    goal: {
      id,
      label: label.trim(),
      targetMinor,
      openedDay,
      ...(itemId === undefined ? {} : { itemId }),
    },
  };
}

/** Goals still being saved for. */
export function unreached(goals: readonly Goal[]): readonly Goal[] {
  return goals.filter((goal) => goal.reachedDay === undefined);
}

/** How a goal is doing against the pot. */
export interface GoalProgress {
  readonly goal: Goal;
  /** Nought to one, for the bar. */
  readonly fraction: number;
  /** What is still needed. Nought once it is reached. */
  readonly shortMinor: number;
  readonly reached: boolean;
  /**
   * Days until it is reached at the player's saving rate, or `Infinity`.
   *
   * This is the line that makes a goal work: "nine days at this rate" is a
   * sentence a player can decide something about.
   */
  readonly daysAway: number;
}

export function goalProgress(goal: Goal, potMinor: number, savedPerDayMinor = 0): GoalProgress {
  const reached = potMinor >= goal.targetMinor;
  const shortMinor = Math.max(0, goal.targetMinor - potMinor);
  const daysAway = reached
    ? 0
    : savedPerDayMinor <= 0
      ? Number.POSITIVE_INFINITY
      : Math.ceil(shortMinor / savedPerDayMinor);
  return {
    goal,
    fraction: Math.min(1, Math.max(0, potMinor / goal.targetMinor)),
    shortMinor,
    reached,
    daysAway,
  };
}

/**
 * Mark a goal reached, once.
 *
 * Reaching it is not spending it: the coins stay in the Stash until the
 * player takes them out, so a goal reached and a goal spent are two
 * different days in the Trail.
 */
export function reachGoal(goal: Goal, potMinor: number, today: number): Goal {
  if (goal.reachedDay !== undefined) return goal;
  if (potMinor < goal.targetMinor) return goal;
  return { ...goal, reachedDay: today };
}

/**
 * The pot, shared between the open goals: each coin counts towards one goal.
 *
 * Every goal used to be measured against the whole pot, so 200 Coins in the
 * Stash showed two 200-Coin goals as both reached. The cheapest goal fills
 * first, so the next thing reached is the next thing the pot can buy. A
 * reached goal holds on to its coins until they leave the Stash.
 */
export function potShares(goals: readonly Goal[], potMinor: number): ReadonlyMap<number, number> {
  const shares = new Map<number, number>();
  /* A reached goal keeps its coins in the pot until they are taken out. */
  const kept = goals
    .filter((goal) => goal.reachedDay !== undefined)
    .reduce((sum, goal) => sum + goal.targetMinor, 0);
  let left = Math.max(0, potMinor - kept);
  const order = [...unreached(goals)].sort((a, b) => a.targetMinor - b.targetMinor || a.id - b.id);
  for (const goal of order) {
    const share = Math.min(goal.targetMinor, left);
    shares.set(goal.id, share);
    left -= share;
  }
  return shares;
}

/** The goal closest to being reached: the one worth showing on the Jar. */
export function nearestGoal(goals: readonly Goal[], potMinor: number): GoalProgress | undefined {
  const open = unreached(goals);
  if (open.length === 0) return undefined;
  const shares = potShares(goals, potMinor);
  return open
    .map((goal) => goalProgress(goal, shares.get(goal.id) ?? 0))
    .sort((a, b) => b.fraction - a.fraction || a.goal.id - b.goal.id)[0];
}
