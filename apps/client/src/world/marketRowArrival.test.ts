import { describe, expect, it } from 'vitest';
import { ROW_ARRIVAL, SEED_DISTRICT, TRAVEL_LANDING } from '@roomate/content';
import { targetFor } from '../map/travelWorld.ts';
import { HOME_DOORSTEP } from '../state/trip.ts';
import { MARKET_ROW_LAYOUT, streetDoorstep } from './marketRowLayout.ts';
import { marketRowObstacles, marketRowRoads } from './marketRowSolid.ts';
import { streetPieces } from './road/furnish.ts';
import { districtDoors } from './road/doors.ts';

const ways = {
  'the door of Number 14': streetDoorstep(),
  'the flight home': HOME_DOORSTEP,
  'a journey from the map': targetFor(SEED_DISTRICT)?.landing,
};

describe('arriving on Market Row', () => {
  it.each(Object.entries(ways))('%s is one stand, looking along the shops', (_way, at) => {
    expect(at?.x).toBeCloseTo(ROW_ARRIVAL.x, 1);
    expect(at?.z).toBeCloseTo(ROW_ARRIVAL.z, 1);
    /* Along the pavement to the west: not at the wall, not across the road. */
    expect(Math.sin(at?.facing ?? 0)).toBeCloseTo(-1, 2);
  });

  it('stands on the footway, clear of walls, frontage and the furniture line', () => {
    const margin = TRAVEL_LANDING.clearanceM;
    const { x, z } = ROW_ARRIVAL;
    const inside = marketRowObstacles().boxes.filter(
      (b) =>
        x > b.minX - margin && x < b.maxX + margin && z > b.minZ - margin && z < b.maxZ + margin,
    );
    expect(inside).toEqual([]);
    const pieces = streetPieces(marketRowRoads(), districtDoors(MARKET_ROW_LAYOUT));
    const nearest = Math.min(...pieces.map((p) => Math.hypot(p.at.x - x, p.at.z - z)));
    expect(nearest).toBeGreaterThan(1);
  });

  it('has nothing on the pavement straight ahead for the first four metres', () => {
    const { x, z } = ROW_ARRIVAL;
    const ahead = marketRowObstacles().boxes.filter(
      (b) => b.maxX > x - 4 && b.minX < x && b.minZ < z + 0.35 && b.maxZ > z - 0.35,
    );
    expect(ahead).toEqual([]);
  });
});
