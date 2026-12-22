import { ECONOMY } from '@roomate/content';
import { nextRentDay } from '@roomate/sim';
import { describe, expect, it } from 'vitest';
import { flatDay, lookAt, RENT_EVERY } from './hello.ts';

const save = (day: number, rentPaidThroughDay: number): string =>
  JSON.stringify({ clock: { day, minuteOfDay: 10 }, household: { rentPaidThroughDay } });

describe('the greeting', () => {
  it('knows the four parts of a day', () => {
    expect([4, 5, 10, 11, 16, 17, 21, 22].map(lookAt)).toEqual([
      'night',
      'morning',
      'morning',
      'afternoon',
      'afternoon',
      'evening',
      'evening',
      'night',
    ]);
  });
});

describe('the rent in the hero', () => {
  it('counts to the same day the game does', () => {
    expect(RENT_EVERY).toBe(ECONOMY.rentEveryDays);
    for (let day = 1; day <= 30; day += 1) {
      const paid = day - 1;
      expect(flatDay(save(day, paid))).toEqual({ day, rentIn: nextRentDay(day) - day });
    }
  });

  it('is not due again on a day it was already paid', () => {
    expect(flatDay(save(14, 7))).toEqual({ day: 14, rentIn: 0 });
    expect(flatDay(save(14, 14))).toEqual({ day: 14, rentIn: 7 });
  });

  it('says nothing about a save it cannot read', () => {
    for (const bad of [null, '', '{', 'null', '{}', save(0, 0), save(1.5, 0)])
      expect(flatDay(bad)).toBeNull();
  });
});
