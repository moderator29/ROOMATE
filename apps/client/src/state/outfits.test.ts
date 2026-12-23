/**
 * Keeping a look, and putting it back on.
 *
 * The rules are tested in `packages/sim`. What is tested here is the part
 * only the client can get wrong: that the note survives a reload, that
 * wearing one really moves the things rather than writing a different
 * record of them, and that a note naming something sold tells the truth
 * instead of quietly dressing the raccoon in something else.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as Content from '@roomate/content';
import { OUTFIT_TUNING, coins, slotFor } from '@roomate/content';
import { useProfile } from './profile.ts';
import { outfitFrom, useThings } from './things.ts';
import { isOn, parseOutfits, slotsOf, useOutfits } from './outfits.ts';

/*
 * These tests are about saving and wearing outfits, not about what is on a
 * shelf today, and they need things to buy that no shop sells yet (nothing
 * worn has a fitted model). So every catalogue thing is treated as on sale
 * here; the sale rule itself is tested in
 * `packages/sim/src/items/tillSale.test.ts`.
 */
vi.mock('@roomate/content', async (importOriginal) => ({
  ...(await importOriginal<typeof Content>()),
  onSale: () => true,
}));

const AT = { day: 2, minuteOfDay: 600 };

const CAP = 'flat-cap';
const SHADES = 'dark-shades';
const SLIPPERS = 'house-slippers';
const PHONES = 'good-headphones';

beforeEach(() => {
  useThings.getState().reset();
  useProfile.getState().reset();
  useOutfits.getState().reset();
  useProfile.setState({ coinsMinor: coins(20_000) });
});

/** Buy one and put it on, the way the wardrobe does. */
function wear(itemId: string): number {
  const bought = useThings.getState().buy(itemId, AT);
  if (!bought.ok) throw new Error(bought.reason);
  const line = [...useThings.getState().items].reverse().find((entry) => entry.itemId === itemId);
  if (line === undefined) throw new Error('no line');
  useThings.getState().putOn(line.id);
  return line.id;
}

/** Buy one and leave it in the bag. */
function own(itemId: string): number {
  const bought = useThings.getState().buy(itemId, AT);
  if (!bought.ok) throw new Error(bought.reason);
  const line = [...useThings.getState().items].reverse().find((entry) => entry.itemId === itemId);
  if (line === undefined) throw new Error('no line');
  return line.id;
}

describe('the save file', () => {
  it('takes an empty list from nothing at all', () => {
    expect(parseOutfits(null)).toEqual({ outfits: [], nextId: 1 });
    expect(parseOutfits('not a list').outfits).toEqual([]);
  });

  it('keeps a good list', () => {
    const read = parseOutfits({
      outfits: [{ id: 1, name: 'Night out', outfit: { head: CAP } }],
      nextId: 2,
    });
    expect(read.outfits).toHaveLength(1);
    expect(read.outfits[0]?.outfit).toEqual({ head: CAP });
  });

  it('finds a coat saved before jackets had a slot of their own', () => {
    const read = parseOutfits({
      outfits: [{ id: 1, name: 'Wet day', outfit: { body: 'rain-coat' } }],
      nextId: 2,
    });
    expect(read.outfits[0]?.outfit).toEqual({ outer: 'rain-coat' });
  });

  it('drops a slot this build has never heard of, and keeps the rest', () => {
    const read = parseOutfits({
      outfits: [{ id: 1, name: 'Old', outfit: { head: CAP, antennae: 'who-knows' } }],
      nextId: 2,
    });
    expect(read.outfits[0]?.outfit).toEqual({ head: CAP });
  });

  it('pushes the next id past the highest, so a save cannot collide', () => {
    const read = parseOutfits({
      outfits: [{ id: 7, name: 'Kept', outfit: { head: CAP } }],
      nextId: 2,
    });
    expect(read.nextId).toBe(8);
  });

  it('refuses a list longer than may be kept', () => {
    const many = Array.from({ length: OUTFIT_TUNING.most + 1 }, (_unused, index) => ({
      id: index + 1,
      name: `Look ${index}`,
      outfit: { head: CAP },
    }));
    expect(parseOutfits({ outfits: many, nextId: 99 }).outfits).toEqual([]);
  });
});

describe('keeping what you have on', () => {
  it('writes down the slots, not a picture of them, and leaves the feet bare', () => {
    wear(CAP);
    wear(SLIPPERS);
    const kept = useOutfits.getState().keep();
    expect(kept.ok).toBe(true);
    if (!kept.ok) return;
    expect(kept.outfit.outfit).toEqual({ head: CAP });
  });

  it('starts barefoot: shoes on the day are never part of the look', () => {
    wear(SLIPPERS);
    expect(useOutfits.getState().keep()).toEqual({ ok: false, reason: 'bare' });
    wear(CAP);
    const kept = useOutfits.getState().keep();
    if (!kept.ok) throw new Error(kept.reason);
    expect(kept.outfit.outfit.feet).toBeUndefined();
    expect(isOn(kept.outfit.outfit)).toBe(true);
  });

  it('refuses when nothing is on, rather than keeping a blank', () => {
    own(CAP);
    const kept = useOutfits.getState().keep();
    expect(kept).toEqual({ ok: false, reason: 'bare' });
    expect(useOutfits.getState().outfits).toEqual([]);
  });

  it('names each one differently', () => {
    wear(CAP);
    useOutfits.getState().keep();
    wear(SHADES);
    useOutfits.getState().keep();
    const names = useOutfits.getState().outfits.map((entry) => entry.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('stops at the limit and says so', () => {
    wear(CAP);
    for (let n = 0; n < OUTFIT_TUNING.most; n += 1) useOutfits.getState().keep();
    expect(useOutfits.getState().outfits).toHaveLength(OUTFIT_TUNING.most);
    expect(useOutfits.getState().keep()).toEqual({ ok: false, reason: 'full' });
  });
});

describe('putting one back on', () => {
  it('moves the real things, so the scene sees it', () => {
    wear(CAP);
    const kept = useOutfits.getState().keep();
    if (!kept.ok) throw new Error(kept.reason);

    useThings.getState().takeOff('head');
    expect(outfitFrom(useThings.getState())).toEqual({});

    const put = useOutfits.getState().wear(kept.outfit.id);
    expect(put.ok).toBe(true);
    expect(outfitFrom(useThings.getState())).toEqual({ head: CAP });
  });

  it('bares a slot the outfit does not name', () => {
    wear(CAP);
    const kept = useOutfits.getState().keep();
    if (!kept.ok) throw new Error(kept.reason);

    wear(SLIPPERS);
    expect(outfitFrom(useThings.getState())).toEqual({ head: CAP, feet: SLIPPERS });

    useOutfits.getState().wear(kept.outfit.id);
    expect(outfitFrom(useThings.getState())).toEqual({ head: CAP });
  });

  it('swaps one slot for another thing in the same slot', () => {
    wear(CAP);
    const kept = useOutfits.getState().keep();
    if (!kept.ok) throw new Error(kept.reason);

    wear(PHONES);
    expect(slotFor(PHONES)).toBe('head');
    expect(outfitFrom(useThings.getState())).toEqual({ head: PHONES });

    useOutfits.getState().wear(kept.outfit.id);
    expect(outfitFrom(useThings.getState())).toEqual({ head: CAP });
  });

  it('says nothing moved when the raccoon is already in it', () => {
    wear(CAP);
    const kept = useOutfits.getState().keep();
    if (!kept.ok) throw new Error(kept.reason);
    const put = useOutfits.getState().wear(kept.outfit.id);
    expect(put).toEqual({ ok: true, missing: [], moved: false });
  });

  it('refuses an outfit it has never heard of', () => {
    expect(useOutfits.getState().wear(404)).toEqual({ ok: false, reason: 'unknown' });
  });
});

describe('an outfit naming something sold', () => {
  /** Keep a two-piece look, then sell one of the two. */
  function keptThenSold(): number {
    wear(CAP);
    const shades = wear(SHADES);
    const kept = useOutfits.getState().keep();
    if (!kept.ok) throw new Error(kept.reason);
    useThings.getState().takeOff('face');
    const sold = useThings.getState().sell(shades, AT);
    if (!sold.ok) throw new Error(sold.reason);
    return kept.outfit.id;
  }

  it('puts on what is left and names what is gone', () => {
    const id = keptThenSold();
    useThings.getState().takeOff('head');

    const put = useOutfits.getState().wear(id);
    expect(put.ok).toBe(true);
    if (!put.ok) return;
    expect(put.missing).toEqual([{ slot: 'face', itemId: SHADES }]);
    expect(outfitFrom(useThings.getState())).toEqual({ head: CAP });
  });

  it('never dresses the raccoon in a stand-in', () => {
    const id = keptThenSold();
    own(PHONES);
    useOutfits.getState().wear(id);
    const on = outfitFrom(useThings.getState());
    expect(on.face).toBeUndefined();
    expect(on.head).toBe(CAP);
  });

  it('refuses outright when every piece of it is gone', () => {
    const cap = wear(CAP);
    const kept = useOutfits.getState().keep();
    if (!kept.ok) throw new Error(kept.reason);
    useThings.getState().takeOff('head');
    const sold = useThings.getState().sell(cap, AT);
    if (!sold.ok) throw new Error(sold.reason);
    expect(useOutfits.getState().wear(kept.outfit.id)).toEqual({ ok: false, reason: 'gone' });
  });
});

describe('naming and forgetting', () => {
  function keptOne(): number {
    wear(CAP);
    const kept = useOutfits.getState().keep();
    if (!kept.ok) throw new Error(kept.reason);
    return kept.outfit.id;
  }

  it('takes a new name, trimmed', () => {
    const id = keptOne();
    const named = useOutfits.getState().rename(id, '  Rainy day  ');
    expect(named.ok).toBe(true);
    expect(useOutfits.getState().outfits[0]?.name).toBe('Rainy day');
  });

  it('refuses an empty name instead of storing a blank card', () => {
    const id = keptOne();
    expect(useOutfits.getState().rename(id, '   ')).toEqual({ ok: false, reason: 'name' });
    expect(useOutfits.getState().outfits[0]?.name).not.toBe('');
  });

  it('cuts a name to what a card can print', () => {
    const id = keptOne();
    useOutfits.getState().rename(id, 'a'.repeat(OUTFIT_TUNING.longestName + 20));
    expect(useOutfits.getState().outfits[0]?.name.length).toBe(OUTFIT_TUNING.longestName);
  });

  it('forgets the note and keeps the clothes', () => {
    const id = keptOne();
    useOutfits.getState().forget(id);
    expect(useOutfits.getState().outfits).toEqual([]);
    expect(outfitFrom(useThings.getState())).toEqual({ head: CAP });
  });

  it('frees the name, so the next one is offered it again', () => {
    const id = keptOne();
    const name = useOutfits.getState().outfits[0]?.name;
    useOutfits.getState().forget(id);
    useOutfits.getState().keep();
    expect(useOutfits.getState().outfits[0]?.name).toBe(name);
  });

  it('never reuses an id after forgetting one', () => {
    const id = keptOne();
    useOutfits.getState().forget(id);
    const again = useOutfits.getState().keep();
    if (!again.ok) throw new Error(again.reason);
    expect(again.outfit.id).not.toBe(id);
  });
});

describe('what a card reads off an outfit', () => {
  it('knows when the raccoon is wearing exactly this', () => {
    wear(CAP);
    expect(isOn({ head: CAP })).toBe(true);
    expect(isOn({ head: PHONES })).toBe(false);
  });

  it('is not fooled by an outfit that is only half on', () => {
    wear(CAP);
    expect(isOn({ head: CAP, face: SHADES })).toBe(false);
  });

  it('is not fooled by something extra on top of it', () => {
    wear(CAP);
    wear(SHADES);
    expect(isOn({ head: CAP })).toBe(false);
  });

  it('reads shoes as the day, not the look: slippers on, the outfit is still on', () => {
    wear(CAP);
    wear(SLIPPERS);
    expect(isOn({ head: CAP })).toBe(true);
  });

  it('lists the slots an outfit fills, in the wardrobe order', () => {
    expect(slotsOf({ feet: SLIPPERS, head: CAP })).toEqual([
      { slot: 'head', itemId: CAP },
      { slot: 'feet', itemId: SLIPPERS },
    ]);
  });

  it('leaves out a slot filled with something that cannot go there', () => {
    expect(slotsOf({ feet: CAP })).toEqual([]);
  });
});
