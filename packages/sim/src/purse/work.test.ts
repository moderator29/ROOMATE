/**
 * What work pays when the server pays it: only what it can count itself.
 */

import { describe, expect, it } from 'vitest';
import { ODD_JOBS, ROSTERS, SHIFTS, STANDING, WORK, coins } from '@roomate/content';
import type { PastEarning, PurseAsk, PurseSight } from './rule.js';
import { oddJobRule, rosterRule, shiftRule } from './work.js';

const PORTER = 'hall-porter';
const HALL = 'hall-books';
const DAY = 40;

const ask = (type: string, id: string, params: PurseAsk['params'] = {}): PurseAsk => ({
  type,
  id,
  count: 1,
  params,
  dayKey: '2026-12-22',
});

const sight = (earned: readonly PastEarning[] = []): PurseSight => ({
  life: 1,
  balanceMinor: 0,
  owned: {},
  day: DAY,
  earned,
});

const shiftOn = (day: number, id = PORTER): PastEarning => ({ type: 'shift', id, day });
const rosterOn = (day: number): PastEarning => ({ type: 'roster', id: HALL, day });

/** Shifts settled at the hall on days before today. */
const before = (count: number): PastEarning[] =>
  Array.from({ length: count }, (_, index) => shiftOn(index + 1));

describe('a shift', () => {
  it('pays the rate on its card, whole Coins, for every shift there is', () => {
    for (const shift of SHIFTS) {
      expect(shiftRule(ask('shift', shift.id), sight())).toEqual({
        ok: true,
        amountMinor: shift.payMinor,
        label: shift.name,
      });
    }
  });

  it('raises it by the rung the server has counted at that place, and at no other', () => {
    const paid = (earned: PastEarning[]): number => {
      const quote = shiftRule(ask('shift', PORTER), sight(earned));
      return quote.ok ? quote.amountMinor : 0;
    };
    const base = coins(210);
    expect(paid(before(STANDING.shiftsPerRung - 1))).toBe(base);
    expect(paid(before(STANDING.shiftsPerRung))).toBe(coins(225));
    expect(paid(before(STANDING.shiftsPerRung * 3))).toBe(coins(254));
    expect(paid(before(500))).toBe(coins(254));
    const elsewhere = before(20).map((line) => ({ ...line, id: 'crate-sort' }));
    expect(paid(elsewhere)).toBe(base);
  });

  it('does not read a score, a grade, a rank or an amount sent with it', () => {
    const boast = {
      score: 999_999,
      grade: 'good',
      shiftsHere: 400,
      amountMinor: 1,
      rostered: true,
    };
    expect(shiftRule(ask('shift', PORTER, boast), sight())).toEqual(
      shiftRule(ask('shift', PORTER), sight()),
    );
  });

  it('is two a day of the purse’s own days, whatever they were', () => {
    const two = [shiftOn(DAY), shiftOn(DAY, 'crate-sort')];
    expect(shiftRule(ask('shift', 'night-counter'), sight(two))).toEqual({
      ok: false,
      code: 'limit',
    });
    const yesterday = two.map((line) => ({ ...line, day: DAY - 1 }));
    expect(shiftRule(ask('shift', 'night-counter'), sight(yesterday)).ok).toBe(true);
  });

  it('is nothing for a shift nobody runs, or for several at once', () => {
    expect(shiftRule(ask('shift', 'astronaut'), sight())).toEqual({ ok: false, code: 'unknown' });
    expect(shiftRule({ ...ask('shift', PORTER), count: 5 }, sight())).toEqual({
      ok: false,
      code: 'invalid',
    });
  });
});

describe('an odd job', () => {
  it('pays its card, four a day, apart from the shifts', () => {
    const job = ODD_JOBS[0];
    if (job === undefined) throw new Error('no odd jobs');
    const done = (count: number): PastEarning[] => [
      shiftOn(DAY),
      shiftOn(DAY),
      ...Array.from({ length: count }, () => ({ type: 'odd-job', id: job.id, day: DAY })),
    ];
    expect(oddJobRule(ask('odd-job', job.id), sight(done(WORK.oddJobsPerDay - 1)))).toEqual({
      ok: true,
      amountMinor: job.payMinor,
      label: job.name,
    });
    expect(oddJobRule(ask('odd-job', job.id), sight(done(WORK.oddJobsPerDay)))).toEqual({
      ok: false,
      code: 'limit',
    });
  });
});

describe('a day on the Roster', () => {
  const pay = (earned: readonly PastEarning[]) => rosterRule(ask('roster', HALL), sight(earned));
  const DAILY = ROSTERS.find((roster) => roster.id === HALL)?.dailyMinor ?? 0;

  it('pays in full when the server settled the expected shift today', () => {
    expect(pay([shiftOn(DAY)])).toMatchObject({ ok: true, amountMinor: DAILY });
    // Another shift is not the one it expects.
    expect(pay([shiftOn(DAY, 'crate-sort')])).toMatchObject({
      amountMinor: DAILY - WORK.missDockMinor,
    });
  });

  it('is once a day, so days gone by cannot be claimed in a heap', () => {
    expect(pay([shiftOn(DAY), rosterOn(DAY)])).toEqual({ ok: false, code: 'limit' });
  });

  it('docks a miss, forgives as many as the Roster does, then pays nothing until he is back', () => {
    const docked = { ok: true, amountMinor: DAILY - WORK.missDockMinor };
    // The day he turned up for is not a miss, whichever way round the two were settled.
    const turnedUp = [shiftOn(31), rosterOn(31)];
    expect(pay(turnedUp)).toMatchObject(docked);
    expect(pay([...turnedUp, rosterOn(38)])).toMatchObject(docked);
    expect(pay([...turnedUp, rosterOn(38), rosterOn(39)])).toEqual({ ok: false, code: 'limit' });
    expect(pay([...turnedUp, rosterOn(38), rosterOn(39), shiftOn(DAY)])).toMatchObject({
      amountMinor: DAILY,
    });
  });
});
