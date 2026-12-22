import { describe, expect, it } from 'vitest';
import { HERO_SPOTS, type Rect } from '../media/landingPictures.ts';
import { FLAKES } from './flakes.ts';
import { CLEAR_SKY, HEADLINE_SKY } from './heroLights.ts';

describe.each(['wide', 'tall'] as const)('the flakes on the %s hero', (shape) => {
  const kept: readonly Rect[] = [
    ...CLEAR_SKY[shape],
    ...HEADLINE_SKY[shape],
    ...Object.values(HERO_SPOTS).map((spot) => spot[shape]),
  ];

  it('never cross a word or a face', () => {
    const crossed = FLAKES[shape].filter(({ x, y, fall, drift }) =>
      kept.some(
        ([left, top, width, height]) =>
          x < left + width && x + drift > left && y < top + height && y + fall > top,
      ),
    );
    expect(crossed).toEqual([]);
  });

  it('are few', () => {
    expect(FLAKES[shape].length).toBeLessThanOrEqual(8);
  });
});
