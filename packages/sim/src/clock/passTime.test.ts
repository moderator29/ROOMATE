import { describe, expect, it } from 'vitest';
import { FLAT_3B, NEED_KEYS } from '@roomate/content';
import { createHousehold } from '../economy/household.js';
import { createNeeds } from '../needs/needs.js';
import { createClock, hoursBetween } from './clock.js';
import { passTime, type PassingDay } from './passTime.js';

const day = (hour: number, on = 1): PassingDay => ({
  clock: createClock(on, hour),
  needs: createNeeds(),
  household: createHousehold(),
});

describe('time that passes while he looks at something else', () => {
  it('is worth its own minutes to the clock, the needs and the flat', () => {
    const before = day(10);
    const { day: after } = passTime(before, 60, FLAT_3B.sleeps);
    expect(hoursBetween(before.clock, after.clock)).toBeCloseTo(1, 9);
    for (const key of NEED_KEYS) expect(after.needs[key], key).toBeLessThan(before.needs[key]);
    expect(after.household.cleanliness).toBeLessThan(before.household.cleanliness);
  });

  it('comes to the same whether it passes at once or a minute at a time', () => {
    const once = passTime(day(10), 60, 4).day;
    let slow = day(10);
    for (let k = 0; k < 60; k += 1) slow = passTime(slow, 1, 4).day;
    expect(slow.clock.minuteOfDay).toBeCloseTo(once.clock.minuteOfDay, 6);
    for (const key of NEED_KEYS) expect(slow.needs[key], key).toBeCloseTo(once.needs[key], 1);
  });

  it('charges the rent when a rent day goes by, and only once', () => {
    let now = { ...day(23, 7), household: { ...createHousehold(), balance: 10_000_000 } };
    const paid = now.household.rentPaidThroughDay;
    const over = passTime(now, 90, 4);
    expect(over.day.clock.day).toBe(8);
    expect(over.day.household.rentPaidThroughDay).toBeGreaterThan(paid);
    now = { ...over.day };
    const again = passTime(now, 90, 4);
    expect(again.day.household.balance).toBe(now.household.balance);
  });

  it('does nothing with no time, or nonsense', () => {
    const before = day(10);
    for (const minutes of [0, -5, Number.NaN])
      expect(passTime(before, minutes, 4).day).toBe(before);
  });
});
