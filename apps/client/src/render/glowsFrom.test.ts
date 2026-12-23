import { describe, expect, it } from 'vitest';
import { POST_FX } from '@roomate/content';
import { glowsFrom, sunlitWhite } from './glowsFrom.ts';

/** Read off the picture of the square under snow at one o'clock (`docs/screens/t23-smooth/`). */
const SNOW = 1.67;
const BRIGHTEST = 2.09;
const HOURS = Array.from({ length: 24 * 12 }, (_, i) => i / 12);

describe('what glows out of doors', () => {
  it('is no snow by day: it starts well above the brightest measured', () => {
    expect(glowsFrom(13, 0)).toBeGreaterThan(BRIGHTEST * 1.1);
    expect(sunlitWhite(13, 0)).toBeGreaterThan(SNOW);
  });

  it('is never a white thing in the sun, at any hour, under any sky', () => {
    for (const hour of HOURS)
      for (const cloud of [0, 0.5, 1])
        expect(glowsFrom(hour, cloud)).toBeGreaterThan(sunlitWhite(hour, cloud));
  });

  it('is every lamp after dark, as it always was', () => {
    for (const hour of [19.5, 21, 23, 0, 3, 5])
      expect(glowsFrom(hour, 0)).toBe(POST_FX.bloomThreshold);
  });

  it('glides with the light and never jumps', () => {
    for (const hour of HOURS)
      expect(Math.abs(glowsFrom(hour + 1 / 12, 0) - glowsFrom(hour, 0))).toBeLessThan(0.35);
  });
});
