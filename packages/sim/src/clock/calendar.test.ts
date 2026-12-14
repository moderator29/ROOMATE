import { describe, expect, it } from 'vitest';
import { CLOCK } from '@roomate/content';
import { calendarAt, openCalendar, wholeMinute } from './calendar.js';
import { createClock } from './clock.js';

const OPENED = 1_000_000;
const HOUR_MS = CLOCK.secondsPerSimHour * 1000;

describe('the room calendar', () => {
  it('opens on move-in day at the start hour', () => {
    expect(calendarAt(openCalendar(OPENED), OPENED)).toEqual({
      day: CLOCK.startDay,
      minuteOfDay: CLOCK.startHour * 60,
    });
  });

  it('runs at the content rate and rolls the day at midnight', () => {
    const calendar = openCalendar(OPENED);
    expect(calendarAt(calendar, OPENED + HOUR_MS).minuteOfDay).toBeCloseTo(
      (CLOCK.startHour + 1) * 60,
    );
    const hoursToMidnight = 24 - CLOCK.startHour;
    const nextMorning = calendarAt(calendar, OPENED + (hoursToMidnight + 8) * HOUR_MS);
    expect(nextMorning.day).toBe(CLOCK.startDay + 1);
    expect(nextMorning.minuteOfDay).toBeCloseTo(8 * 60);
  });

  it('cannot be wound back by a real clock that runs backwards', () => {
    const calendar = openCalendar(OPENED);
    expect(calendarAt(calendar, OPENED - 60_000)).toEqual(calendarAt(calendar, OPENED));
  });

  it('opens at a given day and hour when the room resumes one', () => {
    const calendar = openCalendar(OPENED, createClock(9, 22));
    expect(calendarAt(calendar, OPENED + 3 * HOUR_MS)).toEqual({ day: 10, minuteOfDay: 60 });
  });

  it('stamps whole minutes', () => {
    expect(wholeMinute({ day: 3, minuteOfDay: 615.9 })).toEqual({ day: 3, minuteOfDay: 615 });
  });
});
