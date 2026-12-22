/**
 * CITY-131: no dead doors on the Row. Every named building with a place has
 * a door that leads somewhere: a portal inside, or the counter it trades at.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW, SEED_DISTRICT, portalsAt } from '@roomate/content';
import { STREET_COUNTER, districtSurfaceAt } from '@roomate/world';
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

  it('serves the player on the pavement, in front of the counter and not in it', () => {
    for (const { stand, x, z, out, venue } of counters) {
      expect(districtSurfaceAt(MARKET_ROW_LAYOUT, stand.x, stand.z), venue.name).toBe('pavement');
      const clear = (stand.x - x) * out.x + (stand.z - z) * out.z - STREET_COUNTER.depth / 2;
      expect(clear, venue.name).toBeGreaterThan(0.35);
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
