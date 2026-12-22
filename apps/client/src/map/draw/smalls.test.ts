import { describe, expect, it } from 'vitest';
import { cityDrawing } from './city.ts';
import { clearOf } from './shapes.ts';

describe('the small things on open ground', () => {
  const { smalls, roads, solids } = cityDrawing();

  it('are few, and there is one snowman asleep in the whole city', () => {
    expect(smalls.length).toBeGreaterThan(8);
    expect(smalls.length).toBeLessThan(24);
    expect(smalls.filter(({ kind }) => kind === 'snowman')).toHaveLength(1);
    expect(new Set(smalls.map(({ kind }) => kind)).size).toBe(4);
  });

  it('stand on no road, no pavement and nobody’s house', () => {
    for (const small of smalls) {
      for (const road of roads)
        expect(clearOf(road.points, small.x, small.z, road.width / 2 + road.pavement + 1)).toBe(
          true,
        );
      for (const solid of solids)
        expect(Math.hypot(solid.x - small.x, solid.z - small.z)).toBeGreaterThan(
          Math.min(solid.width, solid.depth) / 2,
        );
    }
  });
});
