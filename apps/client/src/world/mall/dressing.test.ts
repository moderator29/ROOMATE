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
/** Approved, and every step after it (the register's own order; the module is not the client's). */
const APPROVED_OR_LATER = new Set(['approved', 'assigned', 'integrated', 'verified']);

const register = JSON.parse(readFileSync(registerPath, 'utf8')) as {
  assets: { id: string; status: string }[];
};

describe('mall dressing', () => {
  it.each([...MALL_DRESSING, ...shopDressing()].map((piece) => [piece.asset, piece] as const))(
    '%s is approved and served',
    (asset, piece) => {
      const status = register.assets.find((entry) => entry.id === asset)?.status;
      /* Approved, or further along: assigned, integrated, verified. */
      expect(APPROVED_OR_LATER.has(status ?? '')).toBe(true);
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
