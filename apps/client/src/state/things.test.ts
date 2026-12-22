/**
 * The things store: what owning something means on the client.
 *
 * The rules themselves are tested in `packages/sim`. What is tested here is
 * the part only the client can get wrong: that the save file survives, that
 * the record the old build kept is brought across rather than thrown away,
 * that the purse and the lines move together, and that the four places a
 * thing can be are kept in step with the outfit the scene reads.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as Content from '@roomate/content';
import { PURSE, slotFor } from '@roomate/content';
import { itemsIn } from '@roomate/sim';
import { useProfile } from './profile.ts';
import { useJar } from './jar.ts';
import {
  countsOf,
  linesFromCounts,
  outfitFrom,
  parseThings,
  placedInFlat,
  spotTakes,
  useThings,
} from './things.ts';

/*
 * These tests are about owning, wearing and placing, not about what is on a shelf today, and
 * they need things to buy that no shop sells yet (nothing worn has a fitted
 * model). So every catalogue thing is treated as on sale here; the sale rule
 * itself is tested in `packages/sim/src/items/tillSale.test.ts`.
 */
vi.mock('@roomate/content', async (importOriginal) => ({
  ...(await importOriginal<typeof Content>()),
  onSale: () => true,
}));

const AT = { day: 2, minuteOfDay: 600 };

const FOOD = 'instant-noodles';
const CAP = 'flat-cap';
const LAMP = 'desk-lamp';

/** The middle of the living room's open floor, clear of the flat's own props. */
const OPEN = { x: 5.5, z: 2.5 };

beforeEach(() => {
  useThings.getState().reset();
  useProfile.getState().reset();
});

describe('the save file', () => {
  it('takes an empty collection from nothing at all', () => {
    expect(parseThings(null)).toEqual({ items: [], nextId: 1, placements: [] });
    expect(parseThings('not a collection').items).toEqual([]);
  });

  it('keeps a good collection', () => {
    const stored = {
      items: [
        {
          id: 1,
          itemId: FOOD,
          count: 2,
          place: 'carried',
          acquiredDay: 1,
          paidMinor: 400,
          stacks: true,
        },
      ],
      nextId: 2,
      placements: [],
    };
    expect(parseThings(stored).items).toHaveLength(1);
  });

  it('THROWS AWAY LINES THAT SHARE AN ID, RATHER THAN WRITING OVER THEM', () => {
    const line = {
      id: 1,
      itemId: FOOD,
      count: 1,
      place: 'carried' as const,
      acquiredDay: 1,
      paidMinor: 200,
      stacks: true,
    };
    const read = parseThings({ items: [line, { ...line }], nextId: 2, placements: [] });
    expect(read.items).toEqual([]);
  });

  it('pushes the next id past the highest line, so a buy cannot collide', () => {
    const read = parseThings({
      items: [
        {
          id: 9,
          itemId: FOOD,
          count: 1,
          place: 'carried',
          acquiredDay: 1,
          paidMinor: 200,
          stacks: true,
        },
      ],
      nextId: 1,
      placements: [],
    });
    expect(read.nextId).toBe(10);
  });

  it('drops a spot whose line is gone, so no prop stands with no owner', () => {
    const read = parseThings({
      items: [],
      nextId: 1,
      placements: [{ lineId: 4, itemId: LAMP, x: 3, z: 3, rotation: 0 }],
    });
    expect(read.placements).toEqual([]);
  });
});

describe('the record an older build kept', () => {
  it('becomes lines, in the places a purchase would have put them', () => {
    const brought = linesFromCounts({ [FOOD]: 3, [CAP]: 1, [LAMP]: 1 });
    expect(countsOf(brought)).toEqual({ [FOOD]: 3, [CAP]: 1, [LAMP]: 1 });
    const inventory = { items: brought.items, nextId: brought.nextId };
    // Food stacks into one line in the bag; the cap is in the bag unstacked;
    // the lamp belongs to the flat and is standing nowhere yet.
    expect(itemsIn(inventory, 'carried')).toHaveLength(2);
    expect(itemsIn(inventory, 'flat')).toHaveLength(1);
    expect(brought.placements).toEqual([]);
  });

  it('ignores a count that is not a count, and an item nobody sells', () => {
    const brought = linesFromCounts({ [FOOD]: 0, 'moon-on-a-stick': 2 });
    expect(brought.items).toEqual([]);
  });
});

describe('buying something', () => {
  it('takes the price out of the purse and writes the line', () => {
    const before = useProfile.getState().coinsMinor;
    const done = useThings.getState().buy(FOOD, AT);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(useProfile.getState().coinsMinor).toBe(before - done.paidMinor);
    expect(countsOf(useThings.getState())[FOOD]).toBe(1);
  });

  it('LEAVES THE PURSE AND THE LINES ALONE WHEN IT IS REFUSED', () => {
    // The gold chain costs more than a new player has.
    const before = useProfile.getState().coinsMinor;
    const refused = useThings.getState().buy('gold-chain', AT);
    expect(refused.ok).toBe(false);
    expect(useProfile.getState().coinsMinor).toBe(before);
    expect(useThings.getState().items).toEqual([]);
  });

  it('keeps the profile mirror in step on every movement', () => {
    useThings.getState().buy(FOOD, AT);
    useThings.getState().buy(FOOD, AT);
    expect(useProfile.getState().owned[FOOD]).toBe(2);
    useThings.getState().useUp(FOOD);
    expect(useProfile.getState().owned[FOOD]).toBe(1);
  });

  it('starts a new player on the purse the economy sets', () => {
    expect(useProfile.getState().coinsMinor).toBe(PURSE.start);
  });
});

describe('eating one', () => {
  it('takes one off the stack', () => {
    useThings.getState().buy(FOOD, AT, 2);
    expect(useThings.getState().useUp(FOOD)).toEqual({ ok: true });
    expect(countsOf(useThings.getState())[FOOD]).toBe(1);
  });

  it('LEAVES NO EMPTY ROW WHEN THE LAST ONE GOES', () => {
    useThings.getState().buy(FOOD, AT);
    useThings.getState().useUp(FOOD);
    expect(useThings.getState().items).toEqual([]);
    expect(useProfile.getState().owned[FOOD]).toBeUndefined();
  });

  it('refuses to use what is not held', () => {
    expect(useThings.getState().useUp(FOOD).ok).toBe(false);
  });
});

describe('spending a line a kitchen is holding', () => {
  it('takes a count off a stored line and splits what was paid with it', () => {
    const bought = useThings.getState().buy(FOOD, AT, 4);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    useThings.getState().putAway(bought.line.id);
    const paid = bought.paidMinor;

    expect(useThings.getState().consume(bought.line.id, 3)).toEqual({ ok: true });
    const left = useThings.getState().items.find((line) => line.id === bought.line.id);
    expect(left?.count).toBe(1);
    expect(left?.place).toBe('stored');
    expect(left?.paidMinor).toBe(Math.round(paid / 4));
  });

  it('LEAVES NO EMPTY ROW WHEN THE LAST ONE IS SPENT', () => {
    const bought = useThings.getState().buy(FOOD, AT, 2);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    useThings.getState().putAway(bought.line.id);
    expect(useThings.getState().consume(bought.line.id, 2)).toEqual({ ok: true });
    expect(useThings.getState().items).toEqual([]);
    expect(useProfile.getState().owned[FOOD]).toBeUndefined();
  });

  it('refuses a count the line cannot cover, and a line nobody owns', () => {
    const bought = useThings.getState().buy(FOOD, AT);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    expect(useThings.getState().consume(bought.line.id, 2).ok).toBe(false);
    expect(countsOf(useThings.getState())[FOOD]).toBe(1);
    expect(useThings.getState().consume(bought.line.id + 99).ok).toBe(false);
  });
});

describe('wearing something', () => {
  it('moves the line to worn and tells the scene what to hang', () => {
    const bought = useThings.getState().buy(CAP, AT);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    expect(useThings.getState().putOn(bought.line.id)).toEqual({ ok: true });
    const things = useThings.getState();
    expect(itemsIn({ items: things.items, nextId: things.nextId }, 'worn')).toHaveLength(1);
    expect(outfitFrom(things)['head']).toBe(CAP);
    expect(useProfile.getState().outfit['head']).toBe(CAP);
  });

  it('ONE THING PER SLOT: A SECOND CAP TAKES THE FIRST OFF', () => {
    // Two things for one slot costs more than a new player carries.
    useProfile.getState().addCoins(50_000);
    const first = useThings.getState().buy(CAP, AT);
    const second = useThings.getState().buy('good-headphones', AT);
    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(slotFor(CAP)).toBe(slotFor('good-headphones'));
    useThings.getState().putOn(first.line.id);
    useThings.getState().putOn(second.line.id);
    const things = useThings.getState();
    expect(itemsIn({ items: things.items, nextId: things.nextId }, 'worn')).toHaveLength(1);
    expect(outfitFrom(things)['head']).toBe('good-headphones');
    // The first one is back in the bag rather than quietly lost.
    expect(countsOf(things)[CAP]).toBe(1);
  });

  it('takes it off, back into the bag', () => {
    const bought = useThings.getState().buy(CAP, AT);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    useThings.getState().putOn(bought.line.id);
    useThings.getState().takeOff('head');
    const things = useThings.getState();
    expect(outfitFrom(things)['head']).toBeUndefined();
    expect(useProfile.getState().outfit['head']).toBeUndefined();
    expect(itemsIn({ items: things.items, nextId: things.nextId }, 'carried')).toHaveLength(1);
  });

  it('refuses to wear something that is not worn at all', () => {
    const bought = useThings.getState().buy(LAMP, AT);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    expect(useThings.getState().putOn(bought.line.id).ok).toBe(false);
  });
});

describe('putting it in the flat', () => {
  it('stands it somewhere legal and the scene can build it', () => {
    const bought = useThings.getState().buy(LAMP, AT);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    expect(bought.place).toBe('flat');
    expect(useThings.getState().putDown(bought.line.id, OPEN.x, OPEN.z)).toEqual({ ok: true });
    const things = useThings.getState();
    expect(things.placements).toHaveLength(1);
    const objects = placedInFlat(things);
    expect(objects).toHaveLength(1);
    expect(objects[0]?.kind).toBe('lamp');
    expect(objects[0]?.room).toBe('living');
  });

  it('REFUSES A SPOT IN A WALL, AND SAYS SO IN A SENTENCE', () => {
    const bought = useThings.getState().buy(LAMP, AT);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    const refused = useThings.getState().putDown(bought.line.id, 0, 0);
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.reason.length).toBeGreaterThan(8);
    expect(useThings.getState().placements).toEqual([]);
  });

  it('moves it rather than cloning it', () => {
    const bought = useThings.getState().buy(LAMP, AT);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    useThings.getState().putDown(bought.line.id, OPEN.x, OPEN.z);
    useThings.getState().putDown(bought.line.id, 7.5, 4.5);
    expect(useThings.getState().placements).toHaveLength(1);
  });

  it('can be picked up again, and is still owned', () => {
    const bought = useThings.getState().buy(LAMP, AT);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    useThings.getState().putDown(bought.line.id, OPEN.x, OPEN.z);
    useThings.getState().pickUp(bought.line.id);
    expect(useThings.getState().placements).toEqual([]);
    expect(countsOf(useThings.getState())[LAMP]).toBe(1);
  });

  it('shades the plan the same way the rules answer', () => {
    const things = useThings.getState();
    expect(spotTakes(things, 1, LAMP, OPEN.x, OPEN.z)).toBe(true);
    expect(spotTakes(things, 1, LAMP, 0, 0)).toBe(false);
  });
});

describe('selling one back', () => {
  it('puts the coins in the purse and takes the thing away', () => {
    const bought = useThings.getState().buy(LAMP, AT);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    const after = useProfile.getState().coinsMinor;
    const sold = useThings.getState().sell(bought.line.id, AT);
    expect(sold.ok).toBe(true);
    if (!sold.ok) return;
    expect(sold.paidMinor).toBeGreaterThan(0);
    expect(useProfile.getState().coinsMinor).toBe(after + sold.paidMinor);
    expect(useThings.getState().items).toEqual([]);
  });

  it('takes it out of the flat as well, so nothing stands there unowned', () => {
    const bought = useThings.getState().buy(LAMP, AT);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    useThings.getState().putDown(bought.line.id, OPEN.x, OPEN.z);
    useThings.getState().sell(bought.line.id, AT);
    expect(useThings.getState().placements).toEqual([]);
    expect(placedInFlat(useThings.getState())).toEqual([]);
  });

  it('refuses to sell a line that is not there, and pays nothing', () => {
    const before = useProfile.getState().coinsMinor;
    expect(useThings.getState().sell(99, AT).ok).toBe(false);
    expect(useProfile.getState().coinsMinor).toBe(before);
  });
});

describe('a till names the thing in the Trail', () => {
  it('writes the purchase and the sale by name, and keeps the purse and the Jar in step', () => {
    useJar.getState().reset();
    const bought = useThings.getState().buy(FOOD, AT);
    expect(bought.ok).toBe(true);
    const wallet = useJar.getState().wallet;
    const last = wallet.ledger.at(-1);
    expect(last?.kind).toBe('spend');
    expect(last?.note).toBe('Instant noodles');
    expect(wallet.balanceMinor).toBe(useProfile.getState().coinsMinor);

    const line = itemsIn(useThings.getState().inventory, 'carried')[0];
    if (line === undefined) throw new Error('nothing carried');
    expect(useThings.getState().sell(line.id, AT).ok).toBe(true);
    const sold = useJar.getState().wallet.ledger.at(-1);
    expect(sold?.kind).toBe('earn');
    expect(sold?.note).toBe('Instant noodles');
    expect(useJar.getState().wallet.balanceMinor).toBe(useProfile.getState().coinsMinor);
  });
});

describe('one intent, one charge', () => {
  const intent = { id: 'intent-test-0001', itemId: CAP, count: 1 };

  it('a second send of the same intent moves nothing and returns the same receipt', () => {
    const start = useProfile.getState().coinsMinor;
    const first = useThings.getState().buyOnce(intent, AT);
    const again = useThings.getState().buyOnce(intent, AT);
    if (!first.ok || !again.ok) throw new Error('refused');
    expect(again.replayed).toBe(true);
    expect(again.receipt).toEqual(first.receipt);
    expect(useProfile.getState().coinsMinor).toBe(start - first.receipt.paidMinor);
    expect(useThings.getState().items).toHaveLength(1);
    expect(useJar.getState().ledger.filter((txn) => txn.id === first.receipt.txnId)).toHaveLength(
      1,
    );
  });

  it('refuses a second cap under a new intent, saying it is owned', () => {
    useThings.getState().buyOnce(intent, AT);
    const second = useThings.getState().buyOnce({ ...intent, id: 'intent-test-0002' }, AT);
    expect(second.ok ? '' : second.code).toBe('owned');
  });
});
