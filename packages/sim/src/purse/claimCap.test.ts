import { describe, expect, it } from 'vitest';
import { DAY_CHORE_TARGET, PURSE, PURSE_SERVER, coins } from '@roomate/content';
import { honestClaimCapMinor, honestDayEarningsMinor } from './claimCap.js';

describe('the claim cap', () => {
  it('is the starting purse plus seven days of doing everything', () => {
    expect(PURSE_SERVER.claimDays).toBe(7);
    expect(honestDayEarningsMinor()).toBe(DAY_CHORE_TARGET * PURSE.choreWage + PURSE.dayBonus);
    expect(honestClaimCapMinor()).toBe(PURSE.start + 7 * honestDayEarningsMinor());
  });

  it("comes to 2,000 Coin on today's tables, about six times the start", () => {
    // A check on the tables, not a second definition: if a wage changes this
    // line is what says the cap moved, and by how much.
    expect(honestClaimCapMinor()).toBe(coins(2000));
    expect(honestClaimCapMinor() / PURSE.start).toBeLessThan(7);
    expect(honestClaimCapMinor()).toBeGreaterThan(PURSE.start);
  });
});
