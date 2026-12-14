import { describe, expect, it } from 'vitest';
import { OVERNIGHT_ROOF_INTERIOR } from '@roomate/content';
import { roofPlanting } from './overnightPlanting.ts';

describe('the Overnight roof’s planting (Lane 28’s library)', () => {
  const plants = roofPlanting();
  const kerbs = OVERNIGHT_ROOF_INTERIOR.objects.filter((o) => o.kind === 'planter-bed');

  it('plants every kerb, and only inside a kerb, on its soil', () => {
    expect(plants.length).toBeGreaterThan(kerbs.length);
    for (const plant of plants) {
      const home = kerbs.find(
        (k) =>
          Math.abs(plant.x - k.x) <= k.width / 2 + 0.05 &&
          Math.abs(plant.z - k.z) <= k.depth / 2 + 0.05,
      );
      expect(home, plant.id).toBeDefined();
      expect(plant.y).toBeCloseTo(home?.height ?? -1, 5);
    }
  });

  it('grows a tree in each square kerb', () => {
    for (const kerb of kerbs.filter((k) => Math.max(k.width, k.depth) <= 1)) {
      expect(
        plants.some((p) => Math.hypot(p.x - kerb.x, p.z - kerb.z) < 0.1),
        kerb.id,
      ).toBe(true);
    }
  });

  it('is the same every time', () => {
    expect(roofPlanting()).toEqual(plants);
  });
});
