import { describe, expect, it } from 'vitest';
import { eveningShare } from '@roomate/content';
import { lightHour } from '../../world/winter/light.ts';
import { lightStep } from './lightStep.ts';

/** Every sim minute of a day, as the scene is told it. */
const day = Array.from({ length: 24 * 60 }, (_, minute) => lightStep(minute / 60));

describe('the hour a home is lit for', () => {
  it('turns the lamps up in steps too small to see', () => {
    let before = eveningShare(lightHour(day[0] ?? 0));
    for (const hour of day) {
      const now = eveningShare(lightHour(hour));
      expect(Math.abs(now - before), String(hour)).toBeLessThan(0.16);
      before = now;
    }
  });

  it('is full lamplight at nine and full daylight at noon', () => {
    expect(eveningShare(lightHour(lightStep(21)))).toBe(1);
    expect(eveningShare(lightHour(lightStep(12)))).toBe(0);
  });

  it('tells the scene seldom: under a hundred times a day', () => {
    const told = day.filter((hour, minute) => hour !== day[minute - 1]).length;
    expect(told).toBeLessThan(100);
  });
});
