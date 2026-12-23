import { describe, expect, it } from 'vitest';
import { hasArt, onSale } from './art.js';
import { CATALOGUE } from './catalogue/index.js';
import { soldAsGood } from './shopGoods.js';
import { SHOP_ITEMS } from './shop.js';
import { SHELF_FOLDS_UNDER, foldThin, shopShelves, type ShelfId } from './shelves.js';

/** A set of shelves holding this many things each. */
function shelvesOf(
  counts: Partial<Record<ShelfId, number>>,
): ReadonlyMap<ShelfId, readonly string[]> {
  return new Map(
    (Object.entries(counts) as [ShelfId, number][]).map(([id, count]) => [
      id,
      Array.from({ length: count }, (_, i) => `${id}-${String(i)}`),
    ]),
  );
}

const sizes = (shelves: ReadonlyMap<ShelfId, readonly unknown[]>): Record<string, number> =>
  Object.fromEntries([...shelves].map(([id, things]) => [id, things.length]));

describe('thin shelves', () => {
  it('fold into their neighbour, and on into the furniture when that is thin too', () => {
    expect(sizes(foldThin(shelvesOf({ food: 30, furniture: 18, home: 2, plants: 1 })))).toEqual({
      food: 30,
      furniture: 21,
    });
    expect(sizes(foldThin(shelvesOf({ furniture: 18, home: 9, plants: 1, kit: 3 })))).toEqual({
      furniture: 18,
      home: 13,
    });
  });

  it('stand on their own again the moment they are full enough', () => {
    const full = shelvesOf({
      furniture: 18,
      home: SHELF_FOLDS_UNDER,
      plants: SHELF_FOLDS_UNDER,
      kit: SHELF_FOLDS_UNDER,
    });
    expect(sizes(foldThin(full))).toEqual(sizes(full));
  });

  it('never put food or clothes among the sofas, however few there are', () => {
    const few = shelvesOf({ food: 1, wear: 1, furniture: 18 });
    expect(sizes(foldThin(few))).toEqual(sizes(few));
  });
});

describe('the shop as it opens today', () => {
  it('has no empty tab and no thin one that has a neighbour to join', () => {
    for (const shelf of shopShelves()) {
      expect(shelf.items.length, shelf.id).toBeGreaterThan(0);
      if (shelf.id === 'home' || shelf.id === 'plants' || shelf.id === 'kit') {
        expect(shelf.items.length, shelf.id).toBeGreaterThanOrEqual(SHELF_FOLDS_UNDER);
      }
    }
  });

  it('loses nothing to the folding and shows nothing twice', () => {
    const listed = shopShelves().flatMap((shelf) => shelf.items.map((item) => item.id));
    const fit = [...new Set([...SHOP_ITEMS, ...CATALOGUE].map((item) => item.id))].filter(
      /* The shops' small goods are bought over a counter (`shopGoods.ts`). */
      (id) => hasArt(id) && onSale(id) && !soldAsGood(id),
    );
    expect([...listed].sort()).toEqual([...fit].sort());
  });

  it('calls the furniture shelf furniture only while that is all it holds', () => {
    const shelves = shopShelves();
    const furniture = shelves.find((shelf) => shelf.id === 'furniture');
    const homeStands = shelves.some((shelf) => shelf.id === 'home');
    expect(furniture?.label).toBe(homeStands ? 'Furniture' : 'For the flat');
  });
});
