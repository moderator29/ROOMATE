import { describe, expect, it } from 'vitest';
import { LAMPS } from '@roomate/content';
import { lightPools, streetHeight } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { marketRowRoads } from '../marketRowSolid.ts';
import { poolHeight } from './poolHeight.ts';

const ground = streetHeight(marketRowRoads(), MARKET_ROW_LAYOUT);
const pools = lightPools(MARKET_ROW_LAYOUT, LAMPS.radiusMetres);

describe('the pools of light under the lamps on Market Row', () => {
  it('lies over the pavement it lights, not under it', () => {
    expect(pools.length).toBeGreaterThan(0);
    for (const pool of pools) {
      const y = poolHeight(pool, ground);
      expect(y, pool.id).toBeGreaterThan(ground(pool.x, pool.z));
      /* Until 22 December every pool lay at 0.09 m and the pavement's top is higher. */
      expect(y, pool.id).toBeGreaterThan(0.1);
    }
  });

  it('never floats higher than a kerb over the road', () => {
    for (const pool of pools) expect(poolHeight(pool, ground), pool.id).toBeLessThan(0.25);
  });
});
