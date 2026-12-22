import { describe, expect, it } from 'vitest';
import { STOPS } from '../copy/landing.ts';
import { clockText, scrollAt, stopFrom, timeAt, type Mark } from './dayClock.ts';

const marks: readonly Mark[] = [
  { id: 'top', at: 420, top: 0 },
  { id: 's-flat', at: 450, top: 800 },
  { id: 's-characters', at: 510, top: 3200 },
];

describe('the day the page is', () => {
  it('runs forwards from seven to seven', () => {
    const hours = STOPS.map((stop) => stop.at);
    expect([...hours].sort((a, b) => a - b)).toEqual(hours);
    expect(clockText(hours[0] ?? 0)).toBe('07:00');
    expect(clockText(hours.at(-1) ?? 0)).toBe('07:00');
  });

  it('reads the hour off the scroll position', () => {
    expect(timeAt(marks, 0)).toEqual({ minutes: 420, stop: 'top' });
    expect(timeAt(marks, 400)).toEqual({ minutes: 435, stop: 'top' });
    expect(timeAt(marks, 2000)).toEqual({ minutes: 480, stop: 's-flat' });
    expect(timeAt(marks, 9000)).toEqual({ minutes: 510, stop: 's-characters' });
  });

  it('goes back to the place a time came from', () => {
    for (const y of [0, 400, 800, 2000, 3200]) {
      expect(scrollAt(marks, timeAt(marks, y).minutes)).toBeCloseTo(y, -2);
    }
  });

  it('steps to the stop on either side, and no further than the ends', () => {
    expect(stopFrom(marks, 0, 1)?.id).toBe('s-flat');
    expect(stopFrom(marks, 800, 1)?.id).toBe('s-characters');
    expect(stopFrom(marks, 1200, -1)?.id).toBe('s-flat');
    expect(stopFrom(marks, 0, -1)).toBeNull();
    expect(stopFrom(marks, 3200, 1)).toBeNull();
  });

  it('keeps small hours on the clock face', () => {
    expect(clockText(27 * 60)).toBe('03:00');
  });
});
