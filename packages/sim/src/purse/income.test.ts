/**
 * What a day is worth before and after the server pays for work.
 *
 * Worked out from the content tables, never by hand. "Before" is the
 * device's own payslip, with its shares for how the shift went, for being on
 * the Roster and for standing. "After" is the server's rule. The ruling of
 * 22 December 2026: if a normal day falls by more than about a tenth, the
 * base wages in content go up to make it whole.
 *
 * The figures are whole Coins and written out, so a change to any table that
 * moves a player's income fails here with the new number.
 */

import { describe, expect, it } from 'vitest';
import {
  COIN_MINOR,
  DAY_CHORE_TARGET,
  ODD_JOBS,
  PURSE,
  PURSE_SERVER,
  ROSTERS,
  SHIFTS,
  WORK,
  type BeatGrade,
} from '@roomate/content';
import { payForShift, settledWage } from '../work/shifts.js';
import type { PastEarning } from './rule.js';
import { STARTER_PURSE_RULES } from './starter.js';

interface Day {
  readonly name: string;
  readonly grades: readonly BeatGrade[];
  /** Shifts worked at every place before this day. */
  readonly standing: number;
  readonly rostered: boolean;
  readonly oddJobs: number;
  /** Shifts of the day started late. */
  readonly late?: number;
}

const HALL = ROSTERS[0];
if (HALL === undefined) throw new Error('no Roster');
const FLAT = DAY_CHORE_TARGET * PURSE.choreWage + PURSE.dayBonus;

/** Every pair of shifts a day can hold, the rostered one among them when there is a Roster. */
function pairs(rostered: boolean): (typeof SHIFTS)[] {
  const found: (typeof SHIFTS)[] = [];
  SHIFTS.forEach((a, i) => {
    SHIFTS.slice(i + 1).forEach((b) => {
      if (rostered && a.id !== HALL?.expectsShiftId && b.id !== HALL?.expectsShiftId) return;
      found.push([a, b]);
    });
  });
  return found;
}

const oddPay = (count: number): number => {
  const average = ODD_JOBS.reduce((sum, job) => sum + job.payMinor, 0) / ODD_JOBS.length;
  return average * count;
};

function beforeMinor(day: Day): number {
  const days = pairs(day.rostered).map((pair) =>
    pair.reduce((sum, shift, index) => {
      const slip = payForShift(shift, {
        minutesLate: index < (day.late ?? 0) ? 30 : 0,
        grades: day.grades,
        rostered: day.rostered && shift.id === HALL?.expectsShiftId,
        shiftsHere: day.standing,
      });
      return sum + slip.payMinor;
    }, 0),
  );
  const work = days.reduce((sum, pay) => sum + pay, 0) / days.length;
  return work + (day.rostered ? (HALL?.dailyMinor ?? 0) : 0) + oddPay(day.oddJobs) + FLAT;
}

function afterMinor(day: Day): number {
  const days = pairs(day.rostered).map((pair) => {
    const earned: PastEarning[] = [];
    for (const shift of SHIFTS) {
      for (let n = 0; n < day.standing; n += 1)
        earned.push({ type: 'shift', id: shift.id, day: n });
    }
    const paid = (type: string, id: string): number => {
      const quote = STARTER_PURSE_RULES.earn[type]?.(
        { type, id, count: 1, params: {}, dayKey: '2026-12-22' },
        { balanceMinor: 0, life: 1, owned: {}, day: 1000, earned },
      );
      if (quote === undefined || !quote.ok) throw new Error(`${type} ${id} was refused`);
      earned.push({ type, id, day: 1000 });
      return quote.amountMinor;
    };
    const work = pair.reduce((sum, shift) => sum + paid('shift', shift.id), 0);
    return work + (day.rostered ? paid('roster', HALL?.id ?? '') : 0);
  });
  const work = days.reduce((sum, pay) => sum + pay, 0) / days.length;
  return work + oddPay(day.oddJobs) + FLAT;
}

const whole = (minor: number): number => Math.round(minor / COIN_MINOR);

/** Two shifts, one odd job, a full house of chores, played as most people play. */
const NORMAL: Day = {
  name: 'a normal day',
  grades: ['good', 'good', 'fine'],
  standing: 0,
  rostered: false,
  oddJobs: 1,
};

const DAYS: readonly Day[] = [
  NORMAL,
  { ...NORMAL, name: 'played perfectly', grades: ['good', 'good', 'good'] },
  { ...NORMAL, name: 'played badly', grades: ['poor', 'poor', 'poor'] },
  { ...NORMAL, name: 'late to both', late: 2 },
  { ...NORMAL, name: 'on the Roster', rostered: true },
  { ...NORMAL, name: 'an old hand, on the Roster', rostered: true, standing: 15 },
];

describe('a day of work, before and after the server pays for it', () => {
  it('comes to this', () => {
    const table = DAYS.map((day) => {
      const before = beforeMinor(day);
      const after = afterMinor(day);
      return {
        day: day.name,
        before: whole(before),
        after: whole(after),
        change: `${((after / before - 1) * 100).toFixed(1)}%`,
      };
    });
    expect(table).toEqual([
      { day: 'a normal day', before: 729, after: 677, change: '-7.2%' },
      { day: 'played perfectly', before: 758, after: 677, change: '-10.7%' },
      { day: 'played badly', before: 595, after: 677, change: '13.7%' },
      { day: 'late to both', before: 592, after: 677, change: '14.4%' },
      { day: 'on the Roster', before: 861, after: 772, change: '-10.4%' },
      { day: 'an old hand, on the Roster', before: 966, after: 859, change: '-11.1%' },
    ]);
  });

  it('leaves a normal day within a tenth of what it was', () => {
    expect(afterMinor(NORMAL) / beforeMinor(NORMAL)).toBeGreaterThan(0.9);
  });

  it('never runs into the hourly ceiling, on the best three days there are', () => {
    // A sim day is 36 real minutes, so one hour can touch three of them.
    const top = [...SHIFTS].sort((a, b) => b.payMinor - a.payMinor).slice(0, WORK.shiftsPerDay);
    const shifts = top.reduce((sum, shift) => sum + settledWage(shift, 1000), 0);
    const odd = ODD_JOBS.map((job) => job.payMinor).sort((a, b) => b - a);
    const best =
      shifts +
      (HALL?.dailyMinor ?? 0) +
      odd.slice(0, WORK.oddJobsPerDay).reduce((sum, pay) => sum + pay, 0) +
      FLAT;
    expect(PURSE_SERVER.earnPerHourMinor).toBeGreaterThanOrEqual(best * 3);
    // And no more than a twentieth above it: a wage or the ceiling moved alone fails here.
    expect(PURSE_SERVER.earnPerHourMinor).toBeLessThanOrEqual(best * 3 * 1.05);
  });
});
