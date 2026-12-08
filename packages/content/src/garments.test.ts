/**
 * The wearables sheet, kept honest.
 *
 * `docs/refs/props/sheet-11-wearables.png` has fifteen garments on it, and
 * every one of them has to be a real catalogue item a raccoon can own, wear
 * and be seen in. These are the checks that say so without opening the game.
 */

import { describe, expect, it } from 'vitest';
import { ALL_GARMENTS, GARMENTS, garmentFor } from './garments.js';
import { catalogueItem } from './catalogue/index.js';
import { WEAR_SLOTS } from './wearables.js';

/** The sheet, read left to right, top to bottom. */
const SHEET = [
  'plain-tee',
  'hooded-top',
  'wool-jumper',
  'denim-jacket',
  'rain-coat',
  'puffer-coat',
  'dungarees',
  'rubber-apron',
  'hi-vis-vest',
  'cotton-shorts',
  'jeans-blue',
  'tracksuit-bottoms',
  'baseball-cap',
  'wool-beanie',
  'wool-scarf',
] as const;

describe('the wearables sheet', () => {
  it('draws all fifteen garments on it', () => {
    expect(GARMENTS.map((entry) => entry.itemId)).toEqual([...SHEET]);
  });

  it('sells every one of them as a real item', () => {
    for (const id of SHEET) {
      const listed = catalogueItem(id);
      expect(listed, `${id} is drawn but nothing sells it`).toBeDefined();
      expect(listed?.consumable, `${id} is not food`).toBe(false);
    }
  });

  it('agrees with the catalogue about which slot each fills', () => {
    for (const entry of ALL_GARMENTS) {
      expect(catalogueItem(entry.itemId)?.wearSlot, entry.itemId).toBe(entry.slot);
    }
  });

  it('gives a tee and a pair of jeans different slots, so both can be worn', () => {
    expect(garmentFor('plain-tee')?.slot).toBe('body');
    expect(garmentFor('jeans-blue')?.slot).toBe('legs');
  });

  it('names a slot the wardrobe knows, every time', () => {
    for (const entry of ALL_GARMENTS) {
      expect(WEAR_SLOTS, entry.itemId).toContain(entry.slot);
    }
  });

  it('draws nothing twice', () => {
    const ids = ALL_GARMENTS.map((entry) => entry.itemId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps every colour to a six-digit hex, so a material can be shared', () => {
    for (const entry of ALL_GARMENTS) {
      expect(entry.colour, entry.itemId).toMatch(/^#[0-9a-f]{6}$/);
      expect(entry.trim, entry.itemId).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('reuses a small set of colours rather than inventing one per garment', () => {
    /*
     * The whole reason a garment is data and not a model: a batch is a shape
     * and a material together, so forty garments in forty colours would be
     * forty materials. Half as many colours as garments is the line.
     */
    const colours = new Set(ALL_GARMENTS.flatMap((entry) => [entry.colour, entry.trim]));
    expect(colours.size).toBeLessThanOrEqual(ALL_GARMENTS.length / 2);
  });
});
