import { describe, expect, it } from 'vitest';
import { ECONOMY } from '@roomate/content';
import { rentStanding } from './rent.ts';

const week = ECONOMY.rentEveryDays;

describe('where the flat stands with the landlord', () => {
  it('is not late before the first rent day', () => {
    const reading = rentStanding({
      day: 1,
      daysUntilRent: week - 1,
      rentPaidThroughDay: 0,
      balance: 0,
    });
    expect(reading.late).toBe(false);
    expect(reading.dueIn).toBe(week - 1);
  });

  it('is late once a due day has gone by unsettled', () => {
    const reading = rentStanding({
      day: week + 1,
      daysUntilRent: week - 1,
      rentPaidThroughDay: 0,
      balance: 0,
    });
    expect(reading.late).toBe(true);
  });

  it('is not late when that day was settled', () => {
    const reading = rentStanding({
      day: week + 1,
      daysUntilRent: week - 1,
      rentPaidThroughDay: week,
      balance: 0,
    });
    expect(reading.late).toBe(false);
  });

  it('says what the jar is still short', () => {
    const reading = rentStanding({
      day: 2,
      daysUntilRent: 5,
      rentPaidThroughDay: 0,
      balance: ECONOMY.startBalance,
    });
    expect(reading.shortMinor).toBe(ECONOMY.rentAmount - ECONOMY.startBalance);
    expect(reading.fraction).toBeCloseTo(ECONOMY.startBalance / ECONOMY.rentAmount);
  });

  it('owes nothing more once the jar covers it', () => {
    const reading = rentStanding({
      day: 2,
      daysUntilRent: 5,
      rentPaidThroughDay: 0,
      balance: ECONOMY.rentAmount * 2,
    });
    expect(reading.shortMinor).toBe(0);
    expect(reading.fraction).toBe(1);
  });
});
