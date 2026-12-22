import { describe, expect, it } from 'vitest';
import { FOOD_MODELS, hasArt, onSale } from './art.js';
import { CATALOGUE } from './catalogue/index.js';
import { sellableWithoutArt } from './foodWithoutArt.js';
import { forSale } from './missingWearables.js';
import { WORN_MODELS } from './wornModels.js';
import { buyable } from './buyables.js';
import { PLACEABLES } from './placeables.js';
import { shopShelves } from './shelves.js';
import { SHOP_ITEMS } from './shop.js';

describe('what has art', () => {
  it('is every thing that stands in the flat as itself, and no stand-in', () => {
    for (const placeable of PLACEABLES) {
      const thing = buyable(placeable.itemId);
      if (thing === undefined || thing.wearSlot !== undefined) continue;
      expect(hasArt(placeable.itemId), placeable.itemId).toBe(!placeable.standIn);
    }
  });

  it('is no worn thing and no food until a registry holds its model', () => {
    for (const item of SHOP_ITEMS) {
      const thing = buyable(item.id);
      if (thing?.wearSlot !== undefined) {
        expect(hasArt(item.id), item.id).toBe(item.id in WORN_MODELS);
      } else if (thing?.consumable === true) {
        expect(hasArt(item.id), item.id).toBe(item.id in FOOD_MODELS);
      }
    }
  });

  it('gives the shelf and the till one answer for everything in the catalogue', () => {
    for (const item of [...SHOP_ITEMS, ...CATALOGUE]) {
      expect(onSale(item.id), item.id).toBe(forSale(item.id));
    }
  });

  it('lets food through with no picture, and nothing else', () => {
    expect(sellableWithoutArt('instant-noodles')).toBe(true);
    expect(onSale('instant-noodles')).toBe(true);
    expect(hasArt('instant-noodles')).toBe(false);
    expect(sellableWithoutArt('flat-cap')).toBe(false);
    expect(onSale('flat-cap')).toBe(false);
    expect(sellableWithoutArt('tool-box')).toBe(false);
    expect(onSale('tool-box')).toBe(false);
    expect(onSale('desk-lamp')).toBe(true);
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
