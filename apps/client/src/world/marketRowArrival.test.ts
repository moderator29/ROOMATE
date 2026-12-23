import { describe, expect, it } from 'vitest';
import { ROW_ARRIVAL, SEED_DISTRICT, TRAVEL_LANDING } from '@roomate/content';
import { clearCameraFraction } from '@roomate/world';
import { targetFor } from '../map/travelWorld.ts';
import { HOME_DOORSTEP } from '../state/trip.ts';
import { MARKET_ROW_LAYOUT, streetDoorstep } from './marketRowLayout.ts';
import { marketRowObstacles, marketRowRoads } from './marketRowSolid.ts';
import { MARKET_ROW_CAMERA_BLOCKERS } from './marketRow.ts';
import { signalPoles } from './road/signalPoles.ts';
import { streetlightSpots } from './road/streetlights.ts';
import { streetPieces } from './road/furnish.ts';
import { furnitureDoors } from './road/doors.ts';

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
    const pieces = streetPieces(marketRowRoads(), furnitureDoors(MARKET_ROW_LAYOUT));
    const lamps = streetlightSpots(marketRowRoads(), furnitureDoors(MARKET_ROW_LAYOUT));
    const standing = [...pieces.map((p) => p.at), ...lamps.map((lamp) => lamp.foot)];
    expect(Math.min(...standing.map((p) => Math.hypot(p.x - x, p.z - z)))).toBeGreaterThan(1);
  });

  it('leaves the lens a clear way behind him, near and far, and the street open ahead', () => {
    const look = { x: ROW_ARRIVAL.x, y: 1.1, z: ROW_ARRIVAL.z };
    /* East of him and a little up: the street camera's arm, and twice it. */
    for (const metres of [4.6, 9.2]) {
      const back = { x: metres * 0.97, y: metres * 0.22, z: 0 };
      expect(clearCameraFraction(MARKET_ROW_CAMERA_BLOCKERS, look, back)).toBe(1);
    }
    const lamps = streetlightSpots(marketRowRoads(), furnitureDoors(MARKET_ROW_LAYOUT));
    const between = lamps.filter(
      ({ foot }) => Math.abs(foot.z - look.z) < 0.6 && foot.x > look.x - 4 && foot.x < look.x + 6,
    );
    expect(between).toEqual([]);
  });

  it('has no post, bin or pole in the lens: five metres behind him and nearly three in front', () => {
    const { x, z } = ROW_ARRIVAL;
    const doors = furnitureDoors(MARKET_ROW_LAYOUT);
    const posts = [
      ...streetPieces(marketRowRoads(), doors).map((p) => p.at),
      ...streetlightSpots(marketRowRoads(), doors).map((lamp) => lamp.foot),
      ...signalPoles(marketRowRoads()).map((pole) => pole.at),
    ].filter((p) => p.x > x - 2.9 && p.x < x + 5 && Math.abs(p.z - z) < 1.4);
    expect(posts).toEqual([]);
  });

  it('has nothing on the pavement straight ahead for the first four metres', () => {
    const { x, z } = ROW_ARRIVAL;
    const ahead = marketRowObstacles().boxes.filter(
      (b) => b.maxX > x - 4 && b.minX < x && b.minZ < z + 0.35 && b.maxZ > z - 0.35,
    );
    expect(ahead).toEqual([]);
  });
});
