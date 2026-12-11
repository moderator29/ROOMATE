import { describe, expect, it } from 'vitest';
import { SHOP_ITEMS } from './shop.js';
import {
  BARE,
  SLOT_EMPTY,
  SLOT_LABEL,
  SLOT_SOCKET,
  WEARABLES,
  WEAR_SLOTS,
  equip,
  isWearable,
  isWearing,
  slotSummary,
  unequip,
  wearableFor,
  wearablesForSlot,
  worn,
} from './wearables.js';

/**
 * The invariant that matters most: a wearable is a shop item, not a second
 * catalogue. The moment these are allowed to drift there are two lists of
 * things that exist in the game, and a player can wear something they can
 * never buy.
 */
describe('the wearable catalogue', () => {
  it('only names items the shop actually sells', () => {
    const sold = new Set(SHOP_ITEMS.map((item) => item.id));
    for (const wearable of WEARABLES) {
      expect(sold, `${wearable.itemId} is worn but not sold`).toContain(wearable.itemId);
    }
  });

  it('names each item once', () => {
    const ids = WEARABLES.map((w) => w.itemId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every slot a label, an empty line and a socket', () => {
    for (const slot of WEAR_SLOTS) {
      expect(SLOT_LABEL[slot]).toBeTruthy();
      expect(SLOT_EMPTY[slot]).toBeTruthy();
      expect(SLOT_SOCKET[slot]).toBeTruthy();
    }
  });

  it('writes empty-slot lines as plain English, not a placeholder', () => {
    for (const slot of WEAR_SLOTS) {
      const line = SLOT_EMPTY[slot].toLowerCase();
      expect(line).not.toContain('tbd');
      expect(line).not.toContain('coming soon');
      expect(line).not.toContain('none');
    }
  });
});

describe('the back slot', () => {
  /*
   * A bag on the back is the third thing the customisation route was proven
   * on, after a cap and a pair of glasses. It was added late, so these are
   * the facts the rest of the game reads off it.
   */
  it('is a slot like any other, with a label, a line and a socket', () => {
    expect(WEAR_SLOTS).toContain('back');
    expect(SLOT_LABEL.back).toBe('Back');
    expect(SLOT_EMPTY.back).toBe('Nothing on your back');
    expect(SLOT_SOCKET.back).toBe('back');
  });

  it('hangs off its own socket, not the chest or a paw', () => {
    expect(SLOT_SOCKET.back).not.toBe(SLOT_SOCKET.body);
    expect(SLOT_SOCKET.back).not.toBe(SLOT_SOCKET.hands);
  });

  it('is worn between the body and the legs, so a coat lists above a pack', () => {
    const order = [...WEAR_SLOTS];
    expect(order.indexOf('back')).toBeGreaterThan(order.indexOf('body'));
    expect(order.indexOf('back')).toBeLessThan(order.indexOf('legs'));
  });
});

describe('putting things on and taking them off', () => {
  it('starts bare', () => {
    expect(worn(BARE)).toEqual([]);
  });

  it('puts a hat on your head', () => {
    const outfit = equip(BARE, 'flat-cap');
    expect(outfit.head).toBe('flat-cap');
    expect(isWearing(outfit, 'flat-cap')).toBe(true);
  });

  it('takes the last thing off when a second fills the same slot', () => {
    // A raccoon has one head: the cap comes off when the headphones go on.
    const outfit = equip(equip(BARE, 'flat-cap'), 'good-headphones');
    expect(outfit.head).toBe('good-headphones');
    expect(isWearing(outfit, 'flat-cap')).toBe(false);
    expect(worn(outfit)).toHaveLength(1);
  });

  it('leaves other slots alone', () => {
    const outfit = equip(equip(BARE, 'flat-cap'), 'gold-chain');
    expect(outfit.head).toBe('flat-cap');
    expect(outfit.neck).toBe('gold-chain');
    expect(worn(outfit)).toHaveLength(2);
  });

  it('ignores an item that cannot be worn, rather than throwing', () => {
    // Callers route every "use this" through equip; a tin of biscuits is not
    // an error, it is just not a hat.
    const outfit = equip(BARE, 'biscuit-tin');
    expect(outfit).toEqual(BARE);
    expect(isWearable('biscuit-tin')).toBe(false);
  });

  it('takes a slot off, and shrugs at an empty one', () => {
    const dressed = equip(BARE, 'dark-shades');
    expect(unequip(dressed, 'face')).toEqual(BARE);
    expect(unequip(BARE, 'face')).toEqual(BARE);
  });

  it('never mutates the outfit it was given', () => {
    const before = equip(BARE, 'flat-cap');
    const copy = { ...before };
    equip(before, 'gold-chain');
    unequip(before, 'head');
    expect(before).toEqual(copy);
  });

  it('lists what is worn top down, whatever order it went on', () => {
    const outfit = equip(equip(equip(BARE, 'rubber-gloves'), 'flat-cap'), 'dark-shades');
    expect(worn(outfit).map((w) => w.slot)).toEqual(['head', 'face', 'hands']);
  });
});

describe('what a screen prints', () => {
  it('uses the name the shop gives, so the two cannot drift apart', () => {
    const outfit = equip(BARE, 'gold-chain');
    const sold = SHOP_ITEMS.find((item) => item.id === 'gold-chain');
    expect(slotSummary(outfit, 'neck')).toBe(sold?.name);
  });

  it('says what is missing when a slot is empty', () => {
    expect(slotSummary(BARE, 'feet')).toBe(SLOT_EMPTY.feet);
  });

  it('groups the catalogue by slot for a wardrobe tab', () => {
    const head = wearablesForSlot('head').map((w) => w.itemId);
    expect(head).toContain('flat-cap');
    expect(head).toContain('good-headphones');
    expect(head).not.toContain('gold-chain');
  });

  it('knows what an item is', () => {
    expect(wearableFor('dark-shades')?.slot).toBe('face');
    expect(wearableFor('instant-noodles')).toBeUndefined();
  });
});
