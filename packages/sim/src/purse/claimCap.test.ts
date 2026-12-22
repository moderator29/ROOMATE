import { describe, expect, it } from 'vitest';
import { DAY_CHORE_TARGET, PURSE, PURSE_SERVER, SHIFTS, WORK } from '@roomate/content';
import { honestClaimCapMinor } from './claimCap.js';

describe('the claim cap', () => {
  it('is the starting purse plus seven days of chores and shifts, from the tables', () => {
    expect(PURSE_SERVER.claimDays).toBe(7);
    const chores = DAY_CHORE_TARGET * PURSE.choreWage + PURSE.dayBonus;
    const averageShift = SHIFTS.reduce((sum, shift) => sum + shift.payMinor, 0) / SHIFTS.length;
    const work = Math.round(averageShift * WORK.shiftsPerDay);
    expect(honestClaimCapMinor()).toBe(PURSE.start + 7 * (chores + work));
  });

  it('is a whole number of minor units, above the start, and never a typed figure', () => {
    const cap = honestClaimCapMinor();
    expect(Number.isInteger(cap)).toBe(true);
    expect(cap).toBeGreaterThan(PURSE.start);
    // A check on the tables, not a second definition: today they come to
    // this, and if a wage changes this line is what says the cap moved.
    expect(cap).toBe(484_669);
  });

  it('is below a week of every shift at its best pay with every bonus', () => {
    const best = Math.max(...SHIFTS.map((shift) => shift.payMinor));
    const ceiling =
      PURSE.start +
      7 *
        (DAY_CHORE_TARGET * PURSE.choreWage +
          PURSE.dayBonus +
          (best * WORK.shiftsPerDay * WORK.qualityCeilingPct * WORK.rosterBonusPct) / 10_000);
    expect(honestClaimCapMinor()).toBeLessThan(ceiling);
  });
});
