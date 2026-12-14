import { describe, expect, it } from 'vitest';
import { createClock, createHousehold, createNeeds } from '@roomate/sim';
import { parseFlatSave } from './flatSave.ts';

const DAY = { clock: createClock(), household: createHousehold(), needs: createNeeds() };

describe('the saved day', () => {
  it('reads back what was written', () => {
    expect(parseFlatSave(JSON.parse(JSON.stringify(DAY)))).toEqual(DAY);
  });

  it('refuses anything that is not a day, rather than starting from nonsense', () => {
    expect(parseFlatSave(null)).toBeNull();
    expect(parseFlatSave('day 6')).toBeNull();
    expect(parseFlatSave({ ...DAY, clock: { day: 0, minuteOfDay: 10 } })).toBeNull();
    expect(parseFlatSave({ ...DAY, clock: { day: 2, minuteOfDay: 1440 } })).toBeNull();
    expect(parseFlatSave({ ...DAY, needs: { ...DAY.needs, energy: 140 } })).toBeNull();
    expect(
      parseFlatSave({ ...DAY, household: { ...DAY.household, rentPaidThroughDay: -1 } }),
    ).toBeNull();
  });
});
