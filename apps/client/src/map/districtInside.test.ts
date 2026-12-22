import { describe, expect, it } from 'vitest';
import { MERIDIAN_SQUARE, QUAY_WALK, SEED_DISTRICT, TOWER_QUAY } from '@roomate/content';
import { recordOf } from './registry.ts';
import { reachable, targetFor } from './travelWorld.ts';
import { openInside } from './ui/PlacePanel.tsx';

describe('a district on the map', () => {
  it('lists what is open inside Tower Quay, and nothing it cannot deliver', () => {
    const district = recordOf(TOWER_QUAY);
    expect(district).not.toBeNull();
    if (district === null) return;
    const inside = openInside(district);
    expect(inside.map((entry) => entry.place)).toContain(MERIDIAN_SQUARE);
    expect(inside.map((entry) => entry.place)).toContain(QUAY_WALK);
    for (const entry of inside) expect(entry.stage).toBe('open');
  });

  it('lists what is open inside Market Row', () => {
    const district = recordOf(SEED_DISTRICT);
    if (district === null) throw new Error('Market Row is not on the map.');
    expect(openInside(district).length).toBeGreaterThan(3);
  });

  it('can take a raccoon to Tower Quay, the square and the quay walk', () => {
    for (const place of [TOWER_QUAY, MERIDIAN_SQUARE, QUAY_WALK]) {
      expect(reachable(place), `${place} cannot be reached`).toBe(true);
      expect(targetFor(place)?.place).toBe(TOWER_QUAY);
    }
    const square = targetFor(MERIDIAN_SQUARE);
    expect(square?.landing.x).toBeCloseTo(-75, 0);
    expect(square?.landing.z).toBeCloseTo(-1, 0);
  });
});
