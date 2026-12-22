import { describe, expect, it } from 'vitest';
import { WEAR_SLOTS, slotFor, type Outfit } from '@roomate/content';
import { acquire, emptyInventory, moveItem, type Inventory } from '../items/owned.js';
import { changesAnything, outfitFit, outfitOfWorn, planOutfit, wornOutfit } from './outfit.js';

/** An inventory holding one line of each item named, in order, ids from one. */
function owning(...itemIds: readonly string[]): Inventory {
  let inv = emptyInventory();
  for (const itemId of itemIds) {
    const got = acquire(inv, itemId, 1, { paidMinor: 1_000 });
    if (!got.ok) throw new Error(got.reason);
    inv = got.inventory;
  }
  return inv;
}

/** Put a line on, the way the store does. */
function wearing(inv: Inventory, lineId: number): Inventory {
  const on = moveItem(inv, lineId, 'worn');
  if (!on.ok) throw new Error(on.reason);
  return on.inventory;
}

const CAP = 'flat-cap';
const SHADES = 'dark-shades';
const CHAIN = 'gold-chain';
const SLIPPERS = 'house-slippers';
const PHONES = 'good-headphones';

describe('what the raccoon has on', () => {
  it('reads the worn lines as an outfit', () => {
    const inv = wearing(wearing(owning(CAP, SHADES, SLIPPERS), 1), 2);
    expect(wornOutfit(inv)).toEqual({ head: CAP, face: SHADES });
  });

  it('is empty when nothing is on, however much is owned', () => {
    expect(wornOutfit(owning(CAP, SHADES, CHAIN))).toEqual({});
  });

  it('ignores a line that is owned but not worn', () => {
    const inv = wearing(owning(CAP, SHADES), 1);
    expect(wornOutfit(inv)).toEqual({ head: CAP });
  });

  it('round-trips: saving what is on and planning it back moves nothing', () => {
    const inv = wearing(wearing(owning(CAP, SHADES, SLIPPERS), 1), 3);
    const plan = planOutfit(inv, wornOutfit(inv));
    expect(changesAnything(plan)).toBe(false);
    expect(plan.missing).toEqual([]);
    expect(plan.keep).toEqual(['head', 'feet']);
  });
});

describe('planning an outfit onto a bare raccoon', () => {
  it('puts on one line per slot the outfit names', () => {
    const inv = owning(CAP, SHADES, SLIPPERS);
    const plan = planOutfit(inv, { head: CAP, feet: SLIPPERS });
    expect(plan.putOn).toEqual([1, 3]);
    expect(plan.takeOff).toEqual([]);
    expect(plan.missing).toEqual([]);
  });

  it('plans in the order the wardrobe lists its slots', () => {
    const inv = owning(SLIPPERS, CAP);
    const plan = planOutfit(inv, { feet: SLIPPERS, head: CAP });
    const slots = plan.putOn.map((id) => {
      const line = inv.items.find((entry) => entry.id === id);
      if (line === undefined) throw new Error('no line');
      return slotFor(line.itemId);
    });
    const wanted = WEAR_SLOTS.filter((slot) => slot === 'head' || slot === 'feet');
    expect(slots).toEqual(wanted);
  });

  it('takes nothing off, because nothing was on', () => {
    expect(planOutfit(owning(CAP), { head: CAP }).takeOff).toEqual([]);
  });
});

describe('planning an outfit over another one', () => {
  it('leaves a slot alone when the right thing is already in it', () => {
    const inv = wearing(owning(CAP, SHADES), 1);
    const plan = planOutfit(inv, { head: CAP, face: SHADES });
    expect(plan.keep).toEqual(['head']);
    expect(plan.putOn).toEqual([2]);
  });

  it('swaps a slot by putting the other one on, not by taking the first off', () => {
    const inv = wearing(owning(CAP, PHONES), 1);
    const plan = planOutfit(inv, { head: PHONES });
    expect(plan.putOn).toEqual([2]);
    expect(plan.takeOff).toEqual([]);
  });

  it('bares a slot the outfit does not name', () => {
    const inv = wearing(wearing(owning(CAP, SHADES), 1), 2);
    const plan = planOutfit(inv, { head: CAP });
    expect(plan.takeOff).toEqual(['face']);
    expect(plan.putOn).toEqual([]);
  });

  it('strips everything for an outfit that names nothing', () => {
    const inv = wearing(wearing(owning(CAP, SLIPPERS), 1), 2);
    const plan = planOutfit(inv, {});
    expect(plan.takeOff).toEqual(['head', 'feet']);
    expect(changesAnything(plan)).toBe(true);
  });
});

describe('an outfit that names something sold', () => {
  it('names the gap instead of substituting', () => {
    const plan = planOutfit(owning(SHADES), { head: CAP, face: SHADES });
    expect(plan.missing).toEqual([{ slot: 'head', itemId: CAP }]);
    expect(plan.putOn).toEqual([1]);
  });

  it('bares the slot the missing thing would have filled', () => {
    const inv = wearing(owning(PHONES), 1);
    const plan = planOutfit(inv, { head: CAP });
    expect(plan.missing).toEqual([{ slot: 'head', itemId: CAP }]);
    expect(plan.takeOff).toEqual(['head']);
    expect(plan.putOn).toEqual([]);
  });

  it('counts how much of the outfit still fits', () => {
    expect(outfitFit(owning(SHADES), { head: CAP, face: SHADES })).toEqual({
      wearable: 1,
      named: 2,
    });
  });

  it('counts a whole outfit as whole', () => {
    expect(outfitFit(owning(CAP, SHADES), { head: CAP, face: SHADES })).toEqual({
      wearable: 2,
      named: 2,
    });
  });

  it('counts an empty outfit as nothing to fit', () => {
    expect(outfitFit(owning(CAP), {})).toEqual({ wearable: 0, named: 0 });
  });
});

describe('an outfit filed under the wrong slot', () => {
  /*
   * A corrupt save, not a sale. The player's position is the same — the slot
   * stays bare — and no hat is put on a foot to hide the fault.
   */
  const CROSSED: Outfit = { feet: CAP };

  it('refuses to wear it there', () => {
    const plan = planOutfit(owning(CAP), CROSSED);
    expect(plan.putOn).toEqual([]);
    expect(plan.missing).toEqual([{ slot: 'feet', itemId: CAP }]);
  });

  it('bares the slot it was filed under', () => {
    const inv = wearing(owning(SLIPPERS, CAP), 1);
    const plan = planOutfit(inv, CROSSED);
    expect(plan.takeOff).toEqual(['feet']);
  });
});

describe('two of the same thing', () => {
  it('always picks the oldest line, so wearing twice picks the same one', () => {
    const inv = owning(CAP, CAP);
    expect(planOutfit(inv, { head: CAP }).putOn).toEqual([1]);
    expect(planOutfit(inv, { head: CAP }).putOn).toEqual([1]);
  });

  it('is content when the second one is the one already on', () => {
    const inv = wearing(owning(CAP, CAP), 2);
    const plan = planOutfit(inv, { head: CAP });
    expect(changesAnything(plan)).toBe(false);
    expect(plan.keep).toEqual(['head']);
  });
});

describe('a thing that is not worn at all', () => {
  it('counts a non-wearable in an outfit as missing', () => {
    const plan = planOutfit(owning('tinned-beans'), { head: 'tinned-beans' });
    expect(plan.putOn).toEqual([]);
    expect(plan.missing).toEqual([{ slot: 'head', itemId: 'tinned-beans' }]);
  });
});

describe('an outfit read off the room state', () => {
  it('puts each worn thing in its slot', () => {
    expect(outfitOfWorn(['flat-cap', 'gold-chain'])).toEqual({
      head: 'flat-cap',
      neck: 'gold-chain',
    });
  });

  it('drops what nothing wears and never fills a slot twice', () => {
    expect(outfitOfWorn(['instant-noodles', 'no-such-thing', '<b>'])).toEqual({});
    expect(outfitOfWorn(['flat-cap', 'good-headphones'])).toEqual({ head: 'flat-cap' });
    expect(outfitOfWorn([])).toEqual({});
  });
});
