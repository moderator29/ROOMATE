import { describe, expect, it } from 'vitest';
import {
  RESALE_SHARE,
  acquire,
  countOf,
  emptyInventory,
  itemsIn,
  moveItem,
  newestFirst,
  owns,
  release,
  resaleMinor,
  spentOnOwned,
  totalThings,
  type Inventory,
} from './owned.js';

function withOne(itemId = 'house-slippers'): Inventory {
  const got = acquire(emptyInventory(), itemId, 3, { paidMinor: 2_400 });
  if (!got.ok) throw new Error(got.reason);
  return got.inventory;
}

describe('taking ownership', () => {
  it('writes one line, numbered from one', () => {
    const inv = withOne();
    expect(inv.items).toHaveLength(1);
    expect(inv.items[0]?.id).toBe(1);
    expect(inv.nextId).toBe(2);
  });

  it('puts a new thing in the bag unless told otherwise', () => {
    expect(withOne().items[0]?.place).toBe('carried');
  });

  it('remembers the day and what was paid, so the profile can say so', () => {
    expect(withOne().items[0]?.acquiredDay).toBe(3);
    expect(withOne().items[0]?.paidMinor).toBe(2_400);
  });

  it('refuses nonsense counts', () => {
    expect(acquire(emptyInventory(), 'apple', 1, { count: 0 }).ok).toBe(false);
    expect(acquire(emptyInventory(), 'apple', 1, { count: 2.5 }).ok).toBe(false);
  });

  it('NEVER REUSES AN ID', () => {
    // Ids address a thing from a screen. If one is reused after a sale, a tap
    // on the wrong row sells the wrong lamp.
    const inv = emptyInventory();
    const first = acquire(inv, 'lamp', 1);
    if (!first.ok) throw new Error(first.reason);
    const gone = release(first.inventory, 1, 1);
    if (!gone.ok) throw new Error(gone.reason);
    const second = acquire(gone.inventory, 'lamp', 2);
    if (!second.ok) throw new Error(second.reason);
    expect(second.item.id).toBe(2);
  });
});

describe('stacks', () => {
  it('merges identical stackable things in the same place', () => {
    const first = acquire(emptyInventory(), 'apple', 1, { stack: true, paidMinor: 800 });
    if (!first.ok) throw new Error(first.reason);
    const second = acquire(first.inventory, 'apple', 2, { stack: true, paidMinor: 800 });
    if (!second.ok) throw new Error(second.reason);

    expect(second.inventory.items).toHaveLength(1);
    expect(second.item.count).toBe(2);
    expect(second.item.paidMinor).toBe(1_600);
  });

  it('keeps two of an unstackable thing as two things', () => {
    const first = acquire(emptyInventory(), 'floor-lamp', 1);
    if (!first.ok) throw new Error(first.reason);
    const second = acquire(first.inventory, 'floor-lamp', 1);
    if (!second.ok) throw new Error(second.reason);
    expect(second.inventory.items).toHaveLength(2);
  });

  it('does not merge across places: one worn, one spare', () => {
    const worn = acquire(emptyInventory(), 'cap', 1, { stack: true, place: 'worn' });
    if (!worn.ok) throw new Error(worn.reason);
    const spare = acquire(worn.inventory, 'cap', 1, { stack: true, place: 'stored' });
    if (!spare.ok) throw new Error(spare.reason);
    expect(spare.inventory.items).toHaveLength(2);
  });
});

describe('giving something up', () => {
  it('takes the whole line away when the last one goes', () => {
    const gone = release(withOne(), 1, 1);
    if (!gone.ok) throw new Error(gone.reason);
    expect(gone.inventory.items).toEqual([]);
  });

  it('leaves the rest of a stack behind', () => {
    const got = acquire(emptyInventory(), 'apple', 1, { stack: true, count: 3 });
    if (!got.ok) throw new Error(got.reason);
    const eaten = release(got.inventory, 1, 1);
    if (!eaten.ok) throw new Error(eaten.reason);
    expect(eaten.item.count).toBe(2);
  });

  it('refuses to give up more than is owned', () => {
    expect(release(withOne(), 1, 2).ok).toBe(false);
  });

  it('refuses to give up something nobody owns', () => {
    expect(release(withOne(), 99, 1).ok).toBe(false);
  });
});

describe('where things are', () => {
  it('moves a thing, and only its place changes', () => {
    const worn = moveItem(withOne(), 1, 'worn');
    if (!worn.ok) throw new Error(worn.reason);
    expect(worn.item.place).toBe('worn');
    expect(worn.item.itemId).toBe('house-slippers');
    expect(itemsIn(worn.inventory, 'worn')).toHaveLength(1);
    expect(itemsIn(worn.inventory, 'carried')).toHaveLength(0);
  });

  it('refuses a move to where it already is', () => {
    expect(moveItem(withOne(), 1, 'carried').ok).toBe(false);
  });
});

describe('what the screens ask', () => {
  it('counts a thing wherever it is', () => {
    const got = acquire(withOne(), 'house-slippers', 4, { place: 'stored' });
    if (!got.ok) throw new Error(got.reason);
    expect(countOf(got.inventory, 'house-slippers')).toBe(2);
    expect(owns(got.inventory, 'house-slippers')).toBe(true);
    expect(owns(got.inventory, 'yacht')).toBe(false);
  });

  it('counts stacks properly for the badge on the bag', () => {
    const got = acquire(emptyInventory(), 'apple', 1, { stack: true, count: 5 });
    if (!got.ok) throw new Error(got.reason);
    expect(totalThings(got.inventory)).toBe(5);
  });

  it('adds up what was spent on what is still owned', () => {
    expect(spentOnOwned(withOne())).toBe(2_400);
  });

  it('shows the newest thing first', () => {
    const later = acquire(withOne(), 'floor-lamp', 9);
    if (!later.ok) throw new Error(later.reason);
    expect(newestFirst(later.inventory)[0]?.itemId).toBe('floor-lamp');
  });
});

describe('selling something on', () => {
  it('pays a share of the price, rounded down', () => {
    expect(resaleMinor(1_000)).toBe(Math.floor(1_000 * RESALE_SHARE));
  });

  it('never pays nothing at all', () => {
    expect(resaleMinor(1)).toBe(1);
  });
});
