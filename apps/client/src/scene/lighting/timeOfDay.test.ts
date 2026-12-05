import { describe, expect, it } from 'vitest';
import { TIME_OF_DAY } from '@roomate/content';
import { skyAt } from './timeOfDay.ts';

const CENTRE: readonly [number, number] = [6, 4.5];

describe('skyAt', () => {
  it('lands exactly on a key at that key’s hour', () => {
    const noon = TIME_OF_DAY.find((k) => k.hour === 12);
    expect(noon).toBeDefined();
    const state = skyAt(12, CENTRE);
    expect(state.sunIntensity).toBeCloseTo(noon?.sunIntensity ?? 0, 5);
    expect(state.hemisphere).toBeCloseTo(noon?.hemisphere ?? 0, 5);
  });

  it('is darkest in the small hours and brightest at midday', () => {
    expect(skyAt(2, CENTRE).sunIntensity).toBeLessThan(skyAt(12, CENTRE).sunIntensity);
    expect(skyAt(23, CENTRE).hemisphere).toBeLessThan(skyAt(12, CENTRE).hemisphere);
  });

  it('wraps round midnight without jumping', () => {
    const before = skyAt(23.99, CENTRE);
    const after = skyAt(0.01, CENTRE);
    expect(Math.abs(before.sunIntensity - after.sunIntensity)).toBeLessThan(0.05);
  });

  it('keeps the sun above the floor at every hour', () => {
    for (let hour = 0; hour < 24; hour += 0.25) {
      expect(skyAt(hour, CENTRE).sunPosition[1], `hour ${hour}`).toBeGreaterThan(1);
    }
  });

  it('treats hours outside the day as the same time tomorrow', () => {
    expect(skyAt(26, CENTRE).sunIntensity).toBeCloseTo(skyAt(2, CENTRE).sunIntensity, 6);
    expect(skyAt(-1, CENTRE).sunIntensity).toBeCloseTo(skyAt(23, CENTRE).sunIntensity, 6);
  });
});
