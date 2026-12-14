import { describe, expect, it } from 'vitest';
import {
  addXp,
  levelBar,
  levelFor,
  newProgress,
  newStreak,
  nextStop,
  road,
  streakAlive,
  touchStreak,
  xpForLevel,
  type Milestone,
} from './progress.js';
import { XP_BASE } from '@roomate/content';

describe('levels', () => {
  it('starts everybody at one', () => {
    expect(levelFor(0)).toBe(1);
    expect(levelFor(-50)).toBe(1);
    expect(newProgress().xp).toBe(0);
  });

  it('costs more for each level than the one before', () => {
    const steps = [2, 3, 4, 5, 6].map((n) => xpForLevel(n) - xpForLevel(n - 1));
    for (let i = 1; i < steps.length; i += 1) {
      expect(steps[i] ?? 0).toBeGreaterThan(steps[i - 1] ?? 0);
    }
  });

  it('agrees with itself in both directions', () => {
    for (let level = 1; level <= 20; level += 1) {
      expect(levelFor(xpForLevel(level))).toBe(level);
      expect(levelFor(xpForLevel(level) - 1)).toBe(Math.max(1, level - 1));
    }
  });

  it('reaches level two on the first hundred and twenty', () => {
    expect(levelFor(XP_BASE - 1)).toBe(1);
    expect(levelFor(XP_BASE)).toBe(2);
  });

  it('fills the ring from nought to one within a level', () => {
    const bar = levelBar(XP_BASE);
    expect(bar.level).toBe(2);
    expect(bar.into).toBe(0);
    expect(bar.fraction).toBe(0);
    expect(levelBar(XP_BASE + bar.span / 2).fraction).toBeCloseTo(0.5);
  });
});

describe('awarding experience', () => {
  it('adds it up', () => {
    expect(addXp(newProgress(), 30).progress.xp).toBe(30);
  });

  it('ignores nothing and nonsense', () => {
    expect(addXp(newProgress(), 0).progress.xp).toBe(0);
    expect(addXp(newProgress(), -10).progress.xp).toBe(0);
    expect(addXp(newProgress(), Number.NaN).progress.xp).toBe(0);
  });

  it('CELEBRATES A LEVEL EXACTLY ONCE', () => {
    // A level-up that fires on every award would put a card over the game
    // every few seconds.
    const up = addXp(newProgress(), XP_BASE);
    expect(up.levelledTo).toBe(2);
    const after = addXp(up.progress, 10);
    expect(after.levelledTo).toBeUndefined();
  });
});

describe('nights in a row', () => {
  it('has not started before the first day', () => {
    expect(newStreak().days).toBe(0);
    expect(streakAlive(newStreak(), 1)).toBe(false);
  });

  it('counts the first day as one, and that is growth', () => {
    const first = touchStreak(newStreak(), 5);
    expect(first.streak.days).toBe(1);
    expect(first.grew).toBe(true);
    expect(first.broke).toBe(false);
  });

  it('grows on the next day', () => {
    const first = touchStreak(newStreak(), 5);
    const second = touchStreak(first.streak, 6);
    expect(second.streak.days).toBe(2);
    expect(second.grew).toBe(true);
  });

  it('IGNORES THE SAME DAY TWICE', () => {
    // Called from a screen that may mount more than once. Playing twice on
    // day nine does not make it day ten.
    const first = touchStreak(newStreak(), 9);
    const again = touchStreak(first.streak, 9);
    expect(again.streak.days).toBe(1);
    expect(again.grew).toBe(false);
  });

  it('DOES NOT CALL A BROKEN RUN A GROWN ONE', () => {
    // `grew` drives a "+1 night" toast. Firing it on the night a run is lost
    // congratulates the player for missing a day.
    let streak = touchStreak(newStreak(), 1).streak;
    streak = touchStreak(streak, 2).streak;
    const broken = touchStreak(streak, 9);
    expect(broken.grew).toBe(false);
    expect(broken.broke).toBe(true);
  });

  it('counts a lost run of one as broken too', () => {
    const one = touchStreak(newStreak(), 1).streak;
    expect(touchStreak(one, 5).broke).toBe(true);
  });

  it('starts over after a gap, and says so', () => {
    let streak = touchStreak(newStreak(), 1).streak;
    streak = touchStreak(streak, 2).streak;
    streak = touchStreak(streak, 3).streak;
    const broken = touchStreak(streak, 8);
    expect(broken.streak.days).toBe(1);
    expect(broken.broke).toBe(true);
  });

  it('remembers the best run even after one breaks', () => {
    let streak = touchStreak(newStreak(), 1).streak;
    streak = touchStreak(streak, 2).streak;
    streak = touchStreak(streak, 3).streak;
    expect(touchStreak(streak, 90).streak.best).toBe(3);
  });

  it('is still alive the day after, and gone the day after that', () => {
    const streak = touchStreak(newStreak(), 10).streak;
    expect(streakAlive(streak, 11)).toBe(true);
    expect(streakAlive(streak, 12)).toBe(false);
  });
});

describe('mileposts', () => {
  const stops: readonly Milestone[] = [
    { id: 'first-rent', label: 'Paid rent on time', metric: 'rentPaid', at: 1 },
    { id: 'tidy', label: 'Ten chores done', metric: 'choresDone', at: 10 },
    { id: 'rich', label: 'Put a thousand by', metric: 'stashMinor', at: 100_000 },
  ];

  it('marks what the player has passed', () => {
    const walked = road(stops, { rentPaid: 2, choresDone: 4 });
    expect(walked.find((s) => s.milestone.id === 'first-rent')?.done).toBe(true);
    expect(walked.find((s) => s.milestone.id === 'tidy')?.done).toBe(false);
  });

  it('puts what is done first, then what is closest', () => {
    const walked = road(stops, { rentPaid: 2, choresDone: 4, stashMinor: 0 });
    expect(walked[0]?.milestone.id).toBe('first-rent');
    expect(walked[1]?.milestone.id).toBe('tidy');
  });

  it('measures how far through an unfinished stop the player is', () => {
    const walked = road(stops, { choresDone: 5 });
    expect(walked.find((s) => s.milestone.id === 'tidy')?.fraction).toBe(0.5);
  });

  it('never runs a bar past its end', () => {
    const walked = road(stops, { choresDone: 50 });
    expect(walked.find((s) => s.milestone.id === 'tidy')?.fraction).toBe(1);
  });

  it('treats a missing counter as nought rather than failing', () => {
    expect(road(stops, {}).every((stop) => !stop.done)).toBe(true);
  });

  it('names the one stop worth showing', () => {
    expect(nextStop(road(stops, { rentPaid: 1, choresDone: 9 }))?.milestone.id).toBe('tidy');
  });

  it('has nothing left to show once the road is walked', () => {
    expect(
      nextStop(road(stops, { rentPaid: 9, choresDone: 99, stashMinor: 999_999 })),
    ).toBeUndefined();
  });
});
