import { describe, expect, it } from 'vitest';
import { FOOD_MODELS, hasArt } from './art.js';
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
