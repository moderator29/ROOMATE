/**
 * The most a browser's old balance may be claimed for when the purse moves
 * to the server.
 *
 * The balance a browser states is a number in its own storage, so it is
 * believed only as far as an honest player could have got. That is the
 * starting purse plus what the purse can earn in `PURSE_SERVER.claimDays`
 * days of doing everything: a full house of chores each day at the chore
 * wage, and the bonus for the day. Worked out from the economy tables, so
 * changing a wage changes the cap with it and nobody has to remember to.
 */

import { DAY_CHORE_TARGET, PURSE, PURSE_SERVER } from '@roomate/content';

/** What the purse can earn in one day of doing everything. */
export function honestDayEarningsMinor(): number {
  return DAY_CHORE_TARGET * PURSE.choreWage + PURSE.dayBonus;
}

/** The starting purse plus `PURSE_SERVER.claimDays` honest days. */
export function honestClaimCapMinor(): number {
  return PURSE.start + PURSE_SERVER.claimDays * honestDayEarningsMinor();
}
