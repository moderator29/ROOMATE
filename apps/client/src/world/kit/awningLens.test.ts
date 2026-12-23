/** Nothing that hangs over the pavement stands between the lens and somebody at a shop front. */

import { describe, expect, it } from 'vitest';
import { HERO_CORNER } from '@roomate/content';
import { CAMERA_CLEARANCE, outFromWall, servesOutside, type KitInstance } from '@roomate/world';
import { MARKET_ROW_CAMERA_BLOCKERS } from '../marketRow.ts';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { marketRowFrontage } from '../marketRowSolid.ts';
import { venueCounterInstances } from '../venue/VenueCounters.tsx';
import { streetCounters } from '../venue/stands.ts';
import { AWNING_REACH_M } from './kitBuilding.ts';

/** This much beside the lens a canopy is past the edge of an upright phone until it is well ahead. */
const BESIDE_M = 0.6;
const ARM_M = 4.6;

describe('the lens and the awnings', () => {
  it('passes outside the longest of them', () => {
    const longest = Math.max(AWNING_REACH_M, HERO_CORNER.shop.awningOutM + 0.2);
    expect(CAMERA_CLEARANCE.signs - longest).toBeGreaterThanOrEqual(BESIDE_M);
  });

  it('has no canopy over a cart beside it or before it, at any counter, looking either way', () => {
    const canopies = venueCounterInstances(MARKET_ROW_LAYOUT).filter(
      ({ part }) => part === 'awning',
    );
    expect(canopies.length).toBeGreaterThan(0);
    for (const { stand, venue } of streetCounters(MARKET_ROW_LAYOUT)) {
      const look = { x: stand.x, y: 1.2, z: stand.z };
      for (const way of [Math.PI / 2, -Math.PI / 2]) {
        const arm = { x: Math.sin(way) * ARM_M, y: 1, z: Math.cos(way) * ARM_M };
        const out = outFromWall(MARKET_ROW_CAMERA_BLOCKERS, look, arm);
        const lens = { x: look.x + out.x, z: look.z + out.z };
        expect(
          canopies.filter((one) => over(one, lens)),
          venue.id,
        ).toEqual([]);
      }
    }
  });

  it('has no parasol before it or over it at any counter', () => {
    const parasols = marketRowFrontage().built.filter(({ kind }) => kind === 'parasol');
    expect(parasols.length).toBeGreaterThan(0);
    for (const { stand, venue } of streetCounters(MARKET_ROW_LAYOUT))
      expect(
        parasols.filter((one) => Math.hypot(one.x - stand.x, one.z - stand.z) < ARM_M + 1),
        venue.id,
      ).toEqual([]);
  });

  it('is at the shops that serve outside, so the check above is of real places', () => {
    expect(
      MARKET_ROW_LAYOUT.buildings.filter(({ place }) => servesOutside(place)).length,
    ).toBeGreaterThan(1);
  });
});

/** Whether a point is under a canopy, or nearer its edge than `BESIDE_M`. */
function over({ x, z, rotationY, sx, sz }: KitInstance, at: { x: number; z: number }): boolean {
  const [dx, dz] = [at.x - x, at.z - z];
  const along = Math.abs(dx * Math.cos(rotationY) - dz * Math.sin(rotationY));
  const deep = Math.abs(dx * Math.sin(rotationY) + dz * Math.cos(rotationY));
  return along < sx / 2 && deep < sz / 2 + BESIDE_M;
}
