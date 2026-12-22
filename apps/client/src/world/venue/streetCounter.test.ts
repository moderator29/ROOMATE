import { describe, expect, it } from 'vitest';
import { MARKET_ROW_MARKET } from '@roomate/content';
import type { CrowdPerson } from '@roomate/sim';
import { crowdGroundFor } from '@roomate/world';
import { createCounterQueue } from '../life/counterQueue.ts';
import { KIT_COUNTER } from '../kit/kitCounter.ts';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { marketRowRoads } from '../marketRowSolid.ts';
import { streetCounters } from './stands.ts';

const ground = crowdGroundFor(MARKET_ROW_LAYOUT, MARKET_ROW_MARKET);
/** Half a raccoon, tail and all, front to back. */
const BODY = 0.3;

const counters = streetCounters(MARKET_ROW_LAYOUT)
  .filter((counter) => counter.venue.kind !== 'market')
  .map((counter) => {
    const station = ground.stations.find(
      (s) => s.keeper?.id === counter.venue.keeper.id && s.id.startsWith('door-'),
    );
    const outOf = (p: { readonly x: number; readonly z: number }): number =>
      (p.x - counter.x) * counter.out.x + (p.z - counter.z) * counter.out.z;
    return { id: counter.venue.id, counter, station, outOf };
  });

describe('a counter on the pavement', () => {
  it('is there to be checked', () => {
    expect(counters.length).toBeGreaterThan(1);
  });

  it.each(counters)('$id: nobody stands inside it', ({ counter, station, outOf }) => {
    const half = KIT_COUNTER.depth / 2;
    expect(station).toBeDefined();
    if (station?.keeper === undefined) return;
    expect(outOf(station)).toBeGreaterThan(half + BODY);
    expect(outOf(counter.stand)).toBeGreaterThan(half + BODY);
    expect(outOf(station.keeper)).toBeLessThan(-half - BODY);
  });

  it('has somebody waiting while it is open, clear of each other and of the player', () => {
    const places = MARKET_ROW_LAYOUT.buildings.flatMap(
      (b): readonly (readonly [string, string])[] =>
        b.place === null ? [] : [[`door-${b.id}`, b.place]],
    );
    const queue = createCounterQueue(MARKET_ROW_LAYOUT.def.seed, ground, new Map(places));
    const shop = counters.find((counter) => counter.id === 'corner-shop');
    expect(shop).toBeDefined();
    if (shop === undefined) return;
    for (const hour of [12, 22]) {
      const out: CrowdPerson[] = [];
      queue.near({ viewer: shop.counter.stand, hour, density: 1 }, out);
      const here = out.filter((p) => Math.hypot(p.x - shop.counter.x, p.z - shop.counter.z) < 5);
      expect(here.length).toBeGreaterThan(0);
      const spots = [shop.counter.stand, ...here];
      spots.forEach((a, i) => {
        for (const b of spots.slice(i + 1))
          expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.6);
      });
      for (const p of here) {
        const past =
          Math.hypot(p.x - shop.counter.x, p.z - shop.counter.z) ** 2 - shop.outOf(p) ** 2;
        const pastEnd = Math.sqrt(past) > KIT_COUNTER.width / 2 + BODY;
        const before = shop.outOf(p) > KIT_COUNTER.depth / 2 + BODY;
        expect(pastEnd || before, p.id).toBe(true);
        /* Behind the first, nobody stands where people walk by. */
        if (!before) expect(shop.outOf(p)).toBeLessThan(BODY);
      }
      const inTheWay = here.filter((p) => shop.outOf(p) > KIT_COUNTER.depth / 2);
      expect(inTheWay.length).toBeLessThan(2);
    }
  });

  it.each(counters)(
    '$id: whoever is served stands on the footway, not in the road',
    ({ counter }) => {
      const half =
        Math.max(
          ...marketRowRoads().segments.map((s) => s.cls.bands.reduce((sum, b) => sum + b.width, 0)),
        ) / 2;
      /* Market Row's own carriageway runs along z = 26.05. */
      const middle = 26.05;
      expect(Math.abs(counter.stand.z - middle)).toBeGreaterThan(half + 0.5);
    },
  );
});
