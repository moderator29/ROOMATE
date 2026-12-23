/** The planters at the hotel's street door hold a leafy shrub, and each stands in its own tub. */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { marketRowPlanting } from '../marketRowSolid.ts';
import { overnightFrontInstances, overnightShrubs } from './overnightFront.ts';

describe('the planters at the hotel door', () => {
  const front = overnightFrontInstances(MARKET_ROW_LAYOUT);
  const tubs = front.filter((piece) => piece.part === 'planter');

  it('draws no bare tree crown in them', () => {
    expect(tubs).toHaveLength(2);
    expect(front.filter((piece) => piece.part === 'crown')).toEqual([]);
  });

  it('grows a clipped ball on the soil of each tub, with the rest of the street', () => {
    const shrubs = overnightShrubs(MARKET_ROW_LAYOUT);
    expect(marketRowPlanting().plants).toEqual(expect.arrayContaining([...shrubs]));
    for (const tub of tubs) {
      const shrub = shrubs.find((s) => Math.hypot(s.x - tub.x, s.z - tub.z) < 0.01);
      expect(shrub?.species).toBe('round-box');
      expect(shrub?.soil).toBeCloseTo(tub.y + tub.sy / 2, 5);
    }
  });
});
