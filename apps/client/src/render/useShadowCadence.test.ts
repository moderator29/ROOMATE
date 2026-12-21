import { describe, expect, it } from 'vitest';
import { GRAPHICS_TIERS } from '@roomate/content';
import { shadowDue } from './useShadowCadence.ts';

const drawn = (every: number): number =>
  Array.from({ length: 60 }, (_, i) => shadowDue(i, every)).filter(Boolean).length;

describe('how often the shadows are drawn', () => {
  it('draws the first frame at every beat, so nothing opens unshadowed', () => {
    for (const every of [1, 2, 3, 4]) expect(shadowDue(0, every)).toBe(true);
  });

  it('halves the work at two, and drops nothing at one', () => {
    expect([1, 2, 4].map(drawn)).toEqual([60, 30, 15]);
  });

  it('asks a lower tier for no more than a higher one', () => {
    const { low, mid, high } = GRAPHICS_TIERS;
    expect(low.shadowEvery).toBeGreaterThanOrEqual(mid.shadowEvery);
    expect(mid.shadowEvery).toBeGreaterThanOrEqual(high.shadowEvery);
    expect(mid.homeShadowMapSize).toBeLessThanOrEqual(high.homeShadowMapSize);
  });
});
