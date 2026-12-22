import { describe, expect, it } from 'vitest';
import { LAMPS, SUN_SET } from '@roomate/content';
import { lightHour, winterSky } from './light.ts';
import { winterShift } from './winterShift.ts';

describe('the winter light', () => {
  it('leaves the morning on the clock', () => {
    expect(winterShift(8)).toBe(0);
    expect(winterSky({ hour: 9, night: 0 })).toEqual({ hour: 9, night: 0 });
  });

  it('makes half past five a lit blue dusk', () => {
    const sky = winterSky({ hour: 17.6, night: 0 });
    expect(sky.hour).toBeGreaterThan(19.2);
    expect(sky.night).toBeGreaterThan(0.9);
  });

  it('is the same hour for every place out of doors, and the clock itself in summer', () => {
    for (let clock = 0; clock < 24; clock += 0.25) {
      expect(lightHour(clock, true)).toBe(winterSky({ hour: clock, night: 0 }).hour);
      expect(lightHour(clock, false)).toBe(clock);
    }
  });

  it('has the lamps on by the time a winter sky is dark', () => {
    expect(lightHour(18, true)).toBeGreaterThan(LAMPS.onHour + 1);
    expect(winterSky({ hour: 18, night: 0 }).night).toBe(1);
  });

  it.each([
    ['the sun low and gold', 15.5, 17],
    ['the lamps on', 16.65, LAMPS.onHour],
    ['the sun down', 17.24, SUN_SET.dusk],
    ['full night', 18.75, 20.5],
  ])('has %s at %f on a winter clock', (_, clock, light) => {
    expect(Math.abs(lightHour(clock, true) - light)).toBeLessThan(0.08);
  });

  it('never runs the light backwards through the evening', () => {
    let last = -1;
    for (let h = 0; h < 24; h += 0.05) {
      const at = h + winterShift(h);
      expect(at).toBeGreaterThanOrEqual(last);
      last = at;
    }
  });
});
