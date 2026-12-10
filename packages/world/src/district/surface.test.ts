/**
 * The ground under the Row, read off the real district.
 *
 * Market Row is generated rather than hand-built, because the thing worth
 * asserting is that the paving the kit draws and the paving the footsteps
 * read are the same paving.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW } from '@roomate/content';
import { generateDistrict } from './generate.js';
import { districtSurfaceAt } from './surface.js';

const layout = generateDistrict(MARKET_ROW);

describe('the ground under the Row', () => {
  it('calls the pavement outside every door pavement', () => {
    for (const building of layout.buildings.slice(0, 40)) {
      const { entrance } = building;
      expect(districtSurfaceAt(layout, entrance.x, entrance.z)).toBe('pavement');
    }
  });

  it('calls the middle of a carriageway road', () => {
    for (const street of layout.streets.slice(0, 8)) {
      const alongX = street.axis === 'x';
      const x = alongX ? (street.from.x + street.to.x) / 2 : street.from.x;
      const z = alongX ? street.from.z : (street.from.z + street.to.z) / 2;
      expect(districtSurfaceAt(layout, x, z), `${street.id ?? 'street'}`).toBe('road');
    }
  });

  it('calls everything past the district ground', () => {
    const { bounds } = layout;
    expect(districtSurfaceAt(layout, bounds.minX - 50, 0)).toBe('ground');
    expect(districtSurfaceAt(layout, 0, bounds.maxZ + 50)).toBe('ground');
  });
});
