/** Whatever he picks in Go or on the map, the wait shows that place's own way in. */
import { describe, expect, it } from 'vitest';
import { SEED_DISTRICT, entranceAt, hostOf, thresholdOf } from '@roomate/content';
import { REGISTRY } from '../map/registry.ts';
import { reachable, targetFor } from '../map/travelWorld.ts';
import { usePlace } from '../world/place/placeStore.ts';

const AIRPORT = 'mainland/riverside/airport-edge/riverside-international';
/* At a friend's he comes to the lane and knocks: the lane is what he sees first. */
const PICKED = [...REGISTRY.places.keys()].filter(
  (id) => reachable(id) && entranceAt(id) !== undefined && hostOf(id) === null,
);

describe('the picture of a place he picked', () => {
  it('has places to try, some with no inside', () => {
    expect(PICKED.length).toBeGreaterThan(8);
    expect(
      PICKED.filter((id) => id !== SEED_DISTRICT && targetFor(id)?.place === SEED_DISTRICT).length,
    ).toBeGreaterThan(2);
  });

  it.each(PICKED)('is its own: %s', (id) => {
    const place = targetFor(id)?.place ?? '';
    for (const from of [AIRPORT, 'mainland/riverside/market-row/block-a/number-14/f3'])
      expect(thresholdOf(place, from, id)).toBe(entranceAt(id));
  });

  it('is forgotten once he is there, and by any door he takes himself', () => {
    const shop = PICKED.find(
      (id) => id !== SEED_DISTRICT && targetFor(id)?.place === SEED_DISTRICT,
    );
    usePlace.getState().placeAt(SEED_DISTRICT, { x: 0, z: 0, facing: 0 }, shop);
    expect(usePlace.getState().sought).toBe(shop);
    usePlace.getState().settle();
    expect(usePlace.getState().sought).toBeNull();
  });
});
