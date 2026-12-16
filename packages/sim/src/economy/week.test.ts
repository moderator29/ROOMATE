/**
 * The flat's money over a week, played (SYS-093, SYS-115 to SYS-118).
 *
 * The rent jar opens with `ECONOMY.startBalance` and rent is taken when day
 * seven begins. It is filled by chores and by paid work done in the flat
 * (the laptop, the table, the counter). The tuning is right when:
 *
 * - a perfect week pays the rent with room to spare, but not five rents;
 * - a lazy week misses it and puts one late fee on the notice;
 * - rent is three to four good days of flat work (`WEEK_MONEY`);
 * - every chore leaves the jar better off than its steps cost;
 * - food and other things a raccoon buys for himself never come out of the
 *   rent jar when he has coins of his own.
 *
 * Every coin moves through the sim's own functions, and a failing week
 * prints its coins in and out, so a retune that breaks it says where.
 */

import { describe, expect, it } from 'vitest';
import {
  CHORES,
  ECONOMY,
  FLAT_WORK,
  INTERACTIONS,
  WEEK_MONEY,
  type InteractionDef,
} from '@roomate/content';
import {
  applyInteractionToHousehold,
  chargeRentThrough,
  createHousehold,
  flatWorkRefusal,
  payIntoRent,
} from './household.js';
import type { HouseholdState, InteractionEffects } from '../interact/interact.js';

function def(id: string): InteractionDef {
  const found = INTERACTIONS.find((one) => one.id === id);
  if (found === undefined) throw new Error(`no interaction ${id}`);
  return found;
}

/** The effects the resolver hands back for `id`. */
function effectsOf(id: string): InteractionEffects {
  const one = def(id);
  return {
    interactionId: one.id,
    actorId: 'local',
    objectId: 'test',
    verb: one.verb,
    durationMinutes: one.durationMinutes,
    needDeltas: one.needDeltas,
    moneyDelta: one.moneyDelta,
    pocketDelta: 0,
    cleanlinessDelta: one.cleanlinessDelta,
    anim: one.anim,
    isChore: one.chore === true,
  };
}

/** The paid jobs in the flat, best paid first: with a cap a day, the one to take. */
const GIGS = INTERACTIONS.filter((one) => one.moneyDelta > 0).sort(
  (a, b) => b.moneyDelta - a.moneyDelta,
);

const CHORE_STEPS = CHORES.flatMap((chore) => chore.interactionIds);

interface Week {
  readonly household: HouseholdState;
  readonly lines: readonly string[];
  readonly rentPaid: boolean;
}

/** Play days one to six, then let day seven take the rent. */
function playWeek(gigsPerDay: number, chores: boolean): Week {
  let household = createHousehold();
  const lines: string[] = [`opens with ${String(household.balance)}`];
  for (let day = 1; day < ECONOMY.rentEveryDays; day += 1) {
    if (chores) {
      for (const step of CHORE_STEPS) {
        const before = household.balance;
        household = applyInteractionToHousehold(household, effectsOf(step), day);
        lines.push(`day ${String(day)} ${step} ${String(household.balance - before)}`);
      }
    }
    for (let n = 0; n < gigsPerDay; n += 1) {
      const gig = GIGS[0];
      if (gig === undefined) throw new Error('no paid work in the flat');
      if (flatWorkRefusal(household, day) !== null) {
        lines.push(`day ${String(day)} ${gig.id} refused: ${FLAT_WORK.refusal}`);
        continue;
      }
      const before = household.balance;
      household = applyInteractionToHousehold(household, effectsOf(gig.id), day);
      lines.push(`day ${String(day)} ${gig.id} ${String(household.balance - before)}`);
    }
  }
  const charged = chargeRentThrough(household, ECONOMY.rentEveryDays);
  for (const event of charged.events) {
    lines.push(`day ${String(event.day)} ${event.kind} ${String(event.moneyDelta)}`);
  }
  lines.push(`ends with ${String(charged.household.balance)}`);
  return {
    household: charged.household,
    lines,
    rentPaid: charged.household.rentPaidThroughDay === ECONOMY.rentEveryDays,
  };
}

describe('a week of the flat’s money', () => {
  it('a perfect week pays the rent with room to spare, but not five rents', () => {
    const week = playWeek(10, true);
    const sheet = week.lines.join('\n');
    expect(week.rentPaid, sheet).toBe(true);
    expect(week.household.balance, sheet).toBeGreaterThan(0);
    expect(week.household.balance, sheet).toBeLessThan(ECONOMY.rentAmount * 2);
  });

  it('a lazy week misses the rent and puts one late fee on the notice', () => {
    const week = playWeek(0, false);
    const sheet = week.lines.join('\n');
    expect(week.rentPaid, sheet).toBe(false);
    expect(week.household.lateFeesMinor, sheet).toBe(ECONOMY.lateFee);
  });

  it('chores alone do not pay the rent: the week has to be worked', () => {
    expect(playWeek(0, true).rentPaid).toBe(false);
  });

  it('rent is three to four good days of flat work (SYS-115)', () => {
    const day = playWeek(10, true).household;
    const goodDay = (day.balance + ECONOMY.rentAmount - ECONOMY.startBalance) / 6;
    const days = ECONOMY.rentAmount / goodDay;
    expect(days).toBeGreaterThanOrEqual(WEEK_MONEY.goodDaysPerRent.min);
    expect(days).toBeLessThanOrEqual(WEEK_MONEY.goodDaysPerRent.max);
  });

  it('paid flat work stops at the day’s cap, and opens again the next day', () => {
    let household = createHousehold();
    const gig = GIGS[0];
    if (gig === undefined) throw new Error('no paid work in the flat');
    for (let n = 0; n < FLAT_WORK.paidPerDay; n += 1) {
      expect(flatWorkRefusal(household, 3)).toBeNull();
      household = applyInteractionToHousehold(household, effectsOf(gig.id), 3);
    }
    expect(flatWorkRefusal(household, 3)).toBe(FLAT_WORK.refusal);
    expect(flatWorkRefusal(household, 4)).toBeNull();
  });

  it('every chore leaves the jar better off than its steps cost (SYS-116)', () => {
    for (const chore of CHORES) {
      const cost = chore.interactionIds.reduce(
        (sum, id) => sum + Math.min(0, def(id).moneyDelta),
        0,
      );
      expect(chore.reward + cost, chore.id).toBeGreaterThan(0);
    }
  });

  it('city money reaches the rent: coins paid in from the purse (SYS-114)', () => {
    const shortWeek = playWeek(0, true).household;
    expect(shortWeek.rentPaidThroughDay).toBe(0);
    const short = shortWeek.rentMinor - shortWeek.balance;
    const paidIn = payIntoRent({ ...shortWeek, lateFeesMinor: 0 }, short);
    expect(paidIn?.balance).toBe(shortWeek.rentMinor);
    expect(payIntoRent(shortWeek, 0)).toBeNull();
    expect(payIntoRent(shortWeek, -5)).toBeNull();
    expect(payIntoRent(shortWeek, 1.5)).toBeNull();
  });
});
