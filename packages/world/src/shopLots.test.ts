/**
 * The shops' lots, checked against the street the generator actually builds.
 *
 * `SHOP_LOTS` in `packages/content` is measured, not derived: content cannot
 * import the generator without a cycle, so the numbers are written down. That
 * makes them exactly the kind of data that rots silently — a landmark's
 * minimum width changes, the parade re-flows, and the map draws five shops on
 * a lot none of them stands on any more.
 *
 * This is the guard. It regenerates the district and insists that every shop
 * block's declared rectangle is the shopfront that trades there, and that no
 * two of those rectangles overlap.
 */

import { describe, expect, it } from 'vitest';
import {
  CLOTHING_STALL,
  CORNER_SHOP,
  DEALER,
  GROCER,
  HARDWARE_STALL,
  MARKET_ROW,
  SEED_PLACES,
  SHOWROOM,
  SHOP_LOTS,
} from '@roomate/content';
import { generateDistrict } from './district/generate.js';

const SHOPS = [
  { lot: SHOP_LOTS.cornerShop, place: CORNER_SHOP },
  { lot: SHOP_LOTS.grocer, place: GROCER },
  { lot: SHOP_LOTS.clothingStall, place: CLOTHING_STALL },
  { lot: SHOP_LOTS.hardwareStall, place: HARDWARE_STALL },
  { lot: SHOP_LOTS.showroom, place: SHOWROOM },
  { lot: SHOP_LOTS.dealer, place: DEALER },
] as const;

const LAYOUT = generateDistrict(MARKET_ROW);
const BLOCKS = new Map(SEED_PLACES.map((place) => [place.id, place]));

/** The block a shop's place id belongs to: one segment up the address. */
function blockOf(place: string): string {
  return place.slice(0, place.lastIndexOf('/'));
}

describe('the shops’ lots', () => {
  it('declares a lot exactly where the generator puts the shopfront', () => {
    for (const { lot, place } of SHOPS) {
      const built = LAYOUT.buildings.find((building) => building.place === place);
      expect(built, `${place} is declared but never built`).toBeDefined();
      if (built === undefined) continue;
      expect(built.x, `${place} moved in x`).toBeCloseTo(lot.x, 1);
      expect(built.z, `${place} moved in z`).toBeCloseTo(lot.z, 1);
      expect(built.width, `${place} changed width`).toBeCloseTo(lot.width, 1);
      expect(built.depth, `${place} changed depth`).toBeCloseTo(lot.depth, 1);
    }
  });

  it('gives every shop block the lot its own shop stands on', () => {
    for (const { lot, place } of SHOPS) {
      const block = BLOCKS.get(blockOf(place));
      expect(block, `${place} has no block`).toBeDefined();
      expect(block?.position.x).toBeCloseTo(lot.x, 1);
      expect(block?.position.z).toBeCloseTo(lot.z, 1);
      expect(block?.size.width).toBeCloseTo(lot.width, 1);
      expect(block?.size.depth).toBeCloseTo(lot.depth, 1);
    }
  });

  it('gives no two buildings the same address', () => {
    /*
     * What `standingAt` in the client leans on: a venue finds its shopfront
     * by place, so a place has to name one building. Only landmarks carry a
     * place at all, so this is really a check on the landmark table — and a
     * repeat there would hand a shop the wrong front silently.
     */
    const named = LAYOUT.buildings
      .map((building) => building.place)
      .filter((place): place is string => place !== null && place !== undefined);
    expect(named.length).toBeGreaterThan(0);
    expect(new Set(named).size, 'two buildings stand on one place').toBe(named.length);
  });

  it('never lays two shop lots over each other', () => {
    for (const a of SHOPS) {
      for (const b of SHOPS) {
        if (a === b) continue;
        const apart =
          Math.abs(a.lot.x - b.lot.x) >= (a.lot.width + b.lot.width) / 2 ||
          Math.abs(a.lot.z - b.lot.z) >= (a.lot.depth + b.lot.depth) / 2;
        expect(apart, `${a.place} and ${b.place} share ground`).toBe(true);
      }
    }
  });
});
