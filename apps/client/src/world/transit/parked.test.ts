/**
 * Delivery vans stand in the loading bay and nowhere else (MKT-050).
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW, MARKINGS, VEHICLE_KINDS } from '@roomate/content';
import { generateDistrict } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { districtRoadNetwork } from '../road/districtNetwork.ts';
import { layoutRoads } from '../road/layout.ts';
import { pedCrossings } from '../road/pedCrossings.ts';
import { parkedVehiclesOf } from './parked.ts';

describe('parked vehicles', () => {
  const layout = generateDistrict(MARKET_ROW);
  const parked = parkedVehiclesOf(layout);
  const bays = layout.dressing.filter((record) => record.bay === 'loading');

  it('draws the van in the loading bay', () => {
    expect(bays).toHaveLength(1);
    for (const bay of bays) {
      const drawn = parked.find((vehicle) => vehicle.x === bay.x && vehicle.z === bay.z);
      expect(drawn?.kindId).toBe('delivery');
    }
  });

  it('parks no van anywhere else', () => {
    const vans = parked.filter(
      (vehicle) => vehicle.kindId === 'van' || vehicle.kindId === 'delivery',
    );
    expect(vans).toHaveLength(bays.length);
  });

  it('never parks a car beside one of its own colour', () => {
    for (let i = 1; i < parked.length; i += 1) {
      expect(parked[i]?.colour, `car ${String(i)}`).not.toBe(parked[i - 1]?.colour);
    }
  });
});

describe('the zebras', () => {
  const zebras = pedCrossings(layoutRoads(districtRoadNetwork(MARKET_ROW_LAYOUT)));

  it('are clear of every parked car, its whole length and width', () => {
    expect(zebras.length).toBeGreaterThan(40);
    const onOne = parkedVehiclesOf(MARKET_ROW_LAYOUT).flatMap((car) => {
      const kind = VEHICLE_KINDS.find((entry) => entry.id === car.kindId);
      const long = (kind?.length ?? 5) / 2;
      const wide = (kind?.width ?? 2.2) / 2;
      const alongX = Math.abs(Math.sin(car.facing)) > 0.5;
      const half = alongX ? { x: long, z: wide } : { x: wide, z: long };
      return zebras
        .filter(({ a, b }) => {
          /* The painted strip: from kerb to kerb, half its length to either side. */
          const strip = MARKINGS.zebra.length / 2;
          const over = { x: a.x === b.x ? strip : 0, z: a.x === b.x ? 0 : strip };
          return (
            car.x + half.x > Math.min(a.x, b.x) - over.x &&
            car.x - half.x < Math.max(a.x, b.x) + over.x &&
            car.z + half.z > Math.min(a.z, b.z) - over.z &&
            car.z - half.z < Math.max(a.z, b.z) + over.z
          );
        })
        .map((zebra) => `${car.kindId} at ${car.x.toFixed(1)}, ${car.z.toFixed(1)} on ${zebra.id}`);
    });
    expect(onOne).toEqual([]);
  });
});
