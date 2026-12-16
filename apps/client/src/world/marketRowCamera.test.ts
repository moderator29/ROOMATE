/** CITY-135: the street camera keeps out of the towers, not only the low buildings. */

import { describe, expect, it } from 'vitest';
import { cameraBlockersOf, towerBoxes } from '@roomate/world';
import { MARKET_ROW_CAMERA_BLOCKERS, MARKET_ROW_LAYOUT, MARKET_ROW_TOWERS } from './marketRow.ts';

describe('the street camera blockers', () => {
  it('include every district tower box as well as the buildings', () => {
    const buildings = cameraBlockersOf(MARKET_ROW_LAYOUT);
    const towers = MARKET_ROW_TOWERS.filter((tower) => tower.near).flatMap(towerBoxes);
    expect(towers.length).toBeGreaterThan(0);
    expect(MARKET_ROW_CAMERA_BLOCKERS.length).toBeGreaterThanOrEqual(
      buildings.length + towers.length,
    );
    const tallest = Math.max(...buildings.map((b) => b.top));
    expect(Math.max(...MARKET_ROW_CAMERA_BLOCKERS.map((b) => b.top))).toBeGreaterThan(tallest);
  });

  it('leave the skyline ring out', () => {
    const ring = MARKET_ROW_TOWERS.filter((tower) => !tower.near).flatMap(towerBoxes);
    const far = ring[0];
    expect(far).toBeDefined();
    expect(
      MARKET_ROW_CAMERA_BLOCKERS.some(
        (b) => far !== undefined && b.minX === far.minX && b.minZ === far.minZ && b.top === far.top,
      ),
    ).toBe(false);
  });
});
