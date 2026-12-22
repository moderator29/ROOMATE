import { describe, expect, it } from 'vitest';
import { FOOD_MODELS, WORN_MODELS, hasArt } from './art.js';
import { buyable } from './buyables.js';
import { PLACEABLES } from './placeables.js';
import { SHOP_ITEMS } from './shop.js';

describe('what has art', () => {
  it('is every thing that stands in the flat as itself', () => {
    for (const placeable of PLACEABLES) {
      if (buyable(placeable.itemId) === undefined) continue;
      if (buyable(placeable.itemId)?.wearSlot !== undefined) continue;
      expect(hasArt(placeable.itemId), placeable.itemId).toBe(true);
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

  it('leaves the corner shop a shelf worth opening', () => {
    expect(SHOP_ITEMS.filter((item) => hasArt(item.id)).length).toBeGreaterThanOrEqual(5);
  });
});
