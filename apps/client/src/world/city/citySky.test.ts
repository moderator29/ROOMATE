import type { Color } from 'three';
import { describe, expect, it } from 'vitest';
import { citySkyAt } from './citySky.ts';

const luma = (c: Color): number => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;

describe('the sky over the street', () => {
  it('is pale and warm at the horizon at dawn, and light blue above', () => {
    const { horizon, zenith } = citySkyAt(7, true);
    expect(horizon.r).toBeGreaterThan(horizon.b);
    expect(luma(horizon)).toBeGreaterThan(0.5);
    expect(zenith.b).toBeGreaterThan(zenith.r);
    expect(luma(zenith)).toBeGreaterThan(0.3);
  });

  it('is blue at noon, warm at sunset and dark at night', () => {
    const noon = citySkyAt(12, true).horizon;
    expect(noon.b).toBeGreaterThan(noon.r);
    const sunset = citySkyAt(18, true).horizon;
    expect(sunset.r).toBeGreaterThan(sunset.b * 1.8);
    expect(luma(citySkyAt(23, true).horizon)).toBeLessThan(0.04);
  });

  it.each([true, false])('never jumps from one minute to the next (clear: %s)', (clear) => {
    for (let hour = 0; hour < 24; hour += 0.05) {
      const now = citySkyAt(hour, clear);
      const next = citySkyAt(hour + 0.05, clear);
      for (const key of ['zenith', 'horizon', 'cloudLit'] as const)
        expect(Math.abs(luma(now[key]) - luma(next[key])), `${key} at ${hour}`).toBeLessThan(0.06);
    }
  });

  it('loses its sun and its stars under cloud, never its light', () => {
    for (const hour of [7, 12, 18]) {
      const clear = citySkyAt(hour, true);
      const veiled = citySkyAt(hour, false);
      expect(luma(veiled.sunColour)).toBeLessThan(luma(clear.sunColour) * 0.2);
      expect(luma(veiled.horizon)).toBeLessThanOrEqual(luma(clear.horizon) + 1e-6);
      expect(luma(veiled.horizon)).toBeGreaterThan(luma(clear.horizon) * 0.5);
    }
    expect(citySkyAt(0, false).night).toBeLessThan(0.2);
  });
});
