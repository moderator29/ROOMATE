import { describe, expect, it } from 'vitest';
import { DAY_CHORE_TARGET, PURSE, PURSE_SERVER, SHIFTS, WORK } from '@roomate/content';

/**
 * How far the claim cap and honest earning have drifted apart.
 *
 * The cap is a number of its own (ruling of 22 December 2026): it does not
 * follow a wage. This works out what three honest days come to on today's
 * tables and states the difference. When a wage moves, change `DRIFT_MINOR`
 * here to the new figure and say so in `docs/DECISIONS.md`; the cap moves
 * only if somebody decides it should.
 */
const DRIFT_MINOR = 0;

describe('the claim cap', () => {
  it('stands where it was set, this far from three honest days', () => {
    const chores = DAY_CHORE_TARGET * PURSE.choreWage + PURSE.dayBonus;
    const averageShift = SHIFTS.reduce((sum, shift) => sum + shift.payMinor, 0) / SHIFTS.length;
    const work = Math.round(averageShift * WORK.shiftsPerDay);
    const threeDays = PURSE.start + 3 * (chores + work);
    expect(PURSE_SERVER.claimCapMinor).toBe(226_001);
    expect(threeDays - PURSE_SERVER.claimCapMinor).toBe(DRIFT_MINOR);
  });
});
