/**
 * What work pays when the server pays it.
 *
 * Coin follows what the server can count, never what a device claims. The
 * wage is the one on the job's own card, raised by the rung this player has
 * reached at that place, and the rung is counted from the shifts the server
 * itself has settled there. How well the shift was played, how late it was
 * started and any score sent with it are not read: they are the device's
 * word, and they earn experience and standing's look, not Coin.
 *
 * A day here is the purse's own (`PurseSight.day`), which runs on the
 * server's clock. A device that moves its own clock on moves nothing here.
 */

import { WORK, oddJobById, rosterById, shiftById } from '@roomate/content';
import { settledWage } from '../work/shifts.js';
import type { PastEarning, PurseQuote, PurseRule, PurseSight } from './rule.js';

const NO: PurseQuote = { ok: false, code: 'unknown' };
const FULL: PurseQuote = { ok: false, code: 'limit' };

function today(sight: Pick<PurseSight, 'earned' | 'day'>, type: string): readonly PastEarning[] {
  return sight.earned.filter((line) => line.type === type && line.day === sight.day);
}

/** How much paid work the purse's day still holds. The rules below refuse at nought. */
export function paidWorkLeft(sight: Pick<PurseSight, 'earned' | 'day'>): {
  readonly shifts: number;
  readonly oddJobs: number;
} {
  const left = (type: string, most: number): number =>
    Math.max(0, most - today(sight, type).length);
  return {
    shifts: left('shift', WORK.shiftsPerDay),
    oddJobs: left('odd-job', WORK.oddJobsPerDay),
  };
}

/** One shift worked: a set wage for the shift and the rung, two a day. */
export const shiftRule: PurseRule = (ask, sight) => {
  const shift = shiftById(ask.id);
  if (shift === undefined) return NO;
  if (ask.count !== 1) return { ok: false, code: 'invalid' };
  if (paidWorkLeft(sight).shifts === 0) return FULL;
  const settledHere = sight.earned.filter(
    (line) => line.type === 'shift' && shiftById(line.id)?.placeId === shift.placeId,
  ).length;
  return { ok: true, amountMinor: settledWage(shift, settledHere), label: shift.name };
};

/** One odd job: the rate on the card, four a day. */
export const oddJobRule: PurseRule = (ask, sight) => {
  const job = oddJobById(ask.id);
  if (job === undefined) return NO;
  if (ask.count !== 1) return { ok: false, code: 'invalid' };
  if (paidWorkLeft(sight).oddJobs === 0) return FULL;
  return { ok: true, amountMinor: job.payMinor, label: job.name };
};

/**
 * A day on the Roster: once a day, whichever Roster, and never for a day
 * that has gone by unasked.
 *
 * Whether the expected shift was turned up for is the server's own count: a
 * shift it settled today. Without one the day is docked, and after the
 * misses a Roster forgives it pays nothing until that shift is worked
 * again. Misses are the docked days since the last time it was.
 */
export const rosterRule: PurseRule = (ask, sight) => {
  const roster = rosterById(ask.id);
  if (roster === undefined) return NO;
  if (ask.count !== 1) return { ok: false, code: 'invalid' };
  if (today(sight, 'roster').length >= WORK.rosterDaysPerDay) return FULL;
  const turnedUp = today(sight, 'shift').some((line) => line.id === roster.expectsShiftId);
  if (turnedUp) return { ok: true, amountMinor: roster.dailyMinor, label: roster.name };
  let missed = 0;
  let workedOn = 0;
  for (const line of sight.earned) {
    if (line.type === 'shift' && line.id === roster.expectsShiftId) {
      missed = 0;
      workedOn = line.day;
    }
    if (line.type === 'roster' && line.id === roster.id && line.day !== workedOn) missed += 1;
  }
  if (missed >= WORK.missesAllowed) return FULL;
  const docked = roster.dailyMinor - Math.min(roster.dailyMinor, WORK.missDockMinor);
  return docked > 0 ? { ok: true, amountMinor: docked, label: roster.name } : FULL;
};
