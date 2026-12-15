/**
 * Delivery vans stand in the loading bay and nowhere else (MKT-050).
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW } from '@roomate/content';
import { generateDistrict } from '@roomate/world';
import { parkedVehiclesOf } from './parked.ts';

describe('parked vehicles', () => {
  const layout = generateDistrict(MARKET_ROW);
  const parked = parkedVehiclesOf(layout);
  const bays = layout.dressing.filter((record) => record.bay === 'loading');

  it('draws the van in the loading bay', () => {
    expect(bays).toHaveLength(1);
    for (const bay of bays) {
      const drawn = parked.find((vehicle) => vehicle.x === bay.x && vehicle.z === bay.z);
      expect(drawn?.kindId).toBe('van');
    }
  });

  it('parks no van anywhere else', () => {
    const vans = parked.filter((vehicle) => vehicle.kindId === 'van');
    expect(vans).toHaveLength(bays.length);
  });
});
