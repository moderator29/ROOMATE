import { describe, expect, it } from 'vitest';
import { CITY_SKYLINE } from '@roomate/content';
import { outside, skylineTowers } from './skyline.ts';

const BOUNDS = { minX: -118, maxX: 118, minZ: -75, maxZ: 75 };

describe('the skyline around a district', () => {
  const towers = skylineTowers(BOUNDS);

  it('fills the ring', () => {
    expect(towers.length).toBe(CITY_SKYLINE.count);
  });

  it('never stands inside the district or its first street', () => {
    for (const tower of towers) {
      expect(outside(BOUNDS, tower.x, tower.z)).toBeGreaterThanOrEqual(CITY_SKYLINE.inner);
    }
  });

  it('stands on every side, so no view ends in the sky', () => {
    expect(towers.some((t) => t.x < BOUNDS.minX)).toBe(true);
    expect(towers.some((t) => t.x > BOUNDS.maxX)).toBe(true);
    expect(towers.some((t) => t.z < BOUNDS.minZ)).toBe(true);
    expect(towers.some((t) => t.z > BOUNDS.maxZ)).toBe(true);
  });

  it('is the same city on every device', () => {
    expect(skylineTowers(BOUNDS)).toEqual(towers);
  });
});
