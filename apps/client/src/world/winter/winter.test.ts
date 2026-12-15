import { describe, expect, it } from 'vitest';
import { CITY_FILM, HOUR_LOOKS, WINTER } from '@roomate/content';
import { splineAt } from './FilmCamera.tsx';
import { winterGrade } from './winterLook.ts';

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
