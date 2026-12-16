import { describe, expect, it } from 'vitest';
import { SLEET } from '@roomate/content';
import { umbrellaFor, umbrellaGeometry } from './umbrella.ts';

const IDS = Array.from({ length: 400 }, (_, i) => `citizen-${String(i)}`);

describe('umbrellas over the crowd in the wet', () => {
  it('goes up over about the share asked for, and nobody on a dry day', () => {
    const carrying = IDS.filter((id) => umbrellaFor(id, SLEET.umbrellaShare) !== null).length;
    expect(carrying / IDS.length).toBeGreaterThan(SLEET.umbrellaShare - 0.1);
    expect(carrying / IDS.length).toBeLessThan(SLEET.umbrellaShare + 0.1);
    expect(IDS.filter((id) => umbrellaFor(id, 0) !== null)).toHaveLength(0);
  });

  it('is the same umbrella for the same person every time, in a colour from the list', () => {
    for (const id of IDS.slice(0, 50)) {
      const colour = umbrellaFor(id, SLEET.umbrellaShare);
      expect(umbrellaFor(id, SLEET.umbrellaShare)).toBe(colour);
      if (colour !== null) expect(colour).toBeLessThan(SLEET.umbrellaColours.length);
    }
  });

  it('is a small mesh that rides over the head', () => {
    const geometry = umbrellaGeometry();
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    expect(box?.max.y ?? 0).toBeGreaterThan(1.4);
    expect(geometry.getAttribute('position').count / 3).toBeLessThan(400);
    geometry.dispose();
  });
});
