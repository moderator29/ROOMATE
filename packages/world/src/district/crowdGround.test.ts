/**
 * The ground a crowd walks on, read off the real district.
 *
 * Market Row is generated here rather than hand-built, because the thing
 * worth asserting is that the places people queue at are the places a
 * player can buy from — and that is a property of the landmark table, the
 * generator and this file agreeing, not of a fixture.
 */

import { describe, expect, it } from 'vitest';
import {
  CROWD,
  MARKET_ROW,
  MARKET_ROW_MARKET,
  MARKET_STALL,
  VENUES,
  VENUE_STOP_KIND,
  interiorAt,
  venueAt,
} from '@roomate/content';
import {
  createCrowd,
  outOfBlocks,
  queueSpot,
  stationOpenAt,
  stepCrowd,
  type SimClock,
} from '@roomate/sim';
import { generateDistrict } from './generate.js';
import { streetCounterOf, crowdGroundFor } from './crowdGround.js';
import { districtSurfaceAt } from './surface.js';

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

  /**
   * The whole stall, on the paving it actually has.
   *
   * This used to assert that a stall's station stood *further from the
   * hall* than its serving spot, which was the old arrangement and the
   * wrong one: the renderer put the counter on the street side of the
   * spot, so "further out" meant inside the counter and, for the fourth
   * stall, in the road. The hall's frontage is 2.4 m of pavement, and the
   * only thing worth asserting is that everybody the stall puts on it is
   * standing on it — the keeper behind the counter, the customer at it,
   * and the back of the longest queue the simulation will form.
   */
  it('stands a whole stall — keeper, customer and queue — on the pavement', () => {
    for (const stall of MARKET_ROW_MARKET.stalls) {
      const found = station(`stall-${stall.id}`);
      expect(found, `${stall.id} has no station`).toBeDefined();
      if (found === undefined) continue;
      expect(districtSurfaceAt(layout, found.x, found.z), `${stall.id}: the spot`).toBe('pavement');
      const keeper = found.keeper;
      expect(keeper, `${stall.id} has nobody behind it`).toBeDefined();
      if (keeper !== undefined) {
        expect(districtSurfaceAt(layout, keeper.x, keeper.z), `${stall.id}: the keeper`).toBe(
          'pavement',
        );
        /* Behind the counter, not standing in it and not inside the hall. */
        const back = Math.hypot(keeper.x - found.x, keeper.z - found.z);
        expect(back, `${stall.id}: the keeper is on the counter`).toBeGreaterThan(
          MARKET_STALL.setbackM + MARKET_STALL.depth,
        );
      }
      const last = queueSpot(found, CROWD.queue.maxLength - 1);
      expect(districtSurfaceAt(layout, last.x, last.z), `${stall.id}: the back of the queue`).toBe(
        'pavement',
      );
      /* And nobody in the queue is standing inside the counter. */
      for (let place = 0; place < CROWD.queue.maxLength; place += 1) {
        const at = queueSpot(found, place);
        const clear = outOfBlocks(ground.blocks, at.x, at.z);
        expect(
          Math.hypot(clear.x - at.x, clear.z - at.z),
          `${stall.id}: place ${place} is inside something`,
        ).toBeLessThan(0.001);
      }
    }
  });

  /**
   * The stills of 22 December: heads on a counter top, and a tail out of the
   * front of one. Measured against the counters as they are drawn, not
   * against `ground.blocks`: the fault was that the crowd's list had none.
   */
  it('stands nobody inside a shop counter, nor in the road to be served at one', () => {
    const shops = layout.buildings.filter(({ place }) => {
      const venue = place === null ? undefined : venueAt(place);
      return venue !== undefined && venue.kind !== 'market' && interiorAt(venue.place) === null;
    });
    expect(shops.length).toBeGreaterThan(3);
    for (const building of shops) {
      const { id } = building;
      const counter = streetCounterOf(building);
      const { facing } = counter;
      const [sin, cos] = [Math.sin(facing), Math.cos(facing)];
      const inside = (at: { readonly x: number; readonly z: number }): boolean => {
        const [dx, dz] = [at.x - counter.at.x, at.z - counter.at.z];
        const along = Math.abs(dx * cos - dz * sin);
        const through = Math.abs(dx * sin + dz * cos);
        const room = 0.24;
        return along < counter.width / 2 + room && through < counter.depth / 2 + room;
      };
      const shop = station(`door-${id}`);
      const keeper = shop?.keeper;
      expect(keeper, `${id} has nobody behind it`).toBeDefined();
      if (shop === undefined || keeper === undefined) continue;
      expect(inside(keeper), `${id}: the keeper`).toBe(false);
      /* At a cart he is out on the pavement; behind a hatch, in his own doorway. */
      if (counter.kind === 'cart')
        expect(districtSurfaceAt(layout, keeper.x, keeper.z), `${id}: the keeper`).toBe('pavement');
      for (let place = 0; place < CROWD.queue.maxLength; place += 1) {
        const at = queueSpot(shop, place);
        expect(inside(at), `${id}: place ${String(place)} in the queue`).toBe(false);
        expect(districtSurfaceAt(layout, at.x, at.z), `${id}: place ${String(place)}`).toBe(
          'pavement',
        );
      }
      /* Nor does anybody walk through it: the crowd is pushed out, and no route aims in. */
      const middle = outOfBlocks(
        ground.blocks,
        counter.at.x + sin * 0.01,
        counter.at.z + cos * 0.01,
      );
      expect(inside(middle), `${id}: a passer-by`).toBe(false);
      for (const way of ground.ways)
        expect(way.points.some(inside), `${id}: ${way.id}`).toBe(false);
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
    /*
     * One per trading door, plus one per market stall — and the market
     * hall's own door loses its keeper, because that keeper is now out on
     * the crates. Four counters sharing one keeper meant the keeper stood
     * at none of them: the crowd queued at empty tables, which is what
     * `day-market-stalls-844x390.png` of 8 December photographs.
     */
    expect(kept.length).toBe(VENUES.length - 1 + MARKET_ROW_MARKET.stalls.length);
    expect(kept.filter((candidate) => candidate.id.startsWith('stall-')).length).toBe(
      MARKET_ROW_MARKET.stalls.length,
    );
    /* And no raccoon is in two places at once. */
    const faces = kept.map((candidate) => candidate.keeper?.id);
    expect(new Set(faces).size).toBe(faces.length);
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

  /* 22 December: shoppers nudged out of a counter came out beside the keeper and stayed there. */
  it('brings anybody at or behind a shop counter out to the front of it', () => {
    const counters = (ground.blocks ?? []).filter((block) => block.behind !== undefined);
    expect(counters.length).toBeGreaterThan(3);
    for (const { x, z, facing, halfThrough } of counters) {
      const [sin, cos] = [Math.sin(facing), Math.cos(facing)];
      for (const through of [0.3, -0.05, -0.6, -1]) {
        const out = outOfBlocks(ground.blocks, x + sin * through, z + cos * through);
        const now = (out.x - x) * sin + (out.z - z) * cos;
        expect(now, `from ${String(through)}`).toBeGreaterThan(halfThrough - 0.01);
      }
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

describe('the street’s other reasons to stop', () => {
  const kinds = ['cafe', 'transport', 'browse', 'photo'] as const;

  it('finds each of the four on Market Row, with a cap of its own', () => {
    for (const kind of kinds) {
      const found = ground.stations.filter((one) => one.kind === kind);
      expect(found.length, kind).toBeGreaterThan(0);
      expect(CROWD.posts.capacity[kind], kind).toBeGreaterThan(0);
    }
  });

  it('keeps every new station on open ground, inside the district', () => {
    for (const one of ground.stations.filter((s) =>
      (kinds as readonly string[]).includes(s.kind),
    )) {
      expect(Number.isFinite(one.facing), one.id).toBe(true);
      expect(one.x, one.id).toBeGreaterThanOrEqual(layout.bounds.minX);
      expect(one.x, one.id).toBeLessThanOrEqual(layout.bounds.maxX);
      expect(one.z, one.id).toBeGreaterThanOrEqual(layout.bounds.minZ);
      expect(one.z, one.id).toBeLessThanOrEqual(layout.bounds.maxZ);
      const inside = layout.buildings.some(
        (b) =>
          Math.abs(one.x - b.x) < b.width / 2 - 0.2 && Math.abs(one.z - b.z) < b.depth / 2 - 0.2,
      );
      expect(inside, one.id).toBe(false);
    }
  });

  it('gives every station a unique id', () => {
    const ids = ground.stations.map((one) => one.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
