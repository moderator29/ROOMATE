/**
 * What the player owns, and where it is.
 *
 * The founder's question about the wallet was "can anything bought be shown
 * there". It can, and this is the model that makes it true: a purchase writes
 * one line here, and from that line the flat knows there is a lamp to place,
 * the wardrobe knows there are slippers to wear, and the profile knows what
 * the collection is worth.
 *
 * Four places a thing can be, and they are all one field:
 *
 * - **carried** — in the bag, usable anywhere. Food lives here.
 * - **worn** — on the raccoon. The wardrobe moves things in and out.
 * - **flat** — placed in a room. Furniture arrives here and is put down.
 * - **stored** — owned, out of the way, not cluttering any screen.
 *
 * Stacks are only for things that are all alike, which in practice means
 * consumables: two apples are a stack of two, two lamps are two lamps,
 * because they stand in different corners. The caller says which by passing
 * `stack`, and the catalogue is the one that knows.
 *
 * Nothing here is random or clock-dependent: ids are a sequence the caller
 * owns, and `acquiredDay` comes from the sim clock.
 */

import { RESALE_SHARE } from '@roomate/content';

/** Where a thing is. */
export type ItemPlace = 'carried' | 'worn' | 'flat' | 'stored';

export const ITEM_PLACES: readonly ItemPlace[] = ['carried', 'worn', 'flat', 'stored'];

/** One owned thing, or one stack of identical things. */
export interface OwnedItem {
  /** Unique within the inventory, and ordered. Not random. */
  readonly id: number;
  /** The catalogue id. The catalogue holds the name, price and art. */
  readonly itemId: string;
  /** Always one or more. Only stackable things ever go above one. */
  readonly count: number;
  readonly place: ItemPlace;
  /** The sim day it was bought or given. Sorts the "new" shelf. */
  readonly acquiredDay: number;
  /** What was paid for the whole line, so resale is honest about a price. */
  readonly paidMinor: number;
  /** Whether identical copies join this line. Food does; lamps do not. */
  readonly stacks: boolean;
}

export interface Inventory {
  readonly items: readonly OwnedItem[];
  /** The id the next line gets. Kept here so the caller cannot skip one. */
  readonly nextId: number;
}

export function emptyInventory(): Inventory {
  return { items: [], nextId: 1 };
}

export interface InventoryRefusal {
  readonly ok: false;
  readonly reason: string;
}

export interface InventoryChange {
  readonly ok: true;
  readonly inventory: Inventory;
  /** The line that was added or touched, for a "that went in your bag" toast. */
  readonly item: OwnedItem;
}

export type InventoryResult = InventoryChange | InventoryRefusal;

export const OWNED_REFUSAL = {
  notPositive: 'That is not an amount of things.',
  notFound: 'You do not own that.',
  notEnough: 'You do not own that many.',
  samePlace: 'It is already there.',
} as const;

export interface AcquireOptions {
  readonly place?: ItemPlace;
  readonly count?: number;
  readonly paidMinor?: number;
  /** Whether identical copies merge into one line. Food does; lamps do not. */
  readonly stack?: boolean;
}

/**
 * Take ownership of something.
 *
 * A stackable thing joins the stack already in that place, if there is one,
 * so a third apple does not become a third row in the bag.
 */
export function acquire(
  inventory: Inventory,
  itemId: string,
  day: number,
  options: AcquireOptions = {},
): InventoryResult {
  const count = options.count ?? 1;
  if (!Number.isInteger(count) || count <= 0) {
    return { ok: false, reason: OWNED_REFUSAL.notPositive };
  }
  const place = options.place ?? 'carried';
  const paidMinor = options.paidMinor ?? 0;

  if (options.stack === true) {
    // Only a line that was itself opened as a stack absorbs a later buy.
    // Without `stacks`, one unstackable lamp quietly swallowed the next
    // stackable purchase of the same id.
    const existing = inventory.items.find(
      (item) => item.itemId === itemId && item.place === place && item.stacks,
    );
    if (existing !== undefined) {
      const merged: OwnedItem = {
        ...existing,
        count: existing.count + count,
        paidMinor: existing.paidMinor + paidMinor,
        // The newest buy sets the day, or the "just bought" shelf would never
        // show a stack again after its first apple.
        acquiredDay: Math.max(existing.acquiredDay, day),
      };
      return {
        ok: true,
        inventory: {
          ...inventory,
          items: inventory.items.map((item) => (item.id === existing.id ? merged : item)),
        },
        item: merged,
      };
    }
  }

  const item: OwnedItem = {
    id: inventory.nextId,
    itemId,
    count,
    place,
    acquiredDay: day,
    paidMinor,
    stacks: options.stack === true,
  };
  return {
    ok: true,
    inventory: { items: [...inventory.items, item], nextId: inventory.nextId + 1 },
    item,
  };
}

/** Give up some or all of a line: eaten, sold, given away. */
export function release(
  inventory: Inventory,
  id: number,
  count = 1,
): InventoryResult {
  if (!Number.isInteger(count) || count <= 0) {
    return { ok: false, reason: OWNED_REFUSAL.notPositive };
  }
  const found = inventory.items.find((item) => item.id === id);
  if (found === undefined) return { ok: false, reason: OWNED_REFUSAL.notFound };
  if (found.count < count) return { ok: false, reason: OWNED_REFUSAL.notEnough };

  if (found.count === count) {
    return {
      ok: true,
      inventory: { ...inventory, items: inventory.items.filter((item) => item.id !== id) },
      item: { ...found, count: 0 },
    };
  }
  // The price goes with the things. Keeping the whole stack's price on the
  // remainder made "spent on your things" climb as the player ate.
  const perThing = found.paidMinor / found.count;
  const left: OwnedItem = {
    ...found,
    count: found.count - count,
    paidMinor: Math.round(perThing * (found.count - count)),
  };
  return {
    ok: true,
    inventory: {
      ...inventory,
      items: inventory.items.map((item) => (item.id === id ? left : item)),
    },
    item: left,
  };
}

/** Move a thing: wear it, place it in the flat, put it away. */
export function moveItem(
  inventory: Inventory,
  id: number,
  place: ItemPlace,
): InventoryResult {
  const found = inventory.items.find((item) => item.id === id);
  if (found === undefined) return { ok: false, reason: OWNED_REFUSAL.notFound };
  if (found.place === place) return { ok: false, reason: OWNED_REFUSAL.samePlace };
  const moved: OwnedItem = { ...found, place };
  return {
    ok: true,
    inventory: {
      ...inventory,
      items: inventory.items.map((item) => (item.id === id ? moved : item)),
    },
    item: moved,
  };
}

/** Everything in one place: the bag, the wardrobe, the room, the cupboard. */
export function itemsIn(inventory: Inventory, place: ItemPlace): readonly OwnedItem[] {
  return inventory.items.filter((item) => item.place === place);
}

/** Every line of one catalogue item, wherever it is. */
export function linesOf(inventory: Inventory, itemId: string): readonly OwnedItem[] {
  return inventory.items.filter((item) => item.itemId === itemId);
}

/** How many of a thing the player owns in total. */
export function countOf(inventory: Inventory, itemId: string): number {
  return linesOf(inventory, itemId).reduce((sum, item) => sum + item.count, 0);
}

/** Whether the player owns one at all: the shop's "owned" badge. */
export function owns(inventory: Inventory, itemId: string): boolean {
  return countOf(inventory, itemId) > 0;
}

/** How many things, counting stacks: the number on the bag. */
export function totalThings(inventory: Inventory): number {
  return inventory.items.reduce((sum, item) => sum + item.count, 0);
}

/** What was spent on everything still owned: the line under the collection. */
export function spentOnOwned(inventory: Inventory): number {
  return inventory.items.reduce((sum, item) => sum + item.paidMinor, 0);
}

/**
 * What a shop pays for a thing, rounded down and never nothing.
 *
 * The share is tuning and lives in `packages/content` as `RESALE_SHARE`.
 */
export function resaleMinor(priceMinor: number): number {
  return Math.max(1, Math.floor(priceMinor * RESALE_SHARE));
}

/** The newest things first: the "just bought" shelf on the Den. */
export function newestOwnedFirst(inventory: Inventory): readonly OwnedItem[] {
  return [...inventory.items].sort((a, b) => b.acquiredDay - a.acquiredDay || b.id - a.id);
}
