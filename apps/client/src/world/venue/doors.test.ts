/**
 * CITY-131: no dead doors on the Row. Every named building with a place has
 * a door that leads somewhere: a portal inside, or the counter it trades at.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW, SEED_DISTRICT, portalsAt } from '@roomate/content';
import { districtSurfaceAt } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { COUNTER_REACH, streetCounters } from './stands.ts';

describe('doors on the Row', () => {
  const portals = portalsAt(SEED_DISTRICT);
  const counters = streetCounters(MARKET_ROW_LAYOUT);

  it('gives every named building a portal or a counter at its door', () => {
    const dead = MARKET_ROW.landmarks.filter((landmark) => {
      if (portals.some((portal) => portal.objectId === landmark.id)) return false;
      return !counters.some((counter) => counter.venue.place === landmark.place);
    });
    expect(dead.map((landmark) => landmark.name)).toEqual([]);
  });

  it('serves the player on the pavement, with his nose or his shoulder to the wall, never in the counter', () => {
    for (const { stand, x, z, out, width, depth, venue } of counters) {
      expect(districtSurfaceAt(MARKET_ROW_LAYOUT, stand.x, stand.z), venue.name).toBe('pavement');
      const through = (stand.x - x) * out.x + (stand.z - z) * out.z - depth / 2;
      const along = Math.abs((stand.x - x) * out.z - (stand.z - z) * out.x) - width / 2;
      expect(Math.max(through, along), venue.name).toBeGreaterThan(0.3);
    }
  });

  it('puts each street counter within reach of its own door', () => {
    for (const counter of counters) {
      const gap = Math.hypot(
        counter.stand.x - counter.entrance.x,
        counter.stand.z - counter.entrance.z,
      );
      expect(gap, counter.venue.name).toBeLessThanOrEqual(COUNTER_REACH);
    }
  });
});
