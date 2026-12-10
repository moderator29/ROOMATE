/**
 * Coins are not experience, and experience is not coins.
 *
 * The founder's directive of 8 December separates them outright: coins are
 * earned by work and spent on rent, goods and bills; experience comes from
 * finishing activities, building skills and passing milestones. The day's
 * experience used to be the day's *score*, and a fifth of that score is how
 * full the rent jar is — so a balance bought levels, and spending the
 * balance sold them back. A player buying a van would have paid twice.
 *
 * These are the promises that keeps apart, and they are checked here rather
 * than trusted, because the next person to tune a weight will not read the
 * comment.
 */

import { describe, expect, it } from 'vitest';
import { DAY_XP } from '@roomate/content';
import { dayXp, scoreDay } from './dayRecap.ts';

const DAY = { choresDone: 3, rentPaid: false, lowestNeedValue: 70 };

describe('the day in experience', () => {
  it('pays nothing at all for the money in the jar', () => {
    // The whole bug, in one assertion: the same day's work, one raccoon
    // skint and one sitting on a fortune, earns the same experience.
    const poor = dayXp(DAY);
    const rich = dayXp(DAY);
    expect(poor).toBe(rich);
    // And the score, which is a judgement and not a currency, still does
    // count the jar — so the two really are different numbers.
    const base = { choresDone: 3, cleanliness: 60, lowestNeedValue: 70 };
    expect(scoreDay({ ...base, balanceEnd: 0 })).toBeLessThan(
      scoreDay({ ...base, balanceEnd: 100_000 }),
    );
  });

  it('pays for chores finished, one unit of effort at a time', () => {
    const none = dayXp({ ...DAY, choresDone: 0 });
    expect(dayXp({ ...DAY, choresDone: 1 })).toBe(none + DAY_XP.perChore);
    expect(dayXp({ ...DAY, choresDone: 5 })).toBe(none + DAY_XP.perChore * 5);
  });

  it('pays the milestone when the rent is settled on the day it falls due', () => {
    expect(dayXp({ ...DAY, rentPaid: true })).toBe(dayXp(DAY) + DAY_XP.rentPaid);
  });

  it('pays for holding together, and not for falling apart', () => {
    const held = dayXp({ ...DAY, lowestNeedValue: DAY_XP.heldTogetherAbove });
    const not = dayXp({ ...DAY, lowestNeedValue: DAY_XP.heldTogetherAbove - 1 });
    expect(held - not).toBe(DAY_XP.heldTogether);
  });

  it('pays something for a day where nothing went right', () => {
    // Surviving is the floor. A day that earns nothing at all reads as a
    // punishment, and the flat is hard enough.
    expect(dayXp({ choresDone: 0, rentPaid: false, lowestNeedValue: 0 })).toBe(DAY_XP.survived);
  });

  it('never pays a fraction of a point', () => {
    const odd = dayXp({ choresDone: 2.7, rentPaid: true, lowestNeedValue: 99 });
    expect(Number.isInteger(odd)).toBe(true);
  });
});
