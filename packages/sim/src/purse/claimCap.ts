/**
 * The most a browser's old balance may be claimed for when the purse moves
 * to the server.
 *
 * The balance a browser states is a number in its own storage, so it is
 * believed only as far as an honest player could have got. That is the
 * starting purse plus `PURSE_SERVER.claimDays` days of doing everything a
 * day holds: a full house of chores at the chore wage, the bonus for the
 * day, and the day's proper shifts at the average shift's plain pay. Worked
 * out from the economy and work tables, so changing a wage changes the cap
 * with it and nobody has to remember to.
 *
 * What is left out, on purpose: the quality bonus and the roster bonus,
 * which an honest player sometimes gets and a typed number always claims;
 * and odd jobs, which are what a day holds instead of shifts, not as well.
 */

import { DAY_CHORE_TARGET, PURSE, PURSE_SERVER, SHIFTS, WORK } from '@roomate/content';

/** What chores can put in the purse in one day. */
function choreDayMinor(): number {
  return DAY_CHORE_TARGET * PURSE.choreWage + PURSE.dayBonus;
}

/** What a day of proper shifts pays, at the average shift's plain pay. */
function workDayMinor(): number {
  if (SHIFTS.length === 0) return 0;
  const total = SHIFTS.reduce((sum, shift) => sum + shift.payMinor, 0);
  return Math.round((total / SHIFTS.length) * WORK.shiftsPerDay);
}

/** The starting purse plus `PURSE_SERVER.claimDays` honest days. */
export function honestClaimCapMinor(): number {
  return PURSE.start + PURSE_SERVER.claimDays * (choreDayMinor() + workDayMinor());
}
