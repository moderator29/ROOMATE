import { describe, expect, it } from 'vitest';
import { GRAPHICS_TIERS } from './graphics.js';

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
