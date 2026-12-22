/**
 * Everything sold for the head, the face and the back is actually drawn.
 *
 * `WornItems.tsx` falls back to a plain block when nothing has modelled a
 * wearable, which is the right fallback — a purchase that is not drawn is a
 * refund request — but it is a fallback, not a finish, and nothing was
 * stopping the catalogue from quietly filling up with blocks. Six pairs of
 * glasses, two hats and three bags were already being drawn as wooden cubes
 * on a raccoon's face and back when this was written.
 *
 * So these are the three slots the customisation route is proven on — a cap,
 * a pair of glasses, a bag — and every item the game sells for one of them
 * has to have a shape. The other slots are not held to it yet; that gap is
 * written up in `docs/TODO.md` rather than hidden by a loose test.
 */

import { describe, expect, it } from 'vitest';
import {
  BRANDS,
  CATALOGUE,
  MISSING_WEARABLES,
  brandShelfStock,
  SHOP_ITEMS,
  forSale,
  slotFor,
  venueStock,
  VENUES,
  WORN_MODELS,
  type WearSlot,
} from '@roomate/content';
import { drawnWear, hasWornModel, isDrawnWear } from './WornItems.tsx';

/** The slots this lane carried end to end. */
const PROVEN: readonly WearSlot[] = ['head', 'face', 'back'];

/** Every id either list sells, once. */
const SOLD: readonly string[] = [
  ...new Set([...SHOP_ITEMS.map((entry) => entry.id), ...CATALOGUE.map((entry) => entry.id)]),
];

describe('what the shelves sell and what the raccoon can show', () => {
  it('draws a real shape for everything worn on the head, face or back', () => {
    for (const id of SOLD) {
      const slot = slotFor(id);
      if (slot === undefined || !PROVEN.includes(slot)) continue;
      expect(hasWornModel(id), `${id} (${slot}) is sold but drawn as a plain block`).toBe(true);
    }
  });

  it('sells at least one thing for each of those slots', () => {
    for (const slot of PROVEN) {
      const sold = SOLD.filter((id) => slotFor(id) === slot);
      expect(sold.length, slot).toBeGreaterThan(0);
    }
  });

  it('puts the bags on the back, where a bag goes, and not in a paw', () => {
    expect(slotFor('backpack-day')).toBe('back');
    expect(slotFor('shoulder-bag')).toBe('back');
    expect(slotFor('tote-bag')).toBe('back');
  });

  it('draws a bag on every raccoon: nobody has a back of their own', () => {
    const drawn = drawnWear({ back: 'backpack-day' }, 'boss');
    expect(drawn.map((entry) => entry.slot)).toEqual(['back']);
  });
});

/**
 * Every slot, as a ratchet (15 December). What is sold to wear has a mesh,
 * or it is on `MISSING_WEARABLES` and off the shelves; and nothing on that
 * list may have a mesh, so modelling an item means taking it off the list.
 */
describe('every worn slot has a mesh, or is named and not sold', () => {
  const missing = new Map(MISSING_WEARABLES.map((entry) => [entry.id, entry.slot]));

  /*
   * "Drawn" means drawn on the raccoon: a model, in a slot that is put on
   * him. The wooden block a wearable falls back to is not a model, and a
   * top with a rigid shape in an undrawn slot is not on him either.
   */
  it('draws everything worn that is not on the list', () => {
    const gaps = SOLD.filter((id) => slotFor(id) !== undefined)
      .filter((id) => !isDrawnWear(id) && !missing.has(id))
      .map((id) => `${id} (${String(slotFor(id))})`);
    expect(gaps, 'worn but drawn as nothing; model it or name it in MISSING_WEARABLES').toEqual([]);
  });

  it('takes an item off the list the moment it has a mesh', () => {
    const modelled = MISSING_WEARABLES.filter((entry) => isDrawnWear(entry.id)).map((e) => e.id);
    expect(modelled, 'modelled now: remove from MISSING_WEARABLES').toEqual([]);
  });

  it('names each listed item with the slot it is really worn in', () => {
    for (const entry of MISSING_WEARABLES) expect(slotFor(entry.id), entry.id).toBe(entry.slot);
  });

  it('keeps every listed item off every shelf', () => {
    for (const entry of MISSING_WEARABLES) expect(forSale(entry.id), entry.id).toBe(false);
    for (const venue of VENUES) {
      for (const item of venueStock(venue)) {
        expect(missing.has(item.id), `${venue.id} sells ${item.id}`).toBe(false);
      }
    }
    for (const brand of BRANDS) {
      for (const item of brandShelfStock(brand)) {
        expect(missing.has(item.id), `${brand.id} sells ${item.id}`).toBe(false);
      }
    }
  });

  it('sells nothing to wear on any shelf that is not drawn on the raccoon', () => {
    const shelves = [
      ...VENUES.map((venue) => ({ at: venue.id, stock: venueStock(venue) })),
      ...BRANDS.map((brand) => ({ at: brand.id, stock: brandShelfStock(brand) })),
    ];
    for (const { at, stock } of shelves) {
      const undrawn = stock
        .filter((item) => slotFor(item.id) !== undefined && !isDrawnWear(item.id))
        .map((item) => item.id);
      expect(undrawn, `${at} sells these to wear, drawn as nothing or a block`).toEqual([]);
    }
  });

  it('counts the wooden block as not drawn', () => {
    expect(isDrawnWear('no-such-wearable')).toBe(false);
  });

  it('puts nothing worn on a brand shelf without a fitted model', () => {
    for (const brand of BRANDS) {
      if (brand.shelves === undefined) continue;
      for (const item of brandShelfStock(brand)) {
        if (slotFor(item.id) === undefined) continue;
        expect(item.id in WORN_MODELS, `${brand.id} sells ${item.id} unfitted`).toBe(true);
      }
    }
  });
});
