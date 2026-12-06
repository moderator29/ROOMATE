import { describe, expect, it } from 'vitest';
import {
  COIN_MINOR,
  WORK,
  coins,
  shiftById,
  oddJobById,
  type HeldDocument,
} from '@roomate/content';
import {
  beatsForShift,
  canTakeOddJob,
  canTakeShift,
  minutesLate,
  nextCallMinute,
  payForOddJob,
  payForShift,
  qualityOf,
  shiftStanding,
  type WorkStanding,
} from './shifts.js';

/** A table row the tests cannot run without. Keeps the narrowing honest. */
function need<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`the work tables lost ${what}`);
  return value;
}

const PORTER = need(shiftById('hall-porter'), 'the hall porter');
const SHOWROOM = need(shiftById('showroom-floor'), 'the showroom floor');
const BINS = need(oddJobById('shift-the-bins'), 'the bins');

const PERMIT: HeldDocument = { id: 'work-permit', issuedDay: 1 };
const RESIDENT: HeldDocument = { id: 'resident-card', issuedDay: 1 };

/** A clock at a given hour and minute on day one. */
function at(hour: number, minute = 0): { day: number; minuteOfDay: number } {
  return { day: 1, minuteOfDay: hour * 60 + minute };
}

function standing(over: Partial<WorkStanding> = {}): WorkStanding {
  return {
    clock: at(6),
    place: PORTER.placeId,
    papers: [RESIDENT, PERMIT],
    level: 1,
    doneToday: [],
    shiftsToday: 0,
    oddToday: 0,
    ...over,
  };
}

describe('when a shift stands open', () => {
  it('is not open before its first hour', () => {
    expect(shiftStanding(PORTER, at(5, 59))).toBe('soon');
  });

  it('is open on the hour, and for the grace after it', () => {
    expect(shiftStanding(PORTER, at(6, 0))).toBe('open');
    expect(shiftStanding(PORTER, at(6, WORK.lateGraceMinutes))).toBe('open');
  });

  it('is late between the grace and the cutoff, and says how late', () => {
    expect(shiftStanding(PORTER, at(6, WORK.lateGraceMinutes + 1))).toBe('late');
    expect(shiftStanding(PORTER, at(6, WORK.lateCutoffMinutes))).toBe('late');
    expect(minutesLate(PORTER, at(6, 30))).toBe(30);
    expect(minutesLate(PORTER, at(6, 5))).toBe(0);
  });

  it('has gone past the cutoff, with another call on the hour', () => {
    expect(shiftStanding(PORTER, at(6, WORK.lateCutoffMinutes + 1))).toBe('gone');
    expect(nextCallMinute(PORTER, at(6, 50))).toBe(7 * 60);
  });

  it('is shut for the day once the last hour has gone', () => {
    expect(shiftStanding(PORTER, at(11, 50))).toBe('shut');
    expect(shiftStanding(PORTER, at(12, 0))).toBe('shut');
    expect(nextCallMinute(PORTER, at(12, 0))).toBeUndefined();
  });

  it('points at the opening hour before the day starts', () => {
    expect(nextCallMinute(PORTER, at(4))).toBe(6 * 60);
  });
});

describe('who may take a shift', () => {
  it('lets a raccoon with the paper, in the right place, at the right hour', () => {
    expect(canTakeShift(PORTER, standing())).toEqual({ ok: true });
  });

  it('refuses it without a work permit, and says which paper', () => {
    expect(canTakeShift(PORTER, standing({ papers: [RESIDENT] }))).toEqual({
      ok: false,
      refusal: 'no-paper',
    });
  });

  it('refuses it on a lapsed permit', () => {
    // The permit runs ninety days. Day two hundred is not covered.
    const stale = standing({
      papers: [RESIDENT, PERMIT],
      clock: { day: 200, minuteOfDay: 6 * 60 },
    });
    expect(canTakeShift(PORTER, stale)).toEqual({ ok: false, refusal: 'no-paper' });
  });

  it('refuses the good job below its level', () => {
    const there = standing({ place: SHOWROOM.placeId, clock: at(11), level: 2 });
    expect(canTakeShift(SHOWROOM, there)).toEqual({ ok: false, refusal: 'no-level' });
    expect(canTakeShift(SHOWROOM, { ...there, level: 3 })).toEqual({ ok: true });
  });

  it('refuses it from anywhere but the site', () => {
    expect(canTakeShift(PORTER, standing({ place: 'somewhere/else' }))).toEqual({
      ok: false,
      refusal: 'not-here',
    });
  });

  it('refuses it outside the hours, and once this hour has gone', () => {
    expect(canTakeShift(PORTER, standing({ clock: at(4) }))).toEqual({
      ok: false,
      refusal: 'not-open',
    });
    expect(canTakeShift(PORTER, standing({ clock: at(6, 50) }))).toEqual({
      ok: false,
      refusal: 'gone',
    });
  });

  it('refuses the same shift twice in one day', () => {
    expect(canTakeShift(PORTER, standing({ doneToday: [PORTER.id] }))).toEqual({
      ok: false,
      refusal: 'already-done',
    });
  });

  it('refuses more than a day of shifts', () => {
    expect(canTakeShift(PORTER, standing({ shiftsToday: WORK.shiftsPerDay }))).toEqual({
      ok: false,
      refusal: 'day-full',
    });
  });
});

describe('odd jobs, the floor under the economy', () => {
  it('asks for no paper at all', () => {
    const broke = standing({ place: BINS.placeId, papers: [], clock: at(3) });
    expect(canTakeOddJob(BINS, broke)).toEqual({ ok: true });
  });

  it('still has to be done where it is', () => {
    expect(canTakeOddJob(BINS, standing({ place: 'somewhere/else' }))).toEqual({
      ok: false,
      refusal: 'not-here',
    });
  });

  it('runs out for the day', () => {
    const full = standing({ place: BINS.placeId, oddToday: WORK.oddJobsPerDay });
    expect(canTakeOddJob(BINS, full)).toEqual({ ok: false, refusal: 'day-full' });
  });

  it('pays the rate on the card, with nothing taken off', () => {
    const slip = payForOddJob(BINS);
    expect(slip.payMinor).toBe(BINS.payMinor);
    expect(slip.late).toBe(false);
    expect(slip.xp).toBe(BINS.xp);
  });
});

describe('the beats of a shift', () => {
  it('uses every beat of the trade, once', () => {
    const beats = beatsForShift(PORTER, 1);
    expect(beats).toHaveLength(3);
    expect(new Set(beats.map((beat) => beat.id)).size).toBe(3);
  });

  it('replays the same order from the same day, and differs across days', () => {
    const ids = (day: number): string[] => beatsForShift(PORTER, day).map((beat) => beat.id);
    expect(ids(4)).toEqual(ids(4));
    const spread = new Set([1, 2, 3, 4, 5, 6].map((day) => ids(day).join()));
    expect(spread.size).toBeGreaterThan(1);
  });

  it('scores a run of answers out of two points a beat', () => {
    expect(qualityOf(['good', 'good', 'good'])).toMatchObject({
      points: 6,
      outOf: 6,
      grade: 'good',
    });
    expect(qualityOf(['poor', 'poor', 'poor'])).toMatchObject({ points: 0, grade: 'poor' });
    expect(qualityOf(['fine', 'fine', 'fine'])).toMatchObject({ points: 3, grade: 'fine' });
    expect(qualityOf([])).toMatchObject({ points: 0, outOf: 0 });
  });
});

describe('what a shift is worth', () => {
  const perfect = { minutesLate: 0, grades: ['good', 'good', 'good'] as const, rostered: false };

  it('pays the ceiling for a perfect shift, on time', () => {
    const slip = payForShift(PORTER, { ...perfect, grades: [...perfect.grades] });
    expect(slip.qualityPct).toBe(WORK.qualityCeilingPct);
    expect(slip.payMinor).toBe(coins(252));
    expect(slip.late).toBe(false);
  });

  it('pays the floor for a shift done badly', () => {
    const slip = payForShift(PORTER, {
      minutesLate: 0,
      grades: ['poor', 'poor', 'poor'],
      rostered: false,
    });
    expect(slip.qualityPct).toBe(WORK.qualityFloorPct);
    expect(slip.payMinor).toBe(coins(168));
  });

  it('pays a late raccoon less, and shows the deduction', () => {
    const late = payForShift(PORTER, {
      minutesLate: 30,
      grades: ['good', 'good', 'good'],
      rostered: false,
    });
    const ontime = payForShift(PORTER, {
      minutesLate: 0,
      grades: ['good', 'good', 'good'],
      rostered: false,
    });
    expect(late.late).toBe(true);
    expect(late.latePct).toBe(WORK.latePayPct);
    expect(late.minutesLate).toBe(30);
    expect(late.payMinor).toBeLessThan(ontime.payMinor);
    expect(late.payMinor).toBe(coins(176));
  });

  it('counts minutes inside the grace as on time', () => {
    const slip = payForShift(PORTER, {
      minutesLate: WORK.lateGraceMinutes,
      grades: ['fine', 'fine', 'fine'],
      rostered: false,
    });
    expect(slip.late).toBe(false);
    expect(slip.latePct).toBe(100);
  });

  it('pays more at the site you are on the books for', () => {
    const plain = payForShift(PORTER, {
      minutesLate: 0,
      grades: ['fine', 'fine', 'fine'],
      rostered: false,
    });
    const booked = payForShift(PORTER, {
      minutesLate: 0,
      grades: ['fine', 'fine', 'fine'],
      rostered: true,
    });
    expect(booked.rosterPct).toBe(WORK.rosterBonusPct);
    expect(booked.payMinor).toBeGreaterThan(plain.payMinor);
  });

  it('never pays part of a Coin, whatever the shares come to', () => {
    for (const shift of [PORTER, SHOWROOM]) {
      for (const minutesLate of [0, 20]) {
        for (const grades of [
          ['good', 'fine', 'poor'],
          ['poor', 'poor', 'fine'],
          ['good', 'good', 'fine'],
        ] as const) {
          for (const rostered of [false, true]) {
            const slip = payForShift(shift, { minutesLate, grades: [...grades], rostered });
            expect(slip.payMinor % COIN_MINOR, shift.id).toBe(0);
            expect(slip.payMinor).toBeGreaterThan(0);
            expect(Number.isInteger(slip.xp)).toBe(true);
          }
        }
      }
    }
  });

  it('gives experience, scaled by how it went, never nought', () => {
    const good = payForShift(PORTER, {
      minutesLate: 0,
      grades: ['good', 'good', 'good'],
      rostered: false,
    });
    const bad = payForShift(PORTER, {
      minutesLate: 0,
      grades: ['poor', 'poor', 'poor'],
      rostered: false,
    });
    expect(good.xp).toBeGreaterThan(bad.xp);
    expect(bad.xp).toBeGreaterThan(0);
  });
});
