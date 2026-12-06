import { describe, expect, it } from 'vitest';
import { WORK, coins, rosterById, type HeldDocument } from '@roomate/content';
import {
  closeRosterDay,
  missesLeft,
  rosterCovers,
  signOff,
  signOn,
  type RosterState,
} from './roster.js';

/** A table row the tests cannot run without. Keeps the narrowing honest. */
function need<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`the work tables lost ${what}`);
  return value;
}

const HALL = need(rosterById('hall-books'), 'the hall books');
const SHELF = need(rosterById('shelf-books'), 'the shelf books');

const PERMIT: HeldDocument = { id: 'work-permit', issuedDay: 1 };
const RESIDENT: HeldDocument = { id: 'resident-card', issuedDay: 1 };

function signed(over: Partial<RosterState> = {}): RosterState {
  return { rosterId: HALL.id, signedDay: 1, misses: 0, lastPaidDay: 0, ...over };
}

describe('signing on', () => {
  it('needs the work permit', () => {
    const got = signOn(HALL, { day: 1, place: HALL.placeId, papers: [RESIDENT], current: null });
    expect(got).toEqual({ ok: false, refusal: 'no-paper' });
  });

  it('has to be done at the site', () => {
    const got = signOn(HALL, {
      day: 1,
      place: 'somewhere/else',
      papers: [RESIDENT, PERMIT],
      current: null,
    });
    expect(got).toEqual({ ok: false, refusal: 'not-here' });
  });

  it('is one at a time', () => {
    const got = signOn(SHELF, {
      day: 1,
      place: SHELF.placeId,
      papers: [RESIDENT, PERMIT],
      current: signed(),
    });
    expect(got).toEqual({ ok: false, refusal: 'already-signed' });
  });

  it('starts owing nothing and having missed nothing', () => {
    const got = signOn(HALL, {
      day: 4,
      place: HALL.placeId,
      papers: [RESIDENT, PERMIT],
      current: null,
    });
    expect(got.ok).toBe(true);
    if (!got.ok) return;
    expect(got.state).toEqual({
      rosterId: HALL.id,
      signedDay: 4,
      misses: 0,
      lastPaidDay: 3,
    });
  });

  it('hands the keys back for nothing', () => {
    expect(signOff()).toBeNull();
  });
});

describe('a day on the books', () => {
  it('pays the daily rate when the shift was worked', () => {
    const closed = closeRosterDay(HALL, signed(), 1, true);
    expect(closed.day.payMinor).toBe(HALL.dailyMinor);
    expect(closed.day.dockedMinor).toBe(0);
    expect(closed.day.missed).toBe(false);
    expect(closed.state?.lastPaidDay).toBe(1);
  });

  it('docks the day when the shift was missed, and says so', () => {
    const closed = closeRosterDay(HALL, signed(), 1, false);
    expect(closed.day.missed).toBe(true);
    expect(closed.day.dockedMinor).toBe(WORK.missDockMinor);
    expect(closed.day.payMinor).toBe(HALL.dailyMinor - WORK.missDockMinor);
    expect(closed.state?.misses).toBe(1);
  });

  it('pays once for one day, however often it is asked', () => {
    const first = closeRosterDay(HALL, signed(), 1, true);
    expect(first.state).not.toBeNull();
    if (first.state === null) return;
    const again = closeRosterDay(HALL, first.state, 1, true);
    expect(again.day.payMinor).toBe(0);
    expect(again.state).toBe(first.state);
  });

  it('lets you go on the third miss, and pays that day nothing', () => {
    let state: RosterState | null = signed();
    const paid: number[] = [];
    for (const day of [1, 2, 3]) {
      if (state === null) break;
      const closed = closeRosterDay(HALL, state, day, false);
      paid.push(closed.day.payMinor);
      state = closed.state;
      if (closed.day.ended) {
        expect(day).toBe(3);
        expect(closed.day.misses).toBe(3);
      }
    }
    expect(state).toBeNull();
    expect(paid).toEqual([coins(50), coins(50), 0]);
  });

  it('counts down the misses left', () => {
    expect(missesLeft(signed())).toBe(3);
    expect(missesLeft(signed({ misses: 2 }))).toBe(1);
    expect(missesLeft(signed({ misses: 9 }))).toBe(0);
  });
});

describe('what the Roster covers', () => {
  it('lifts the pay of its own shift only', () => {
    expect(rosterCovers(signed(), HALL, HALL.expectsShiftId)).toBe(true);
    expect(rosterCovers(signed(), HALL, 'crate-sort')).toBe(false);
    expect(rosterCovers(null, HALL, HALL.expectsShiftId)).toBe(false);
    expect(rosterCovers(signed(), undefined, HALL.expectsShiftId)).toBe(false);
  });
});
