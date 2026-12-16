import { describe, expect, it } from 'vitest';
import {
  GOAL_REFUSAL,
  MAX_GOALS,
  goalProgress,
  nearestGoal,
  openGoal,
  potShares,
  reachGoal,
  unreached,
  type Goal,
} from './goals.js';

function chair(): Goal {
  const made = openGoal(1, 'A better chair', 140_000, 3, [], 'armchair');
  if (!made.ok) throw new Error(made.reason);
  return made.goal;
}

describe('opening a goal', () => {
  it('keeps the name, the target and the thing it is for', () => {
    const goal = chair();
    expect(goal.label).toBe('A better chair');
    expect(goal.targetMinor).toBe(140_000);
    expect(goal.itemId).toBe('armchair');
    expect(goal.reachedDay).toBeUndefined();
  });

  it('trims a name and refuses an empty one', () => {
    const made = openGoal(1, '  Rent buffer  ', 1_000, 1);
    if (!made.ok) throw new Error(made.reason);
    expect(made.goal.label).toBe('Rent buffer');
    expect(openGoal(2, '   ', 1_000, 1).ok).toBe(false);
  });

  it('refuses nonsense targets', () => {
    expect(openGoal(1, 'Nothing', 0, 1).ok).toBe(false);
    expect(openGoal(1, 'Nothing', -5, 1).ok).toBe(false);
    expect(openGoal(1, 'Nothing', 1.5, 1).ok).toBe(false);
  });

  it('stops a plan becoming a list', () => {
    const open = Array.from({ length: MAX_GOALS }, (_, i) => ({
      id: i + 1,
      label: `Goal ${i + 1}`,
      targetMinor: 1_000,
      openedDay: 1,
    }));
    const refused = openGoal(99, 'One more', 1_000, 2, open);
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.reason).toBe(GOAL_REFUSAL.tooMany);
  });

  it('lets a new one open once an old one is reached', () => {
    const open = Array.from({ length: MAX_GOALS }, (_, i) => ({
      id: i + 1,
      label: `Goal ${i + 1}`,
      targetMinor: 1_000,
      openedDay: 1,
      ...(i === 0 ? { reachedDay: 4 } : {}),
    }));
    expect(unreached(open)).toHaveLength(MAX_GOALS - 1);
    expect(openGoal(99, 'One more', 1_000, 5, open).ok).toBe(true);
  });
});

describe('how a goal is doing', () => {
  it('measures the pot against the target', () => {
    const p = goalProgress(chair(), 70_000);
    expect(p.fraction).toBe(0.5);
    expect(p.shortMinor).toBe(70_000);
    expect(p.reached).toBe(false);
  });

  it('never runs the bar past its end, or below nothing', () => {
    expect(goalProgress(chair(), 999_999).fraction).toBe(1);
    expect(goalProgress(chair(), 0).fraction).toBe(0);
  });

  it('is reached once the pot covers it exactly', () => {
    expect(goalProgress(chair(), 140_000).reached).toBe(true);
    expect(goalProgress(chair(), 139_999).reached).toBe(false);
  });

  it('says how many days away at a rate, rounding up', () => {
    expect(goalProgress(chair(), 0, 20_000).daysAway).toBe(7);
    expect(goalProgress(chair(), 0, 30_000).daysAway).toBe(5);
  });

  it('is never away at all once it is reached', () => {
    expect(goalProgress(chair(), 140_000, 0).daysAway).toBe(0);
  });

  it('is forever away when nothing is being put by', () => {
    expect(goalProgress(chair(), 1_000, 0).daysAway).toBe(Number.POSITIVE_INFINITY);
  });
});

describe('reaching one', () => {
  it('stamps the day it was reached', () => {
    expect(reachGoal(chair(), 140_000, 9).reachedDay).toBe(9);
  });

  it('does nothing while the pot is short', () => {
    expect(reachGoal(chair(), 139_000, 9).reachedDay).toBeUndefined();
  });

  it('CANNOT BE REACHED TWICE', () => {
    // Reaching a goal is a celebration and a line in the Trail. Stamping it
    // again on a later day would fire both a second time.
    const once = reachGoal(chair(), 140_000, 9);
    expect(reachGoal(once, 999_999, 20).reachedDay).toBe(9);
  });

  it('does not spend the coins: they stay in the pot', () => {
    // Reached and spent are two different days.
    const once = reachGoal(chair(), 140_000, 9);
    expect(goalProgress(once, 140_000).reached).toBe(true);
  });
});

describe('the one worth showing on the Jar', () => {
  const goals: readonly Goal[] = [
    { id: 1, label: 'A better chair', targetMinor: 140_000, openedDay: 1 },
    { id: 2, label: 'A rug', targetMinor: 20_000, openedDay: 1 },
    { id: 3, label: 'Done already', targetMinor: 100, openedDay: 1, reachedDay: 2 },
  ];

  it('is the closest one still open', () => {
    expect(nearestGoal(goals, 10_000)?.goal.id).toBe(2);
  });

  it('ignores the ones already reached', () => {
    expect(nearestGoal([goals[2] as Goal], 10_000)).toBeUndefined();
  });

  it('has nothing to show when nothing is being saved for', () => {
    expect(nearestGoal([], 10_000)).toBeUndefined();
  });
});

describe('one pot, shared between the goals', () => {
  const goals: readonly Goal[] = [
    { id: 1, label: 'A better chair', targetMinor: 140_000, openedDay: 1 },
    { id: 2, label: 'A rug', targetMinor: 20_000, openedDay: 2 },
    { id: 3, label: 'Another rug', targetMinor: 20_000, openedDay: 3 },
    { id: 4, label: 'Done already', targetMinor: 100, openedDay: 1, reachedDay: 2 },
  ];

  it('never counts the same coins twice', () => {
    /* The reached goal keeps its 100 in the pot; the rest is shared once. */
    const shares = potShares(goals, 30_100);
    expect(shares.get(2)).toBe(20_000);
    expect(shares.get(3)).toBe(10_000);
    expect(shares.get(1)).toBe(0);
    expect([...shares.values()].reduce((a, b) => a + b, 0)).toBe(30_000);
    expect(shares.has(4)).toBe(false);
  });

  it('fills the cheapest goal first, and only reaches what the pot covers', () => {
    const shares = potShares(goals, 20_100);
    expect(goalProgress(goals[1] as Goal, shares.get(2) ?? 0).reached).toBe(true);
    expect(goalProgress(goals[2] as Goal, shares.get(3) ?? 0).reached).toBe(false);
  });

  it('shows the closest goal on its own share of the pot', () => {
    expect(nearestGoal(goals, 30_100)?.goal.id).toBe(2);
    expect(nearestGoal(goals.slice(0, 1).concat(goals.slice(2, 3)), 25_000)?.fraction).toBe(1);
  });
});
