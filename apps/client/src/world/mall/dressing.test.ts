/**
 * Every real model the mall stands on its floor is an approved gallery
 * asset whose served file is on disk, and the floor's streamed terrazzo is
 * there too: a missing file would leave a hole in the food court.
 */

import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { MALL_DRESSING, MALL_FLOOR_SURFACE, furnitureModelUrl } from '@roomate/content';
import { shopDressing } from './shopDressing.ts';

const publicDir = fileURLToPath(new URL('../../../public', import.meta.url));
const registerPath = fileURLToPath(
  new URL('../../../../../assets/gallery/register.json', import.meta.url),
);
const register = JSON.parse(readFileSync(registerPath, 'utf8')) as {
  assets: { id: string; status: string }[];
};

/** Approved, or further along the pipeline (APPROVED_STATUSES in the shared register). */
const CLEARED = ['approved', 'assigned', 'integrated', 'verified'];

describe('mall dressing', () => {
  it.each([...MALL_DRESSING, ...shopDressing()].map((piece) => [piece.asset, piece] as const))(
    '%s is approved and served',
    (asset, piece) => {
      expect(CLEARED).toContain(register.assets.find((entry) => entry.id === asset)?.status);
      expect(existsSync(`${publicDir}${furnitureModelUrl(asset, piece.level)}`)).toBe(true);
      expect(piece.places.length).toBeGreaterThan(0);
    },
  );

  it('stands real furniture in the shops', () => {
    expect(shopDressing().reduce((sum, piece) => sum + piece.places.length, 0)).toBeGreaterThan(10);
  });

  it('serves the terrazzo maps', () => {
    for (const map of ['color', 'normal']) {
      expect(existsSync(`${publicDir}${MALL_FLOOR_SURFACE.base}/${map}.ktx2`)).toBe(true);
    }
  });
});
