import { describe, expect, it } from 'vitest';
import { MARKET_ROW_MARKET } from '@roomate/content';
import { crowdGroundFor } from '@roomate/world';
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
