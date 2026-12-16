import { describe, expect, it } from 'vitest';
import { CAT_LOOK, CAT_SPOTS, FLAT_3B } from '@roomate/content';
import { catPlace, turnTowards, yawTowards } from './catPlace.ts';

describe('catPlace', () => {
  it('puts her on top of a perch and in front of a floor spot', () => {
    const counter = FLAT_3B.objects.find((one) => one.id === 'counter');
    expect(counter).toBeDefined();
    if (counter === undefined) return;
    const top = catPlace(counter, 'top');
    expect(top.y).toBeCloseTo((counter.elevation ?? 0) + counter.height);
    const floor = catPlace(counter, 'floor');
    expect(floor.y).toBe(0);
    expect(Math.hypot(floor.x - counter.x, floor.z - counter.z)).toBeGreaterThan(counter.depth / 2);
  });

  it('finds every spot she uses in Flat 3B, inside the flat and under the ceiling', () => {
    for (const spot of CAT_SPOTS) {
      const object = FLAT_3B.objects.find((one) => one.id === spot.objectId);
      expect(object, spot.id).toBeDefined();
      if (object === undefined) continue;
      const place = catPlace(object, CAT_LOOK.perch[spot.id]);
      expect(place.x).toBeGreaterThan(0);
      expect(place.x).toBeLessThan(FLAT_3B.width);
      expect(place.z).toBeGreaterThan(0);
      expect(place.z).toBeLessThan(FLAT_3B.depth);
      expect(place.y + CAT_LOOK.heightM, spot.id).toBeLessThan(2.8);
    }
  });

  it('turns the short way round, never past the target', () => {
    expect(turnTowards(0.1, -0.1, 1)).toBe(-0.1);
    expect(turnTowards(3, -3, 0.1)).toBeCloseTo(3.1);
    expect(yawTowards({ x: 0, z: 0 }, { x: 0, z: 1 })).toBeCloseTo(0);
  });
});
