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
import { CATALOGUE, SHOP_ITEMS, slotFor, type WearSlot } from '@roomate/content';
import { drawnWear, hasWornModel } from './WornItems.tsx';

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
