import { describe, expect, it } from 'vitest';
import { CLOCK } from '@roomate/content';
import {
  advanceMinutes,
  clockHour,
  clockMinute,
  clockPhase,
  createClock,
  formatClock,
  hoursBetween,
  simMinutesFor,
  tickClock,
  timeOfDay01,
} from './clock.js';

describe('sim clock', () => {
  it('starts on the tuned day and hour', () => {
    const clock = createClock();
    expect(clock.day).toBe(CLOCK.startDay);
    expect(clockHour(clock)).toBe(CLOCK.startHour);
    expect(clockMinute(clock)).toBe(0);
  });

  it('turns real seconds into sim minutes at the tuned rate', () => {
    expect(simMinutesFor(CLOCK.secondsPerSimHour)).toBe(60);
    const clock = tickClock(createClock(1, 9), CLOCK.secondsPerSimHour);
    expect(clockHour(clock)).toBe(10);
  });

  it('rolls over midnight into the next day', () => {
    const clock = advanceMinutes(createClock(1, 23), 90);
    expect(clock.day).toBe(2);
    expect(clockHour(clock)).toBe(0);
    expect(clockMinute(clock)).toBe(30);
  });

  it('rolls over several days at once', () => {
    const clock = advanceMinutes(createClock(1, 0), CLOCK.minutesPerDay * 3 + 60);
    expect(clock.day).toBe(4);
    expect(clockHour(clock)).toBe(1);
  });

  it('names each phase, with night wrapping midnight', () => {
    expect(clockPhase(createClock(1, 7))).toBe('morning');
    expect(clockPhase(createClock(1, 13))).toBe('afternoon');
    expect(clockPhase(createClock(1, 19))).toBe('evening');
    expect(clockPhase(createClock(1, 23))).toBe('night');
    expect(clockPhase(createClock(1, 3))).toBe('night');
  });

  it('gives the renderer a 0 to 1 time of day', () => {
    expect(timeOfDay01(createClock(1, 0))).toBe(0);
    expect(timeOfDay01(createClock(1, 12))).toBeCloseTo(0.5, 6);
  });

  it('measures hours across a day boundary', () => {
    expect(hoursBetween(createClock(1, 22), createClock(2, 2))).toBeCloseTo(4, 6);
    expect(hoursBetween(createClock(2, 2), createClock(1, 22))).toBeCloseTo(-4, 6);
  });

  it('formats two digits either side', () => {
    expect(formatClock(advanceMinutes(createClock(1, 8), 32))).toBe('08:32');
  });

  it('is pure: the same clock and step always give the same answer', () => {
    const clock = createClock(3, 11);
    expect(tickClock(clock, 12.5)).toEqual(tickClock(clock, 12.5));
    expect(clock.minuteOfDay).toBe(11 * 60);
  });
});
