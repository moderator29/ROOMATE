import { describe, expect, it } from 'vitest';
import { CITY_FILM, HOUR_LOOKS, WINTER } from '@roomate/content';
import { splineAt } from './FilmCamera.tsx';
import { Color } from 'three';
import { coldFog, winterGrade, winterSkyWeights } from './winterLook.ts';

describe('winterGrade', () => {
  it('turns any hour colder and keeps the rest of its look', () => {
    for (const look of Object.values(HOUR_LOOKS)) {
      const cold = winterGrade(look.grade);
      expect(cold.temperature).toBeCloseTo(look.grade.temperature + WINTER.grade.temperature, 6);
      expect(cold.temperature).toBeLessThan(look.grade.temperature);
      expect(cold.lift[2]).toBeGreaterThanOrEqual(look.grade.lift[2]);
      expect(cold.contrast).toBe(look.grade.contrast);
    }
  });
});

describe('splineAt', () => {
  it('starts at the first key, ends at the last and never runs backwards', () => {
    expect(splineAt(CITY_FILM, 0)).toBe(0);
    expect(splineAt(CITY_FILM, CITY_FILM.seconds)).toBeCloseTo(1, 6);
    let last = -1;
    for (let s = 0; s <= CITY_FILM.seconds; s += 0.25) {
      const u = splineAt(CITY_FILM, s);
      expect(u).toBeGreaterThanOrEqual(last);
      last = u;
    }
  });

  it('never jumps between two frames, so the glide stays smooth', () => {
    const frame = 1 / 30;
    for (let s = 0; s < CITY_FILM.seconds; s += frame) {
      expect(splineAt(CITY_FILM, s + frame) - splineAt(CITY_FILM, s)).toBeLessThan(0.004);
    }
  });
});

describe('winterSkyWeights', () => {
  it('is day at noon, deepest dusk at dusk, and night in the small hours', () => {
    expect(winterSkyWeights(12)).toEqual({ dusk: 0, night: 0 });
    expect(winterSkyWeights(WINTER.sky.duskAt).dusk).toBeCloseTo(1, 6);
    expect(winterSkyWeights(23).night).toBe(1);
    expect(winterSkyWeights(3).night).toBe(1);
    expect(winterSkyWeights(7).dusk).toBeGreaterThan(0);
  });

  it('never leaves the 0 to 1 range at any hour', () => {
    for (let h = 0; h < 24; h += 0.25) {
      const { dusk, night } = winterSkyWeights(h);
      expect(dusk).toBeGreaterThanOrEqual(0);
      expect(dusk + night).toBeLessThanOrEqual(1.0001);
    }
  });
});

describe('coldFog', () => {
  const cold = new Color(WINTER.fog);
  const lum = (c: Color): number => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;

  it('keeps the night air dark: never brighter than the hour made it', () => {
    const night = new Color(HOUR_LOOKS[0]?.fog ?? '#000000');
    const out = coldFog(night, cold, WINTER.fogMix, new Color());
    expect(lum(out)).toBeLessThanOrEqual(lum(night) + 1e-6);
  });

  it('turns the air toward the cold hue', () => {
    const warm = new Color('#c9b3a6');
    const out = coldFog(warm, cold, WINTER.fogMix, new Color());
    expect(out.b / out.r).toBeGreaterThan(warm.b / warm.r);
  });
});
