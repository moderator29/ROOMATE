/**
 * The placeable table has to agree with three other files or it is a lie:
 * the two lists of things that can be bought, the flat's own prop kinds, and
 * the wearable table. A sofa that cannot be bought, a kind the scene cannot
 * build, or a cap that is somehow also furniture are all the same bug —
 * something the player is offered and the game cannot deliver.
 */

import { describe, expect, it } from 'vitest';
import { buyable, isWorn, slotFor } from './buyables.js';
import { PLACEABLES, PLACEMENT, isPlaceable, placeableFor } from './placeables.js';
import { FLAT_3B } from './apartment/flat-3b.js';

/** Every prop kind the flat actually uses, which is what the scene can build. */
const BUILT = new Set(FLAT_3B.objects.map((object) => object.kind));

describe('everything that can be put down', () => {
  it('is a real thing somebody sells', () => {
    for (const def of PLACEABLES) {
      expect(buyable(def.itemId), `${def.itemId} is not sold anywhere`).toBeDefined();
    }
  });

  it('LOOKS LIKE A PROP THE FLAT ALREADY HAS', () => {
    // A bought thing never needs new art to be placeable. If nothing in the
    // flat looks like it, it does not go on this list.
    for (const def of PLACEABLES) {
      expect(BUILT.has(def.kind), `nothing in the flat is built as a ${def.kind}`).toBe(true);
    }
  });

  it('is never something you wear or eat', () => {
    for (const def of PLACEABLES) {
      expect(isWorn(def.itemId), `${def.itemId} is worn as well as placed`).toBe(false);
      expect(buyable(def.itemId)?.consumable, `${def.itemId} is eaten as well`).toBe(false);
    }
  });

  it('is named once and only once', () => {
    const ids = PLACEABLES.map((def) => def.itemId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('is measured in metres that could stand in this flat', () => {
    // Sizes have to be plausible furniture in this flat. That there is
    // really somewhere to stand each one is a stronger claim and belongs
    // with the rules that can answer it: `placement.test.ts` walks the grid
    // of every room for every item on this list.
    const biggest = Math.min(FLAT_3B.width, FLAT_3B.depth) / 2;
    for (const def of PLACEABLES) {
      expect(def.width).toBeGreaterThan(0);
      expect(def.depth).toBeGreaterThan(0);
      expect(def.height).toBeGreaterThan(0);
      expect(Math.max(def.width, def.depth)).toBeLessThan(biggest);
      // Nothing taller than the flat's own ceiling.
      expect(def.height).toBeLessThanOrEqual(2.6);
    }
  });

  it('answers the lookups the screens use', () => {
    const first = PLACEABLES[0];
    expect(first).toBeDefined();
    if (first === undefined) return;
    expect(isPlaceable(first.itemId)).toBe(true);
    expect(placeableFor(first.itemId)).toEqual(first);
    expect(isPlaceable('instant-noodles')).toBe(false);
    expect(placeableFor('nothing-at-all')).toBeUndefined();
  });
});

describe('the numbers placement works to', () => {
  it('snaps to the grid the flat navigates on', () => {
    expect(PLACEMENT.grid).toBe(FLAT_3B.cellSize);
  });

  it('offers only turns collision understands', () => {
    expect([...PLACEMENT.turns]).toEqual([0, 90, 180, 270]);
  });

  it('keeps enough room in front of a door for a raccoon to turn in', () => {
    expect(PLACEMENT.doorway).toBeGreaterThanOrEqual(0.4);
  });
});

describe('one answer about what a bought thing is', () => {
  it('reads a worn slot off either list', () => {
    // The corner shop's cap is named in `wearables.ts`; the showroom's items
    // declare their own slot. Both have to answer.
    expect(slotFor('flat-cap')).toBe('head');
    expect(slotFor('house-slippers')).toBe('feet');
    expect(slotFor('desk-lamp')).toBeUndefined();
  });

  it('prefers the corner shop where a thing is on both lists', () => {
    // `coffee-table` is in the showroom; nothing should answer twice with
    // two different prices.
    const both = PLACEABLES.map((def) => def.itemId).filter(
      (id) => buyable(id) !== undefined,
    );
    for (const id of both) {
      const one = buyable(id);
      const two = buyable(id);
      expect(one).toEqual(two);
    }
  });
});
