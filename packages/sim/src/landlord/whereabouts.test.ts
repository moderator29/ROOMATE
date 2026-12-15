import { describe, expect, it } from 'vitest';
import {
  KEYHOLE_BACK_SPOT,
  KEYHOLE_DESK_SPOT,
  KEYHOLE_PLACE,
  LANDLORD_HOME_PLACE,
  LANDLORD_HOME_SPOTS,
  LANDLORD_ROUTINE,
} from '@roomate/content';
import { createLandlord } from '../journey/eviction.js';
import { isRentDay } from '../economy/household.js';
import { weekdayOf } from '../atwork/rota.js';
import { landlordWhereabouts, type LandlordWhereabouts } from './whereabouts.js';

const CALM = createLandlord();
const TIDY = { cleanliness: 80 };
const at = (day: number, hour: number): { day: number; minuteOfDay: number } => ({
  day,
  minuteOfDay: hour * 60,
});
const where = (day: number, hour: number, flat = TIDY, landlord = CALM): LandlordWhereabouts =>
  landlordWhereabouts(at(day, hour), landlord, flat);

/** The first day from 1 that is this weekday (Monday is 0). */
function firstOn(weekday: number): number {
  let day = 1;
  while (weekdayOf(day) !== weekday) day += 1;
  return day;
}

const MONDAY = firstOn(0);
const SUNDAY = firstOn(6);

describe("the Landlord's day", () => {
  it('sleeps at home, then has breakfast in the kitchen', () => {
    expect(where(MONDAY, 3)).toEqual({
      at: 'home',
      place: LANDLORD_HOME_PLACE,
      spot: LANDLORD_HOME_SPOTS.bedroom,
    });
    expect(where(MONDAY, 7.5)).toEqual({
      at: 'home',
      place: LANDLORD_HOME_PLACE,
      spot: LANDLORD_HOME_SPOTS.kitchen,
    });
  });

  it('is on his way before the office, and at the front desk in office hours', () => {
    expect(where(MONDAY, 8.75)).toEqual({ at: 'away' });
    expect(where(MONDAY, 10)).toEqual({
      at: 'office',
      place: KEYHOLE_PLACE,
      spot: KEYHOLE_DESK_SPOT,
    });
  });

  it('takes his lunch at the back-office kettle', () => {
    const lunch = [11, 12, 12.5, 13, 13.5, 14].map((hour) => where(MONDAY, hour));
    expect(lunch).toContainEqual({ at: 'office', place: KEYHOLE_PLACE, spot: KEYHOLE_BACK_SPOT });
  });

  it('is home at the ledger after work, and in bed late', () => {
    expect(where(MONDAY, 18)).toEqual({
      at: 'home',
      place: LANDLORD_HOME_PLACE,
      spot: LANDLORD_HOME_SPOTS.ledger,
    });
    expect(where(MONDAY, 23)).toMatchObject({ spot: LANDLORD_HOME_SPOTS.bedroom });
  });

  it('spends a Sunday morning at the ledger and never goes to the office', () => {
    for (let hour = 0; hour < 24; hour += 0.5) {
      expect(where(SUNDAY, hour).at, String(hour)).toBe('home');
    }
    expect(where(SUNDAY, 10.5)).toMatchObject({ spot: LANDLORD_HOME_SPOTS.ledger });
  });
});

describe('he is at the door only with a reason', () => {
  it('collects rent on rent day, on his rota round after the office', () => {
    const rentDay = [7, 14, 21].find(isRentDay) ?? 7;
    expect(where(rentDay, 18)).toEqual({ at: 'door', reason: 'rent' });
    expect(where(rentDay - 1, 18).at).not.toBe('door');
  });

  it('serves a notice the morning of the day it is served, and not the day after', () => {
    const served = { ...CALM, servedDay: MONDAY };
    expect(where(MONDAY, 8.75, TIDY, served)).toEqual({ at: 'door', reason: 'notice' });
    expect(where(MONDAY + 1, 8.75, TIDY, served).at).not.toBe('door');
  });

  it('inspects on his schedule', () => {
    const { firstDay, everyDays } = LANDLORD_ROUTINE.visits.inspection;
    expect(where(firstDay, 11.5)).toEqual({ at: 'door', reason: 'inspection' });
    expect(where(firstDay + everyDays, 11.5)).toEqual({ at: 'door', reason: 'inspection' });
    expect(where(firstDay + 1, 11.5).at).not.toBe('door');
  });

  it('complains on Sunday only when the flat is filthy', () => {
    expect(where(SUNDAY, 11.25, { cleanliness: 10 })).toEqual({ at: 'door', reason: 'complaint' });
    expect(where(SUNDAY, 11.25, { cleanliness: 60 }).at).toBe('home');
  });

  it('puts the most serious reason first when two fall at once', () => {
    const { firstDay } = LANDLORD_ROUTINE.visits.inspection;
    const served = { ...CALM, servedDay: firstDay };
    const notice = LANDLORD_ROUTINE.visits.notice;
    expect(where(firstDay, notice.from, TIDY, served)).toEqual({ at: 'door', reason: 'notice' });
  });

  it('spends at most a few hours a week at the door', () => {
    let atDoor = 0;
    for (let day = 1; day <= 28; day += 1) {
      for (let quarter = 0; quarter < 96; quarter += 1) {
        if (where(day, quarter / 4, { cleanliness: 0 }).at === 'door') atDoor += 1;
      }
    }
    expect(atDoor / 4 / 4).toBeLessThan(4);
  });
});
