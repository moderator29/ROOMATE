/**
 * Light, and the clock it follows.
 *
 * The one rule worth a test: "follow the flat" reads the sim clock and not
 * the device, and it goes dark at the hour the lamps go on rather than at
 * midnight.
 */

import { describe, expect, it } from 'vitest';
import { CLOCK } from '@roomate/content';
import { themeFor } from './theme.ts';

const at = (hour: number): { day: number; minuteOfDay: number } => ({
  day: 1,
  minuteOfDay: hour * 60,
});

describe('following the flat', () => {
  it('is day while the sun is up', () => {
    expect(themeFor('flat', at(CLOCK.phaseStart.morning))).toBe('day');
    expect(themeFor('flat', at(CLOCK.phaseStart.afternoon))).toBe('day');
  });

  it('is night from the hour the lamps go on', () => {
    expect(themeFor('flat', at(CLOCK.phaseStart.evening))).toBe('night');
    expect(themeFor('flat', at(CLOCK.phaseStart.night))).toBe('night');
    expect(themeFor('flat', at(0))).toBe('night');
  });
});

describe('pinning it', () => {
  it('ignores the clock entirely', () => {
    expect(themeFor('day', at(2))).toBe('day');
    expect(themeFor('night', at(13))).toBe('night');
  });
});
