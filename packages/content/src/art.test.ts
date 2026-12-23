import { describe, expect, it } from 'vitest';
import { hasArt, onSale } from './art.js';
import { FOOD_PROPS } from './props/food.js';
import { CATALOGUE } from './catalogue/index.js';
import { sellableWithoutArt } from './foodWithoutArt.js';
import { forSale } from './missingWearables.js';
import {
  WORN_MODELS,
  fitsWearer,
  hasWornModel,
  isReleased,
  type WornModels,
} from './wornModels.js';
import { buyable } from './buyables.js';
import { PLACEABLES } from './placeables.js';
import { shopShelves } from './shelves.js';
import { SHOP_ITEMS } from './shop.js';

describe('what has art', () => {
  it('is every thing that stands in the flat as itself, and no stand-in', () => {
    for (const placeable of PLACEABLES) {
      const thing = buyable(placeable.itemId);
      if (thing === undefined || thing.wearSlot !== undefined) continue;
      expect(hasArt(placeable.itemId), placeable.itemId).toBe(
        !placeable.standIn && !placeable.rough,
      );
    }
  });

  it('is no worn thing and no food until a registry holds its model', () => {
    for (const item of SHOP_ITEMS) {
      const thing = buyable(item.id);
      if (thing?.wearSlot !== undefined) {
        expect(hasArt(item.id), item.id).toBe(item.id in WORN_MODELS);
      } else if (thing?.consumable === true) {
        expect(hasArt(item.id), item.id).toBe(item.id in FOOD_PROPS);
      }
    }
  });

  it('gives the shelf and the till one answer for everything in the catalogue', () => {
    for (const item of [...SHOP_ITEMS, ...CATALOGUE]) {
      expect(onSale(item.id), item.id).toBe(forSale(item.id));
    }
  });

  it('lets food with no model through with no picture, and nothing else', () => {
    const bare = [...SHOP_ITEMS, ...CATALOGUE].find((item) => sellableWithoutArt(item.id));
    if (bare !== undefined) {
      expect(onSale(bare.id)).toBe(true);
      expect(hasArt(bare.id)).toBe(false);
    }
    expect(sellableWithoutArt('flat-cap')).toBe(false);
    expect(onSale('flat-cap')).toBe(false);
    expect(sellableWithoutArt('telescope-small')).toBe(false);
    expect(onSale('telescope-small')).toBe(false);
    /* The shops' own goods; and not a cushion that would stand at home as a stool. */
    expect(onSale('claw-hammer')).toBe(true);
    expect(onSale('floor-cushion')).toBe(false);
    expect(onSale('laundry-basket')).toBe(true);
    /* The right thing, drawn too plainly to charge for (22 December). */
    expect(onSale('desk-lamp')).toBe(false);
  });

  it('gives every food in the registry art, a place on the Food shelf, and no plain-list entry', () => {
    const food = shopShelves().find((shelf) => shelf.id === 'food');
    for (const id of Object.keys(FOOD_PROPS)) {
      if (buyable(id) === undefined) continue;
      expect(hasArt(id), id).toBe(true);
      expect(sellableWithoutArt(id), id).toBe(false);
    }
    const listed = new Set(food?.items.map((item) => item.id));
    for (const item of [...SHOP_ITEMS, ...CATALOGUE]) {
      if (item.id in FOOD_PROPS) expect(listed.has(item.id), item.id).toBe(true);
    }
  });

  it('is never something nobody sells', () => {
    expect(hasArt('a-yacht')).toBe(false);
  });

  it('leaves the shop a shelf worth opening, and no empty tab', () => {
    const shelves = shopShelves();
    const listed = shelves.flatMap((shelf) => shelf.items);
    expect(listed.length).toBeGreaterThanOrEqual(20);
    expect(listed.length).toBeLessThanOrEqual(60);
    expect(new Set(listed.map((item) => item.id)).size).toBe(listed.length);
    for (const shelf of shelves) expect(shelf.items.length, shelf.id).toBeGreaterThan(0);
    for (const item of listed) expect(hasArt(item.id), item.id).toBe(true);
  });
});

describe('the one gate for clothes', () => {
  /** The registry as it will read while the suit is drawn and not yet passed, and after. */
  const SUIT = {
    model: '/assets/garments/full-suit.glb',
    liftedFrom: 'banker',
    slots: ['body', 'legs'],
    fits: { models: ['banker', 'billpayer', 'freeloader'] },
  } as const;
  const HELD: WornModels = { 'full-suit': { ...SUIT, released: false } };
  const PASSED: WornModels = { 'full-suit': { ...SUIT, released: true } };

  it('a row is a model, and a model is not yet a sale', () => {
    expect(hasWornModel('full-suit', HELD)).toBe(true);
    expect(isReleased('full-suit', HELD)).toBe(false);
    expect(isReleased('full-suit', PASSED)).toBe(true);
    expect(hasWornModel('flat-cap', HELD)).toBe(false);
    expect(isReleased('flat-cap', PASSED)).toBe(false);
  });

  it('is never offered to a character it does not fit, and is to one it does', () => {
    expect(fitsWearer('full-suit', 'banker', PASSED)).toBe(true);
    expect(fitsWearer('full-suit', 'freeloader', PASSED)).toBe(true);
    /* His own fur stands through it: not listed, so never offered. */
    expect(fitsWearer('full-suit', 'boss', PASSED)).toBe(false);
    /* No list stated, or nobody asking: it fits. */
    expect(fitsWearer('flat-cap', 'boss', PASSED)).toBe(true);
    expect(fitsWearer('full-suit', undefined, PASSED)).toBe(true);
  });

  it('today sells nothing worn, on the shelf or at the till, whatever has a row', () => {
    for (const item of [...SHOP_ITEMS, ...CATALOGUE]) {
      if (buyable(item.id)?.wearSlot === undefined) continue;
      expect(onSale(item.id), item.id).toBe(isReleased(item.id));
      expect(forSale(item.id), item.id).toBe(isReleased(item.id));
    }
    expect(Object.values(WORN_MODELS).every((row) => typeof row.released === 'boolean')).toBe(true);
  });
});
