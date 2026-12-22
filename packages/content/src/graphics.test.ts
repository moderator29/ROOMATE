import { describe, expect, it } from 'vitest';
import { CITY_LIGHT, GRAPHICS_TIERS } from './graphics.js';

describe('what a lighter tier gives up in the distance', () => {
  const { low, mid, high } = GRAPHICS_TIERS;

  it('never touches anybody within twenty metres of the player', () => {
    for (const tier of [low, mid, high]) expect(tier.crowdLiteM).toBeGreaterThanOrEqual(20);
  });

  it('gives up no less on a lighter tier than on a heavier one', () => {
    for (const key of ['crowdLiteM', 'towerReliefM', 'vehicleDetail'] as const) {
      expect(low[key]).toBeLessThanOrEqual(mid[key]);
      expect(mid[key]).toBeLessThanOrEqual(high[key]);
    }
  });
});

describe("the sun's soft shadow", () => {
  /* Five samples spread wider than this come apart into dots (22 December, on fur, cars and roads). */
  it('is spread no wider than its samples can cover, and not cut hard', () => {
    expect(CITY_LIGHT.shadowRadius).toBeLessThan(1.5);
    expect(CITY_LIGHT.shadowRadius).toBeGreaterThan(0);
  });
});
