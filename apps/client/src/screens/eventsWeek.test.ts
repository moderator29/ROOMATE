import { describe, expect, it } from 'vitest';
import { cellDay, rentWeekOf } from './eventsWeek.ts';

describe('the rent week on the Events calendar', () => {
  it('starts on day 1 in week one', () => {
    const week = rentWeekOf(3, 7);
    expect(week).toEqual({ today: 3, start: 1 });
    expect(cellDay(week, 1)).toBe(1);
  });

  it('stands for days 8 to 14 in week two, not days 1 to 7', () => {
    const week = rentWeekOf(10, 7);
    expect(week.today).toBe(3);
    expect(cellDay(week, 1)).toBe(8);
    expect(cellDay(week, 7)).toBe(14);
  });

  it('puts rent day in the last cell', () => {
    expect(rentWeekOf(14, 7).today).toBe(7);
    expect(rentWeekOf(15, 7)).toEqual({ today: 1, start: 15 });
  });
});
