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

  it('gives the backdrop three distinct stops, none of them black or white', () => {
    for (let hour = 0; hour < 24; hour += 0.5) {
      const sky = skyAt(hour, CENTRE);
      const stops = [sky.backdropLow, sky.backdrop, sky.backdropHigh];
      for (const stop of stops) {
        const { r, g, b } = stop;
        expect(Math.max(r, g, b), `hour ${hour}`).toBeLessThan(1);
        expect(Math.max(r, g, b), `hour ${hour}`).toBeGreaterThan(0.002);
      }
      // A flat band is what the gradient exists to replace.
      expect(sky.backdropHigh.getHex(), `hour ${hour}`).not.toBe(sky.backdropLow.getHex());
    }
  });

  it('keeps the sky above the horizon darker than the horizon itself', () => {
    for (const hour of [7, 12, 18, 21]) {
      const sky = skyAt(hour, CENTRE);
      const lift = (c: { r: number; g: number; b: number }): number => c.r + c.g + c.b;
      expect(lift(sky.backdropHigh), `hour ${hour}`).toBeLessThan(lift(sky.backdrop));
    }
  });

  it('keeps 3am as dark as midnight, not halfway to dawn', () => {
    const three = skyAt(3, CENTRE);
    const midnight = skyAt(0, CENTRE);
    expect(three.sunIntensity).toBeCloseTo(midnight.sunIntensity, 3);
    expect(three.hemisphere).toBeCloseTo(midnight.hemisphere, 3);
    expect(three.sun.getHex()).toBe(midnight.sun.getHex());
  });

  it('holds the moon still all night, so shadows do not wheel across the floor', () => {
    const at = (hour: number): readonly [number, number, number] => skyAt(hour, CENTRE).sunPosition;
    const midnight = at(0);
    for (const hour of [21, 22.5, 23.5, 1, 2, 3, 4, 5]) {
      const p = at(hour);
      for (let i = 0; i < 3; i += 1) expect(p[i], `hour ${hour}`).toBeCloseTo(midnight[i] ?? 0, 3);
    }
  });

  it('passes through a blue hour after sunset', () => {
    const sunset = skyAt(18, CENTRE).sun;
    const blue = skyAt(18.75, CENTRE).sun;
    expect(blue.b - blue.r).toBeGreaterThan(sunset.b - sunset.r);
  });
});
