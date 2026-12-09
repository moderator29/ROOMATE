/**
 * The ground a crowd walks on, read off the real district.
 *
 * Market Row is generated here rather than hand-built, because the thing
 * worth asserting is that the places people queue at are the places a
 * player can buy from — and that is a property of the landmark table, the
 * generator and this file agreeing, not of a fixture.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW, MARKET_ROW_MARKET, VENUES, VENUE_STOP_KIND } from '@roomate/content';
import {
  createCrowd,
  outOfBlocks,
  stationOpenAt,
  stepCrowd,
  type SimClock,
} from '@roomate/sim';
import { generateDistrict } from './generate.js';
import { crowdGroundFor } from './crowdGround.js';

const layout = generateDistrict(MARKET_ROW);
const ground = crowdGroundFor(layout, MARKET_ROW_MARKET);

function station(id: string) {
  return ground.stations.find((candidate) => candidate.id === id);
}

describe('the crowd ground', () => {
  it('gives every trading door a station of its venue kind', () => {
    for (const building of layout.buildings) {
      const venue = building.venue;
      if (venue === null || venue === undefined) continue;
      const expected = VENUE_STOP_KIND[venue.kind as keyof typeof VENUE_STOP_KIND];
      const found = station(`door-${building.id}`);
      expect(found, `${building.id} has no door station`).toBeDefined();
      expect(found?.kind, `${building.id} is a ${String(found?.kind)}`).toBe(expected);
    }
  });

  it('puts the market hall and the grocer on the ground at all', () => {
    // Both were missing or mislabelled: the hall is a `hall` archetype,
    // which mapped to nothing, and the grocer is a shophouse, which mapped
    // to an errand nobody queues at.
    expect(station('door-market-hall')?.kind).toBe('market');
    expect(station('door-green-crate')?.kind).toBe('market');
    expect(station('door-late-shelf')?.kind).toBe('market');
  });

  it('has more counters to queue at than the hall has stalls', () => {
    const counters = ground.stations.filter((candidate) => candidate.kind === 'market');
    expect(counters.length).toBeGreaterThan(MARKET_ROW_MARKET.stalls.length);
  });

  it('stands the queue in front of a stall counter rather than inside it', () => {
    // The serving spot in `packages/content` is on the counter: it is where
    // a purchase happens, not where a body fits. Every stall station has to
    // sit further from the hall than that spot does.
    const hall = layout.buildings.find((building) => building.landmarkId === 'market-hall');
    expect(hall).toBeDefined();
    for (const stall of MARKET_ROW_MARKET.stalls) {
      const found = station(`stall-${stall.id}`);
      expect(found, `${stall.id} has no station`).toBeDefined();
      if (found === undefined || hall === undefined) continue;
      const out = Math.hypot(found.x - hall.x, found.z - hall.z);
      const spot = Math.hypot(stall.stand.x, stall.stand.z);
      // The counter is 1.5 m deep, centred on the spot, so its near face
      // is 0.75 m out; a figure needs its own half-depth past that.
      expect(out, `${stall.id} queues inside the stall`).toBeGreaterThan(spot + 1.05);
    }
  });

  it('gives a trading counter the hours its venue keeps', () => {
    // The market shuts at four in the afternoon, which is the whole reason
    // the walk to it costs something. The crowd queued there at three in
    // the morning until the hours reached the station.
    const hall = station('door-market-hall');
    expect(hall).toBeDefined();
    if (hall === undefined) return;
    const stalls = VENUES.find((venue) => venue.id === 'market-stalls');
    expect(hall.opens).toBe(stalls?.hours.opens);
    expect(hall.closes).toBe(stalls?.hours.closes);
    for (const stall of MARKET_ROW_MARKET.stalls) {
      expect(station(`stall-${stall.id}`)?.closes).toBe(hall.closes);
    }
    expect(stationOpenAt(hall, 3 * 60)).toBe(false);
    expect(stationOpenAt(hall, 10 * 60)).toBe(true);
  });

  it('leaves a door with nothing behind it with no hours at all', () => {
    const plain = ground.stations.find((candidate) => candidate.kind === 'home');
    expect(plain).toBeDefined();
    if (plain === undefined) return;
    expect(plain.opens).toBeUndefined();
    expect(stationOpenAt(plain, 3 * 60)).toBe(true);
  });

  it('puts a named keeper behind every counter a player can buy from', () => {
    const kept = ground.stations.filter((candidate) => candidate.keeper !== undefined);
    // One per trading venue, and never one per stall: the market's four
    // counters share a keeper, and four of the same person is a copy.
    // Counted off the venue table rather than typed, so adding a door to
    // the Row is one edit and not two.
    expect(kept.length).toBe(VENUES.length);
    expect(kept.filter((candidate) => candidate.id.startsWith('stall-')).length).toBe(0);
    for (const candidate of kept) {
      const keeper = candidate.keeper;
      expect(keeper).toBeDefined();
      if (keeper === undefined) continue;
      expect(keeper.name.length).toBeGreaterThan(1);
      // Behind the counter, not on the shopper's side of it.
      expect(Math.hypot(keeper.x - candidate.x, keeper.z - candidate.z)).toBeGreaterThan(1);
      expect(candidate.opens).toBeDefined();
    }
  });

  it('sends the keepers home when their own counter shuts', () => {
    const clock = (hour: number): SimClock => ({ day: 3, minuteOfDay: hour * 60 });
    const onDutyAt = (hour: number): number => {
      const state = createCrowd(MARKET_ROW.seed, ground, clock(hour));
      const { snapshot } = stepCrowd(state, {
        clock: clock(hour),
        previousClock: clock(hour),
        viewer: { x: 0, z: 0 },
        dtSeconds: 1 / 30,
      });
      return snapshot.people.filter((person) => person.id.startsWith('keeper-')).length;
    };
    expect(onDutyAt(3)).toBe(0);
    expect(onDutyAt(9)).toBeGreaterThan(3);
    expect(onDutyAt(23)).toBe(0);
  });

  it('anchors every station to a point on a real pavement', () => {
    for (const candidate of ground.stations) {
      const ring = ground.ways[candidate.way];
      expect(ring, `${candidate.id} has no ring`).toBeDefined();
      expect(ring?.points[candidate.at], `${candidate.id} has no anchor`).toBeDefined();
    }
  });

  /**
   * Nobody stands inside a parked car.
   *
   * The frame of 8 December, `day-market-stalls-844x390.png`, had a
   * townsperson in the flank of a saloon: the crowd's crossing routes go
   * through the gutter and the gutter is where the fleet is parked.
   */
  it('keeps the crowd out of the parked cars', () => {
    const cars = layout.dressing.filter((item) => item.kind === 'car');
    expect(cars.length).toBeGreaterThan(10);
    for (const car of cars) {
      const out = outOfBlocks(ground.blocks, car.x, car.z);
      /* Pushed out of the flank, which is across the car, not up the road. */
      const moved = Math.hypot(out.x - car.x, out.z - car.z);
      expect(moved, `nobody moved out of ${car.id}`).toBeGreaterThan(0.9);
    }
  });

  it('leaves somebody on the pavement exactly where they were', () => {
    for (const ring of ground.ways.slice(0, 4)) {
      for (const point of ring.points) {
        const out = outOfBlocks(ground.blocks, point.x, point.z);
        expect(Math.hypot(out.x - point.x, out.z - point.z)).toBeLessThan(0.001);
      }
    }
  });

  it('still gives homes and workplaces to walk between', () => {
    for (const kind of ['home', 'work', 'green', 'errand'] as const) {
      const some = ground.stations.filter((candidate) => candidate.kind === kind);
      expect(some.length, `no ${kind} stations`).toBeGreaterThan(0);
    }
  });
});
