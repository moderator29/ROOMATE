/**
 * The kerb outside your own front door, measured against the street.
 *
 * The one thing that must never happen is a receipt saying a vehicle is
 * outside Number 14 when there is nothing there, or when the thing is
 * standing inside a wall. So these are the facts the drawing depends on: the
 * row is on the carriageway side of the pavement, clear of the doorstep,
 * clear of every building, in order, and the same every time.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW, OWNED_KERB } from '@roomate/content';
import { generateDistrict } from './generate.js';
import { kerbSpots } from './kerb.js';

const LAYOUT = generateDistrict(MARKET_ROW);
const HOME = LAYOUT.buildings.find((building) => building.landmarkId === 'number-14');

describe('the kerb outside Number 14', () => {
  it('gives as many places as were asked for, and none for nowhere', () => {
    expect(kerbSpots(LAYOUT, 'number-14', 3)).toHaveLength(3);
    expect(kerbSpots(LAYOUT, 'number-14', 0)).toHaveLength(0);
    expect(kerbSpots(LAYOUT, 'no-such-building', 3)).toHaveLength(0);
  });

  it('stands them on the road side of the pavement, with room to pull out', () => {
    const spots = kerbSpots(LAYOUT, 'number-14', 3);
    expect(HOME).toBeDefined();
    if (HOME === undefined) return;

    for (const spot of spots) {
      /* Off the block the building stands on, by at least the pavement. */
      const block = LAYOUT.blocks.find((candidate) =>
        LAYOUT.lots.some((lot) => lot.id === HOME.lotId && lot.blockId === candidate.id),
      );
      expect(block).toBeDefined();
      if (block === undefined) return;
      const outside =
        spot.x < block.x - MARKET_ROW.grid.pavement ||
        spot.x > block.x + block.width + MARKET_ROW.grid.pavement ||
        spot.z < block.z - MARKET_ROW.grid.pavement ||
        spot.z > block.z + block.depth + MARKET_ROW.grid.pavement;
      expect(outside, `a vehicle stood on the pavement at ${spot.x}, ${spot.z}`).toBe(true);

      /* And inside the district, not out past its edge. */
      expect(spot.x).toBeGreaterThan(LAYOUT.bounds.minX);
      expect(spot.x).toBeLessThan(LAYOUT.bounds.maxX);
      expect(spot.z).toBeGreaterThan(LAYOUT.bounds.minZ);
      expect(spot.z).toBeLessThan(LAYOUT.bounds.maxZ);
    }

    /* In the order they were bought: two on this side with road between, the third across it. */
    const [first, second, third] = spots;
    if (first === undefined || second === undefined || third === undefined) return;
    expect(Math.hypot(second.x - first.x, second.z - first.z)).toBeGreaterThan(9);
    expect(Math.cos(second.facing - first.facing)).toBeCloseTo(1);
    expect(Math.cos(third.facing - first.facing)).toBeCloseTo(-1);
  });

  it('leaves the street door walkable', () => {
    const spots = kerbSpots(LAYOUT, 'number-14', 3);
    expect(HOME).toBeDefined();
    if (HOME === undefined) return;
    for (const spot of spots) {
      const away = Math.hypot(spot.x - HOME.entrance.x, spot.z - HOME.entrance.z);
      expect(away, 'a vehicle parked on the doorstep').toBeGreaterThan(OWNED_KERB.firstAlongM);
    }
  });

  it('never stands one inside a building', () => {
    for (const spot of kerbSpots(LAYOUT, 'number-14', 3)) {
      for (const box of LAYOUT.obstacles.boxes) {
        const inside =
          spot.x > box.minX && spot.x < box.maxX && spot.z > box.minZ && spot.z < box.maxZ;
        expect(inside, `a vehicle stood inside a wall at ${spot.x}, ${spot.z}`).toBe(false);
      }
    }
  });

  it('gives the same row every time, so a reload does not shuffle the cars', () => {
    expect(kerbSpots(LAYOUT, 'number-14', 3)).toEqual(kerbSpots(LAYOUT, 'number-14', 3));
  });
});

describe('the street’s own parked cars', () => {
  it('never park across a door somebody walks out of', () => {
    const doors = LAYOUT.buildings.filter((building) => building.place !== null);
    expect(doors.length).toBeGreaterThan(4);
    for (const door of doors) {
      for (const record of LAYOUT.dressing) {
        if (record.kind !== 'car') continue;
        const away = Math.hypot(record.x - door.entrance.x, record.z - door.entrance.z);
        expect(away, `a car is parked on ${door.place ?? door.id}'s doorstep`).toBeGreaterThan(
          MARKET_ROW.grid.pavement + 3,
        );
      }
    }
  });
});
