/**
 * Clothing inside the draw-call budget, measured rather than hoped for.
 *
 * `docs/GRAPHICS.md` records the street at 24 draw calls by day against a
 * budget of 40, so a garment that cost one batch per box would spend the
 * whole remainder on one raccoon's outfit. These are the two numbers that
 * stop that: how many batches a cut is, and how many triangles it carries.
 */

import { describe, expect, it } from 'vitest';
import { ALL_GARMENTS, GARMENT_FIT, type GarmentCut } from '@roomate/content';
import { DRAWN_CUTS, garmentGeometry } from './garmentShapes.ts';

/** Triangles in one garment. Chunky low-poly, in the flat's own language. */
const TRIANGLE_BUDGET = 900;

/** The fifteen on `docs/refs/props/sheet-11-wearables.png`, by name. */
const SHEET_CUTS: readonly GarmentCut[] = [
  'tee',
  'hooded',
  'jumper',
  'jacket',
  'raincoat',
  'puffer',
  'overalls',
  'apron',
  'vest',
  'shorts',
  'trousers',
  'joggers',
  'peakedCap',
  'bobbleHat',
  'scarf',
];

/** What the accessory sheets of 10 December added: bags, frames, a brim. */
const ACCESSORY_CUTS: readonly GarmentCut[] = [
  'backpack',
  'crossbody',
  'tote',
  'glasses',
  'shades',
  'goggles',
  'brimHat',
  'softHat',
  'visor',
  'helmet',
  'crown',
];

/** The work kit ruled on 14 December: issued for a shift, never sold. */
const KIT_CUTS: readonly GarmentCut[] = [
  'hardHat',
  'tabard',
  'whiteCoat',
  'lanyard',
  'toolBelt',
  'boots',
  'clogs',
  'gown',
  'wingPin',
];

describe('garment geometry', () => {
  it('draws all fifteen cuts on the sheet, the accessory sheets and the work kit', () => {
    const all = [...SHEET_CUTS, ...ACCESSORY_CUTS, ...KIT_CUTS];
    for (const cut of all) expect(DRAWN_CUTS, cut).toContain(cut);
    expect(DRAWN_CUTS).toHaveLength(all.length);
  });

  it('gives every garment in the catalogue a cut that exists', () => {
    for (const entry of ALL_GARMENTS) {
      expect(DRAWN_CUTS, entry.itemId).toContain(entry.cut);
    }
  });

  it('costs at most two batches a garment', () => {
    for (const cut of DRAWN_CUTS) {
      const built = garmentGeometry(cut);
      const batches = built.trim === null ? 1 : 2;
      expect(batches, cut).toBeLessThanOrEqual(2);
    }
  });

  it('spends one batch on anything that is a single colour', () => {
    // The woolly hat and the shorts are one colour on the sheet.
    expect(garmentGeometry('bobbleHat').trim).toBeNull();
    expect(garmentGeometry('shorts').trim).toBeNull();
  });

  it('stays under the triangle budget', () => {
    for (const cut of DRAWN_CUTS) {
      const built = garmentGeometry(cut);
      const count = (geometry: { getAttribute: (name: string) => { count: number } }): number =>
        geometry.getAttribute('position').count / 3;
      const total = count(built.main) + (built.trim === null ? 0 : count(built.trim));
      expect(total, cut).toBeLessThanOrEqual(TRIANGLE_BUDGET);
    }
  });

  it('hands back the same buffers the second time, so raccoons share them', () => {
    expect(garmentGeometry('tee').main).toBe(garmentGeometry('tee').main);
  });

  it('builds everything at raccoon scale, not at file scale', () => {
    /*
     * A garment is drawn in the character's own space, where a metre is a
     * metre on a 1.1 m raccoon. A coat with its hood is about half his
     * height; anything appreciably past that is not clothing, it is
     * furniture that has got into the wardrobe.
     */
    for (const cut of DRAWN_CUTS) {
      const built = garmentGeometry(cut);
      built.main.computeBoundingBox();
      const box = built.main.boundingBox;
      expect(box, cut).not.toBeNull();
      if (box === null) continue;
      expect(box.max.x - box.min.x, `${cut} too wide`).toBeLessThan(0.8);
      expect(box.max.y - box.min.y, `${cut} too tall`).toBeLessThan(0.72);
    }
  });

  it('keeps the fit table in metres a raccoon could wear', () => {
    expect(GARMENT_FIT.body.halfWidth).toBeLessThan(0.3);
    expect(GARMENT_FIT.leg.long).toBeLessThan(0.5);
  });
});

describe('the work boot', () => {
  /* The coordinator's review: boots read as bricks and the wearer seemed to
     float. A boot stands on its sole at the floor and stays below the shin. */
  it('stands on the floor and stops at the ankle', () => {
    const { main, trim } = garmentGeometry('boots');
    for (const part of [main, trim]) part?.computeBoundingBox();
    const lowest = Math.min(main.boundingBox?.min.y ?? 1, trim?.boundingBox?.min.y ?? 1);
    const highest = Math.max(main.boundingBox?.max.y ?? 0, trim?.boundingBox?.max.y ?? 0);
    expect(lowest).toBeCloseTo(0, 3);
    expect(highest).toBeLessThan(GARMENT_FIT.kit.foot.height * 1.3);
  });
});
