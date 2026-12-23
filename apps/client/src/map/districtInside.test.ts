import { describe, expect, it } from 'vitest';
import { SEED_DISTRICT, TOWER_QUAY } from '@roomate/content';
import { REGISTRY, recordOf } from './registry.ts';
import { reachable, targetFor } from './travelWorld.ts';
import { openInside } from './ui/PlaceCard.tsx';

const SQUARE = `${TOWER_QUAY}/meridian-square`;
const WALK = `${TOWER_QUAY}/quay-walk`;
/** Read, not written: the quay is listed on one branch and open on another. */
const QUAY_IS_OPEN = REGISTRY.places.get(TOWER_QUAY)?.status === 'open';

describe('a district on the map', () => {
  it('lists what is open inside Tower Quay, and nothing it cannot deliver', () => {
    const district = recordOf(TOWER_QUAY);
    if (district === null) throw new Error('Tower Quay is not on the map.');
    const inside = openInside(district).map((entry) => entry.place);
    expect(inside.includes(SQUARE)).toBe(QUAY_IS_OPEN);
    expect(inside.includes(WALK)).toBe(QUAY_IS_OPEN);
    for (const place of inside) expect(reachable(place), place).toBe(true);
  });

  it('lists what is open inside Market Row', () => {
    const district = recordOf(SEED_DISTRICT);
    if (district === null) throw new Error('Market Row is not on the map.');
    expect(openInside(district).length).toBeGreaterThan(3);
  });

  it('takes a raccoon to the quay, its square and its walk exactly when it is open', () => {
    for (const place of [TOWER_QUAY, SQUARE, WALK]) {
      expect(reachable(place), place).toBe(QUAY_IS_OPEN);
      if (QUAY_IS_OPEN) expect(targetFor(place)?.place).toBe(TOWER_QUAY);
    }
  });
});
