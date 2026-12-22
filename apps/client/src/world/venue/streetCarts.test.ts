import { describe, expect, it } from 'vitest';
import { streetCounterOf, servesOutside } from '@roomate/world';
import { frontageGeometry } from '../frontage/frontageParts.ts';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { marketRowFrontage } from '../marketRowSolid.ts';
import { cartSigns, streetCarts } from './streetCarts.ts';

const carts = streetCarts(MARKET_ROW_LAYOUT);

describe('the carts', () => {
  it('stand where the counter is, one a shop, each with its own trade and name', () => {
    expect(carts.map((one) => one.cart?.trade).sort()).toEqual(['hardware', 'homes', 'homeware']);
    const spots = MARKET_ROW_LAYOUT.buildings
      .filter(({ place }) => servesOutside(place))
      .map(streetCounterOf);
    for (const one of carts)
      expect(spots.some(({ at }) => at.x === one.x && at.z === one.z)).toBe(true);
    expect(new Set(cartSigns(MARKET_ROW_LAYOUT).map(({ brandId }) => brandId)).size).toBe(3);
  });

  it('are cheap close to and cheaper across the road', () => {
    for (const one of carts) {
      const [tile] = frontageGeometry([one], 0, true).solid;
      const triangles = (which: 'near' | 'far'): number => (tile?.[which].index?.count ?? 0) / 3;
      expect(triangles('near')).toBeLessThan(1_300);
      expect(triangles('far')).toBeLessThan(triangles('near') * 0.75);
    }
  });

  it('have no parasol over the pavement behind whoever is served', () => {
    const parasols = marketRowFrontage().built.filter(({ kind }) => kind === 'parasol');
    expect(parasols.length).toBeGreaterThan(3);
    for (const one of carts)
      for (const { x, z } of parasols) expect(Math.hypot(x - one.x, z - one.z)).toBeGreaterThan(5);
  });
});
