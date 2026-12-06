/**
 * The point of the work lane, as a test: can a worked week pay the rent?
 *
 * Rent is 1200 Coins every seventh day and a new tenant opens the week with
 * 250. The tuning in `packages/content/src/work/jobs.ts` is only right if a
 * raccoon who works sensibly clears the rent with a little over, and one who
 * ignores work does not clear it at all. Both halves are asserted here, and
 * every Coin moves through the wallet model's own functions, so the week is
 * played rather than estimated.
 *
 * The arithmetic each case comes to is written into the expectations, so a
 * retune that breaks the week fails here with the number it broke.
 */

import { describe, expect, it } from 'vitest';
import {
  ECONOMY,
  PURSE,
  WORK,
  coins,
  documentById,
  oddJobById,
  rosterById,
  shiftById,
  type BeatGrade,
  type HeldDocument,
} from '@roomate/content';
import { canAfford, debit, credit, openWallet, type Wallet } from '../economy/wallet.js';
import { closeRosterDay, rosterCovers, signOn, type RosterState } from './roster.js';
import { payForOddJob, payForShift } from './shifts.js';

const DAYS = ECONOMY.rentEveryDays;
const RENT = ECONOMY.rentAmount;

/** A table row the tests cannot run without. Keeps the narrowing honest. */
function need<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`the work tables lost ${what}`);
  return value;
}

const PERMIT = need(documentById('work-permit'), 'the work permit');
const PORTER = need(shiftById('hall-porter'), 'the hall porter');
const SORTER = need(shiftById('crate-sort'), 'the crate sorter');
const BINS = need(oddJobById('shift-the-bins'), 'the bins');
const CRATES = need(oddJobById('carry-crates'), 'the crates');
const HALL = need(rosterById('hall-books'), 'the hall books');

const RESIDENT: HeldDocument = { id: 'resident-card', issuedDay: 1 };
const HELD_PERMIT: HeldDocument = { id: 'work-permit', issuedDay: 1 };

/** How a week is played. Everything a player decides, and nothing else. */
interface WeekPlan {
  /** Which days of the seven a proper shift was worked. */
  readonly shiftDays: readonly number[];
  /** True when every one of those shifts was started late. */
  readonly late?: boolean;
  /** How the beats went, the same way every shift. */
  readonly grades: readonly BeatGrade[];
  /** Odd jobs taken each day. */
  readonly oddPerDay: number;
  /** Chores finished each day: the income that already existed before work. */
  readonly choresPerDay: number;
  /** Sign on to the hall's Roster on day one. */
  readonly roster?: boolean;
  /** Days the rostered shift was missed, counted against the Roster. */
  readonly missRoster?: boolean;
}

interface WeekResult {
  readonly wallet: Wallet;
  readonly earnedMinor: number;
  readonly paidRent: boolean;
  readonly leftMinor: number;
}

const ODD_ROUND = [BINS, CRATES] as const;

/**
 * Play a week and try to pay the rent on the seventh day.
 *
 * The wallet is the simulation's: every wage is a `credit`, the permit and
 * the rent are `debit`s, and nothing writes a balance by hand.
 */
function playWeek(plan: WeekPlan): WeekResult {
  let wallet = openWallet('tenant', ECONOMY.startBalance, { day: 1, minuteOfDay: 0 });
  let earned = 0;
  let roster: RosterState | null = null;

  const take = (amountMinor: number, note: string, day: number): void => {
    const moved = credit(wallet, amountMinor, 'earn', note, { day, minuteOfDay: 600 });
    if (!moved.ok) throw new Error(moved.reason);
    wallet = moved.wallet;
    earned += amountMinor;
  };

  const pay = (amountMinor: number, note: string, day: number): boolean => {
    const moved = debit(wallet, amountMinor, 'bill', note, { day, minuteOfDay: 1200 });
    if (!moved.ok) return false;
    wallet = moved.wallet;
    return true;
  };

  // The permit, bought on the first morning out of the opening balance.
  const working = plan.shiftDays.length > 0 || plan.roster === true;
  if (working) {
    expect(pay(PERMIT.feeMinor, PERMIT.name, 1)).toBe(true);
  }
  if (plan.roster === true) {
    const signing = signOn(HALL, {
      day: 1,
      place: HALL.placeId,
      papers: [RESIDENT, HELD_PERMIT],
      current: null,
    });
    expect(signing.ok).toBe(true);
    if (signing.ok) roster = signing.state;
  }

  for (let day = 1; day <= DAYS; day += 1) {
    const workedToday = plan.shiftDays.includes(day);
    if (workedToday) {
      const shift = day % 2 === 1 ? PORTER : SORTER;
      const slip = payForShift(shift, {
        minutesLate: plan.late === true ? 30 : 0,
        grades: plan.grades,
        rostered: rosterCovers(roster, HALL, shift.id),
      });
      take(slip.payMinor, shift.name, day);
    }
    for (let n = 0; n < plan.oddPerDay; n += 1) {
      const job = ODD_ROUND[n % ODD_ROUND.length];
      if (job === undefined) break;
      take(payForOddJob(job).payMinor, job.name, day);
    }
    // The chore wage and the day bonus, which the flat already paid before
    // work existed. Counted so the "ignores work" case is not a straw man.
    if (plan.choresPerDay > 0) {
      take(plan.choresPerDay * PURSE.choreWage + PURSE.dayBonus, 'Chores', day);
    }
    if (roster !== null) {
      const workedExpected = workedToday && plan.missRoster !== true;
      const closed = closeRosterDay(HALL, roster, day, workedExpected);
      roster = closed.state;
      if (closed.day.payMinor > 0) take(closed.day.payMinor, HALL.name, day);
    }
  }

  const paidRent = pay(RENT, 'Rent', DAYS);
  return { wallet, earnedMinor: earned, paidRent, leftMinor: wallet.balanceMinor };
}

describe('a week against the rent', () => {
  it('pays the rent on a sensible week, with a little over', () => {
    /*
     * Five shifts in seven days, on time, done competently; one odd job a
     * day; one chore a day. No Roster, because signing on is a plan a first
     * week does not have to make.
     *
     * 250 opening, less 180 for the permit.
     * Shifts: three at 210 and two at 170, each at the middle share of 100
     *   per cent, is 630 + 340 = 970.
     * Odd jobs: one a day at 20 is 140.
     * Chores: one a day at 45, plus the 60 day bonus, is 735.
     * In: 1845. Out: 180 and 1200. Left: 715.
     */
    const week = playWeek({
      shiftDays: [1, 2, 3, 4, 5],
      grades: ['fine', 'fine', 'fine'],
      oddPerDay: 1,
      choresPerDay: 1,
    });
    expect(week.paidRent).toBe(true);
    expect(week.earnedMinor).toBe(coins(1845));
    expect(week.leftMinor).toBe(coins(715));
  });

  it('is twenty Coins short on work alone, with nothing done in the flat', () => {
    /*
     * The tightest honest case, and the one that makes the week a week: five
     * shifts and one odd job a day, and not a single chore. 250 opening,
     * less 180, plus 970 and 140, is 1180 against a rent of 1200.
     *
     * Twenty Coins short. One more odd job, or one chore all week, covers
     * it — which is the shape the first week is meant to have.
     */
    const week = playWeek({
      shiftDays: [1, 2, 3, 4, 5],
      grades: ['fine', 'fine', 'fine'],
      oddPerDay: 1,
      choresPerDay: 0,
    });
    expect(week.leftMinor).toBe(coins(1180));
    expect(week.paidRent).toBe(false);

    const withOneMore = playWeek({
      shiftDays: [1, 2, 3, 4, 5],
      grades: ['fine', 'fine', 'fine'],
      oddPerDay: 2,
      choresPerDay: 0,
    });
    expect(withOneMore.paidRent).toBe(true);
    expect(withOneMore.leftMinor).toBe(coins(225));
  });

  it('cannot pay the rent on a week that ignores work', () => {
    /*
     * No shifts, no odd jobs, one chore a day and the day bonus: 735 on top
     * of the 250 opening is 985, which is 215 short of the rent. The flat's
     * own chore money keeps a raccoon eating and does not keep a roof on.
     */
    const week = playWeek({ shiftDays: [], grades: [], oddPerDay: 0, choresPerDay: 1 });
    expect(week.earnedMinor).toBe(coins(735));
    expect(week.paidRent).toBe(false);
    expect(week.leftMinor).toBe(coins(985));
    expect(canAfford(week.wallet, RENT)).toBe(false);
  });

  it('cannot pay the rent on odd jobs alone', () => {
    /*
     * The floor is a floor. Four odd jobs a day, every day, with no chores
     * at all, is 110 a day and 770 in a week: 1020 with the opening balance,
     * still short. A broke raccoon is never stuck, and never comfortable.
     */
    const week = playWeek({ shiftDays: [], grades: [], oddPerDay: 4, choresPerDay: 0 });
    expect(week.earnedMinor).toBe(coins(770));
    expect(week.paidRent).toBe(false);
  });

  it('is comfortable on a week that was planned', () => {
    /*
     * Signed on at the hall, six shifts, three odd jobs a day, two chores a
     * day. The Roster pays 90 a day and lifts the hall's own shift by a
     * sixth, so planning beats grinding: rent paid with over a thousand
     * left, which is a deposit on something.
     */
    const week = playWeek({
      shiftDays: [1, 2, 3, 4, 5, 6],
      grades: ['good', 'good', 'fine'],
      oddPerDay: 3,
      choresPerDay: 2,
      roster: true,
    });
    expect(week.paidRent).toBe(true);
    expect(week.leftMinor).toBeGreaterThan(coins(1000));
  });

  it('pays a late week materially less than the same week on time', () => {
    const plan = {
      shiftDays: [1, 2, 3, 4, 5],
      grades: ['fine', 'fine', 'fine'] as const,
      oddPerDay: 1,
      choresPerDay: 1,
    };
    const onTime = playWeek({ ...plan, grades: [...plan.grades] });
    const late = playWeek({ ...plan, grades: [...plan.grades], late: true });
    expect(late.earnedMinor).toBeLessThan(onTime.earnedMinor);
    // Thirty per cent off five shifts: 291 Coins of the week gone.
    expect(onTime.earnedMinor - late.earnedMinor).toBe(coins(291));
    expect(late.paidRent).toBe(true);
  });

  it('loses the Roster, and its money, to three missed shifts', () => {
    const week = playWeek({
      shiftDays: [1, 2, 3, 4, 5],
      grades: ['fine', 'fine', 'fine'],
      oddPerDay: 1,
      choresPerDay: 1,
      roster: true,
      missRoster: true,
    });
    const kept = playWeek({
      shiftDays: [1, 2, 3, 4, 5],
      grades: ['fine', 'fine', 'fine'],
      oddPerDay: 1,
      choresPerDay: 1,
      roster: true,
    });
    // Two docked days at 50, then nothing at all for the rest of the week.
    expect(week.earnedMinor).toBeLessThan(kept.earnedMinor);
    expect(kept.earnedMinor - week.earnedMinor).toBeGreaterThan(coins(400));
  });

  it('writes every movement down, and the ledger adds up', () => {
    const week = playWeek({
      shiftDays: [1, 2, 3],
      grades: ['fine', 'fine', 'fine'],
      oddPerDay: 1,
      choresPerDay: 1,
    });
    const earned = week.wallet.ledger.filter((txn) => txn.kind === 'earn');
    // The opening balance, three shifts, seven odd jobs, seven chore days.
    expect(earned).toHaveLength(1 + 3 + 7 + 7);
    const last = week.wallet.ledger.at(-1);
    expect(last?.balanceAfter).toBe(week.wallet.balanceMinor);
    expect(week.wallet.ledger.every((txn) => Number.isInteger(txn.amountMinor))).toBe(true);
  });

  it('holds the shapes the week was tuned against', () => {
    // If one of these moves, the arithmetic above is no longer the game's.
    expect(RENT).toBe(coins(1200));
    expect(ECONOMY.startBalance).toBe(coins(250));
    expect(DAYS).toBe(7);
    expect(PERMIT.feeMinor).toBe(coins(180));
    expect(WORK.shiftsPerDay).toBe(2);
    expect(WORK.oddJobsPerDay).toBe(4);
  });
});
