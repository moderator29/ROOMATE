/**
 * Your things: what you own, where each one is, and what is standing in the flat.
 *
 * The founder asked whether anything bought can be shown in the world. Until
 * now a purchase added a row to a list and the world never heard about it, for
 * one reason: owning a thing was a number in a record — `noodles: 3` — and a
 * number cannot stand in a corner. This store holds the line-based model from
 * `packages/sim/src/items/owned.ts` instead, where every thing is its own line
 * with its own place, and from a line the flat knows there is a lamp to put
 * down and the wardrobe knows there are slippers to wear.
 *
 * It owns no rules. Every movement is a call into `packages/sim`:
 *
 * - `buyItem` takes the coins and writes the line, together or not at all.
 * - `useItem` decides whether eating one would do anything.
 * - `canPlace` decides whether a spot in the flat will do.
 * - `sellItem` pays `resaleMinor` back through the wallet.
 *
 * **One balance, not two.** `profile.coinsMinor` stays the purse the whole app
 * reads, and the Jar's ledger stays the account of it. A purchase here never
 * computes a balance: it hands the wallet to `buyItem`, which debits or
 * refuses, and the amount that moved comes back from that call. The Jar's own
 * `sync` then writes the movement into the Trail.
 *
 * Nothing here sells coins for real money, and nothing ever will.
 */

import { create } from 'zustand';
import { z } from 'zod';
import {
  BARE,
  FLAT_3B,
  PLACEMENT,
  SLOT_SOCKET,
  TILL,
  WEAR_SLOTS,
  buyable,
  fitsWearer,
  slotFor,
  takenOffBy,
  type ObjectDef,
  VENUE_REFUSAL,
  venueById,
  venueStockLines,
  type Outfit,
  type WearSlot,
  t,
} from '@roomate/content';
import { quoteAtVenue } from '@roomate/world';
import {
  buildObstacles,
  buyItem,
  buyOnce,
  canPlace,
  emptyInventory,
  itemsIn,
  liftPlacement,
  moveItem,
  openWallet,
  place,
  placedObjects,
  release,
  sellItem,
  sellPriceMinor,
  snapPlacement,
  type Inventory,
  type ItemPlace,
  type OwnedItem,
  type Placement,
  type PurchaseIntent,
  type PurchaseReceipt,
  type TillRefusalCode,
  type WalletClock,
} from '@roomate/sim';
import { newIntentId } from './intent.ts';
import { useProfile } from './profile.ts';
import { settleTill, tillWallet } from './jar.ts';
import { reportSaveIssue } from './saveHealth.ts';

const STORAGE_KEY = 'roomate.things.v1';

/**
 * The flat's walls and furniture, as boxes, worked out once.
 *
 * The flat is data and never changes while the game is running, so this is
 * the same set the walking code builds. A placement is checked against the
 * flat the player actually walks around, not a copy of it.
 */
const FLAT_OBSTACLES = buildObstacles(FLAT_3B);

/*
 * Every field carries its own fallback, the same rule the profile and the Jar
 * keep: one unreadable line must cost the player that line and not their
 * whole collection.
 */
const PLACES = ['carried', 'worn', 'flat', 'stored'] as const satisfies readonly ItemPlace[];

const lineSchema: z.ZodType<OwnedItem> = z.object({
  id: z.number().int().positive(),
  itemId: z.string().min(1),
  count: z.number().int().positive(),
  place: z.enum(PLACES),
  acquiredDay: z.number().int().nonnegative(),
  paidMinor: z.number().int().nonnegative(),
  stacks: z.boolean(),
});

const placementSchema: z.ZodType<Placement> = z.object({
  lineId: z.number().int().positive(),
  itemId: z.string().min(1),
  x: z.number(),
  z: z.number(),
  rotation: z.number(),
});

const receiptSchema: z.ZodType<PurchaseReceipt> = z.object({
  intentId: z.string().min(TILL.intentIdMin).max(TILL.intentIdMax),
  itemId: z.string().min(1),
  count: z.number().int().positive(),
  paidMinor: z.number().int().nonnegative(),
  unitPriceMinor: z.number().int().nonnegative(),
  leftMinor: z.number().int().nonnegative(),
  place: z.enum(PLACES),
  lineId: z.number().int().positive(),
  txnId: z.number().int().positive(),
  day: z.number().int().nonnegative(),
  minuteOfDay: z.number().int().nonnegative(),
});

const persistedSchema = z.object({
  items: z.array(lineSchema).catch([]),
  nextId: z.number().int().positive().catch(1),
  placements: z.array(placementSchema).catch([]),
});
export type PersistedThings = z.infer<typeof persistedSchema>;

/**
 * The receipt book, kept in the same stored value as the lines it paid for:
 * one write holds the thing and the proof it was paid for, so a reload can
 * never find one without the other. Read apart from the lines so one
 * unreadable receipt costs that receipt and nothing else.
 */
const receiptsSchema = z.object({
  receipts: z
    .array(z.unknown())
    .catch([])
    .transform((rows) =>
      rows.flatMap((row) => {
        const one = receiptSchema.safeParse(row);
        return one.success ? [one.data] : [];
      }),
    ),
});

/** Read the receipt book out of one stored collection. */
export function parseReceipts(stored: unknown): readonly PurchaseReceipt[] {
  const result = receiptsSchema.safeParse(stored);
  return result.success ? result.data.receipts.slice(-TILL.receiptsKept) : [];
}

const DEFAULTS: PersistedThings = { items: [], nextId: 1, placements: [] };

/** Read one stored collection. Exported so the save rules are testable. */
export function parseThings(stored: unknown): PersistedThings {
  const result = persistedSchema.safeParse(stored);
  if (!result.success) return DEFAULTS;
  // A line id that two lines share, or a next id below the highest line, is a
  // save that would write over itself on the very next purchase.
  const highest = result.data.items.reduce((top, line) => Math.max(top, line.id), 0);
  const ids = new Set(result.data.items.map((line) => line.id));
  const items = ids.size === result.data.items.length ? result.data.items : [];
  return {
    items,
    nextId: Math.max(result.data.nextId, highest + 1),
    // A spot belonging to a line that is gone is a prop with no owner.
    placements: result.data.placements.filter((spot) => ids.has(spot.lineId)),
  };
}

/**
 * The record the old save kept, turned into lines.
 *
 * A player who has already bought three tins and a cap keeps them. The place
 * each one lands is the same decision a purchase makes, so a migrated cap is
 * in the bag and a migrated lamp is owned by the flat, waiting to be put
 * down. What they paid is the catalogue price, which is the best the old
 * shape can tell us and is honest about resale.
 */
export function linesFromCounts(counts: Readonly<Record<string, number>>): PersistedThings {
  let inventory: Inventory = emptyInventory();
  let held: Holdings = { wallet: openWallet('migration', 0), inventory };
  for (const [itemId, count] of Object.entries(counts)) {
    if (!Number.isInteger(count) || count <= 0) continue;
    const item = buyable(itemId);
    if (item === undefined) continue;
    // Bought with a wallet that can afford it, so the one purchase path is
    // the only thing that ever writes a line. The wallet is thrown away:
    // the coins were spent in the save we are reading.
    held = { wallet: openWallet('migration', item.priceMinor * count), inventory: held.inventory };
    const done = buyItem(held, itemId, { day: 0, minuteOfDay: 0 }, count);
    if (done.ok) held = done.holdings;
  }
  inventory = held.inventory;
  return { items: [...inventory.items], nextId: inventory.nextId, placements: [] };
}

interface Holdings {
  readonly wallet: ReturnType<typeof openWallet>;
  readonly inventory: Inventory;
}

interface Stored extends PersistedThings {
  readonly receipts: readonly PurchaseReceipt[];
}

/**
 * Whether this device has a save at all.
 *
 * A browser that blocks storage outright plays the whole session in memory,
 * and the save notice says so; refusing every purchase there would only add
 * a shop that never opens. A device whose save was readable and then refuses
 * one write is different: that purchase would vanish on reload, so it is
 * refused (`buyOnce` below).
 */
let deviceSaves = true;

function read(): Stored {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    deviceSaves = false;
    reportSaveIssue('blocked');
    return { ...DEFAULTS, receipts: [] };
  }
  if (raw !== null) {
    try {
      const parsed: unknown = JSON.parse(raw);
      return { ...parseThings(parsed), receipts: parseReceipts(parsed) };
    } catch {
      reportSaveIssue('unreadable');
      return { ...DEFAULTS, receipts: [] };
    }
  }
  // Nothing here yet. An older save kept what was bought as a record of
  // counts on the profile; bring it across rather than taking it away.
  try {
    const old: unknown = JSON.parse(window.localStorage.getItem('roomate.profile.v2') ?? 'null');
    const counts = z
      .object({ owned: z.record(z.string(), z.number().int().positive()) })
      .safeParse(old);
    if (counts.success) return { ...linesFromCounts(counts.data.owned), receipts: [] };
  } catch {
    // An unreadable profile is the profile store's problem to report, and it
    // does. There is simply nothing to bring across.
  }
  return { ...DEFAULTS, receipts: [] };
}

/** Store the collection. False when the device would not take it. */
function write(things: PersistedThings, receipts: readonly PurchaseReceipt[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...things, receipts }));
    return true;
  } catch {
    reportSaveIssue('blocked');
    return false;
  }
}

/** What a movement gave back: nothing more than it went, or why it did not. */
export type Moved = { readonly ok: true } | { readonly ok: false; readonly reason: string };

/** A purchase, with the receipt the till prints. */
export type Bought =
  | {
      readonly ok: true;
      readonly line: OwnedItem;
      readonly paidMinor: number;
      readonly leftMinor: number;
      readonly place: ItemPlace;
    }
  | { readonly ok: false; readonly reason: string };

/**
 * A purchase made under an intent id: the stored receipt, or a refusal the
 * screen can act on. `unsaved` is this device refusing the write, in which
 * case nothing was charged and the same intent can be sent again.
 */
export type BoughtOnce =
  | { readonly ok: true; readonly receipt: PurchaseReceipt; readonly replayed: boolean }
  | {
      readonly ok: false;
      /** `venue` is the counter's own refusal: shut, not stocked, arms full. */
      readonly code: TillRefusalCode | 'unsaved' | 'venue';
      readonly reason: string;
      readonly shortByMinor: number;
    };

/** A purchase at a counter: the till's receipt, plus what one actually cost. */
export type BoughtAtVenue =
  | {
      readonly ok: true;
      readonly line: OwnedItem;
      readonly paidMinor: number;
      readonly leftMinor: number;
      readonly place: ItemPlace;
      readonly unitPriceMinor: number;
    }
  | { readonly ok: false; readonly reason: string };

/** A sale, with what it fetched. */
export type Sold =
  | { readonly ok: true; readonly paidMinor: number; readonly leftMinor: number }
  | { readonly ok: false; readonly reason: string };

export interface ThingsStore extends PersistedThings {
  /** The model every rule in `packages/sim` takes. */
  readonly inventory: Inventory;
  /** Settled purchases, oldest first: what makes a repeat tap charge nothing. */
  readonly receipts: readonly PurchaseReceipt[];
  /**
   * Buy under an intent id. Sent twice, it charges once and answers with the
   * same receipt; it is refused, with nothing charged, if the save is refused.
   */
  readonly buyOnce: (intent: PurchaseIntent, at: WalletClock, venueId?: string) => BoughtOnce;
  /** Buy one, or several. The coins and the line move together or not at all. */
  readonly buy: (itemId: string, at: WalletClock, count?: number, intentId?: string) => Bought;
  /**
   * Buy at a named venue, at that venue's own price.
   *
   * The same purchase, with the counter's gates in front of it: the door's
   * hours, the shelf, and what a raccoon can carry out. The price is looked
   * up from the venue's data on this side and never passed in, so nothing a
   * screen holds can name what a thing costs.
   */
  readonly buyAt: (
    venueId: string,
    itemId: string,
    at: WalletClock,
    count?: number,
    intentId?: string,
  ) => BoughtAtVenue;
  /** Sell one back at the resale price, through the wallet. */
  readonly sell: (lineId: number, at: WalletClock, count?: number) => Sold;
  /** Eat or drink one off a stack. The last one leaves no empty row behind. */
  readonly useUp: (itemId: string) => Moved;
  /**
   * Spend some of one line, wherever it is kept.
   *
   * `useUp` finds a line by what it is and takes one from the bag, which
   * is what eating a snack in the flat does. A kitchen spends out of the
   * cupboard instead, by the line it already has in its hand, and often
   * several at once. Both end in the same `release`, so what was paid is
   * pro-rated the one way and the last one leaves no empty row behind.
   */
  readonly consume: (lineId: number, count?: number) => Moved;
  /** Put a line on the raccoon. One thing per slot. */
  readonly putOn: (lineId: number) => Moved;
  /** Take whatever is in a slot off, back into the bag. */
  readonly takeOff: (slot: WearSlot) => Moved;
  /** Move a line to the cupboard, out of the bag. */
  readonly putAway: (lineId: number) => Moved;
  /** Stand a line somewhere in the flat, or say why that spot will not do. */
  readonly putDown: (lineId: number, x: number, z: number, rotation?: number) => Moved;
  /** Pick one back up: still owned, no longer standing anywhere. */
  readonly pickUp: (lineId: number) => void;
  /** What the server's purse holds, for a new raccoon who starts with it (`startOver`). */
  readonly takeOver: (items: readonly OwnedItem[]) => void;
  readonly reset: () => void;
}

/** The inventory value the sim takes, from what is stored. */
function inventoryFrom(things: PersistedThings): Inventory {
  return { items: things.items, nextId: things.nextId };
}

export const useThings = create<ThingsStore>((set, get) => {
  const stored = read();

  /** Store what a sim call handed back, and keep the save in step. */
  const land = (inventory: Inventory, placements: readonly Placement[]): void => {
    const next: PersistedThings = {
      items: [...inventory.items],
      nextId: inventory.nextId,
      placements: [...placements],
    };
    set({ ...next, inventory });
    write(next, get().receipts);
    // The profile keeps a count-per-item mirror of this, because that is the
    // shape the shop badge, the wardrobe, the Den's counters and the
    // achievements already read. It is written here and nowhere else.
    useProfile.getState().setOwned(countsOf(next));
  };

  /**
   * The one way a thing is bought on this device: one intent, settled once.
   *
   * Every shelf, counter and list comes through here. The thing and its
   * receipt are written before anything on screen changes; a device that
   * will not take the write has sold nothing, the purse is untouched and
   * the same intent can be sent again.
   */
  const settle = (intent: PurchaseIntent, at: WalletClock, unitPriceMinor?: number): BoughtOnce => {
    const { inventory, placements, receipts } = get();
    const wallet = tillWallet(at);
    const done = buyOnce({ holdings: { wallet, inventory }, receipts }, intent, at, unitPriceMinor);
    if (!done.ok) return done;
    if (done.replayed) return { ok: true, receipt: done.receipt, replayed: true };
    const held = done.till.holdings;
    const next: PersistedThings = {
      items: [...held.inventory.items],
      nextId: held.inventory.nextId,
      placements: [...placements],
    };
    if (!write(next, done.till.receipts) && deviceSaves) {
      return { ok: false, code: 'unsaved', reason: t('shop.fail.unsaved'), shortByMinor: 0 };
    }
    set({ ...next, inventory: held.inventory, receipts: done.till.receipts });
    useProfile.getState().setOwned(countsOf(next));
    settleTill(held.wallet, -done.receipt.paidMinor, t('jar.note.bought'), true);
    return { ok: true, receipt: done.receipt, replayed: false };
  };

  /**
   * The venue's gates and its price, before the one till. Nothing here works
   * out a price: the multiplier is applied inside the rules and handed to
   * `buyOnce`, which is the only thing that moves a coin.
   */
  const quoteHere = (
    venueId: string,
    itemId: string,
    count: number,
    at: WalletClock,
  ):
    | { readonly ok: true; readonly unitPriceMinor: number }
    | { readonly ok: false; readonly reason: string } => {
    const venue = venueById(venueId);
    if (venue === undefined) return { ok: false, reason: VENUE_REFUSAL['not-stocked'] };
    const quote = quoteAtVenue({
      venue,
      stock: venueStockLines(venue),
      itemId,
      count,
      at,
      carrying: itemsIn(get().inventory, 'carried').length,
    });
    if (!quote.ok) return { ok: false, reason: quote.line ?? VENUE_REFUSAL[quote.code] };
    return quote;
  };

  /** The older receipt shape, with the line the purchase wrote. */
  const receiptWithLine = (receipt: PurchaseReceipt): Bought => {
    const line = get().items.find((entry) => entry.id === receipt.lineId);
    if (line === undefined) return { ok: false, reason: NOT_HELD };
    return {
      ok: true,
      line,
      paidMinor: receipt.paidMinor,
      leftMinor: receipt.leftMinor,
      place: receipt.place,
    };
  };

  return {
    ...stored,
    inventory: inventoryFrom(stored),

    buyOnce: (intent, at, venueId) => {
      if (venueId === undefined) return settle(intent, at);
      const quote = quoteHere(venueId, intent.itemId, intent.count, at);
      if (!quote.ok) return { ok: false, code: 'venue', reason: quote.reason, shortByMinor: 0 };
      return settle(intent, at, quote.unitPriceMinor);
    },

    buy: (itemId, at, count = 1, intentId = newIntentId()) => {
      const done = settle({ id: intentId, itemId, count }, at);
      if (!done.ok) return { ok: false, reason: done.reason };
      return receiptWithLine(done.receipt);
    },

    buyAt: (venueId, itemId, at, count = 1, intentId = newIntentId()) => {
      const quote = quoteHere(venueId, itemId, count, at);
      if (!quote.ok) return quote;
      const done = settle({ id: intentId, itemId, count }, at, quote.unitPriceMinor);
      if (!done.ok) return { ok: false, reason: done.reason };
      const bought = receiptWithLine(done.receipt);
      return bought.ok ? { ...bought, unitPriceMinor: done.receipt.unitPriceMinor } : bought;
    },

    sell: (lineId, at, count = 1) => {
      const { inventory, placements } = get();
      const wallet = tillWallet(at);
      const done = sellItem({ wallet, inventory }, lineId, at, count);
      if (!done.ok) return { ok: false, reason: done.reason };
      // Sold, so it is not standing in the flat any more either.
      land(done.holdings.inventory, liftPlacement(placements, lineId));
      settleTill(done.holdings.wallet, done.paidMinor, t('jar.note.sold'), true);
      return { ok: true, paidMinor: done.paidMinor, leftMinor: done.leftMinor };
    },

    useUp: (itemId) => {
      const { inventory, placements } = get();
      const line = itemsIn(inventory, 'carried').find((entry) => entry.itemId === itemId);
      if (line === undefined) return { ok: false, reason: NOT_HELD };
      const gone = release(inventory, line.id, 1);
      if (!gone.ok) return { ok: false, reason: gone.reason };
      land(gone.inventory, placements);
      return { ok: true };
    },

    consume: (lineId, count = 1) => {
      const { inventory, placements } = get();
      if (inventory.items.find((entry) => entry.id === lineId) === undefined) {
        return { ok: false, reason: NOT_HELD };
      }
      // `release` is the one place a count comes off a line: it refuses a
      // count the line cannot cover, splits the price with the things, and
      // drops the line altogether when nothing is left.
      const gone = release(inventory, lineId, count);
      if (!gone.ok) return { ok: false, reason: gone.reason };
      land(gone.inventory, placements);
      return { ok: true };
    },

    putOn: (lineId) => {
      const { inventory, placements } = get();
      const line = inventory.items.find((entry) => entry.id === lineId);
      if (line === undefined) return { ok: false, reason: NOT_HELD };
      const slot = slotFor(line.itemId);
      if (slot === undefined) return { ok: false, reason: NOT_WORN };

      /*
       * A garment is never put on a character it breaks on, and whatever it
       * shares a slot with comes off first and goes back in the bag: a
       * second cap leaves you holding the first, and a suit takes off the
       * top and the trousers it replaces (`takenOffBy` in `packages/content`).
       */
      if (!fitsWearer(line.itemId, useProfile.getState().characterId)) {
        return { ok: false, reason: NOT_YOUR_SIZE };
      }
      let next = inventory;
      const coming = new Set(
        takenOffBy(
          outfitFrom({ items: [...inventory.items], nextId: 1, placements: [] }),
          line.itemId,
        ),
      );
      for (const wearing of inventory.items) {
        if (wearing.place !== 'worn' || wearing.id === lineId || !coming.has(wearing.itemId)) {
          continue;
        }
        const off = moveItem(next, wearing.id, 'carried');
        if (off.ok) next = off.inventory;
        const slotOff = slotFor(wearing.itemId);
        if (slotOff !== undefined) useProfile.getState().takeOff(slotOff);
      }
      const on = moveItem(next, lineId, 'worn');
      if (on.ok) next = on.inventory;
      land(next, liftPlacement(placements, lineId));
      useProfile.getState().wear(line.itemId);
      return { ok: true };
    },

    takeOff: (slot) => {
      const { inventory, placements } = get();
      const wearing = inventory.items.find(
        (entry) => entry.place === 'worn' && slotFor(entry.itemId) === slot,
      );
      useProfile.getState().takeOff(slot);
      if (wearing === undefined) return { ok: true };
      const off = moveItem(inventory, wearing.id, 'carried');
      if (!off.ok) return { ok: false, reason: off.reason };
      land(off.inventory, placements);
      return { ok: true };
    },

    putAway: (lineId) => {
      const { inventory, placements } = get();
      const away = moveItem(inventory, lineId, 'stored');
      if (!away.ok) return { ok: false, reason: away.reason };
      land(away.inventory, liftPlacement(placements, lineId));
      return { ok: true };
    },

    putDown: (lineId, x, z, rotation = 0) => {
      const { inventory, placements } = get();
      const line = inventory.items.find((entry) => entry.id === lineId);
      if (line === undefined) return { ok: false, reason: NOT_HELD };
      const spot = snapPlacement(lineId, line.itemId, x, z, rotation);
      const down = place(
        { apartment: FLAT_3B, obstacles: FLAT_OBSTACLES, placed: placements },
        spot,
      );
      if (!down.ok) return { ok: false, reason: down.reason };
      // Standing in the flat, so it belongs to the flat and not to the bag.
      const moved =
        line.place === 'flat'
          ? { ok: true as const, inventory }
          : moveItem(inventory, lineId, 'flat');
      land(moved.ok ? moved.inventory : inventory, down.placed);
      return { ok: true };
    },

    pickUp: (lineId) => {
      const { inventory, placements } = get();
      land(inventory, liftPlacement(placements, lineId));
    },

    takeOver: (items) => {
      const nextId = items.reduce((top, line) => Math.max(top, line.id), 0) + 1;
      land({ items, nextId }, []);
    },

    reset: () => {
      set({ ...DEFAULTS, inventory: inventoryFrom(DEFAULTS), receipts: [] });
      write(DEFAULTS, []);
    },
  };
});

/*
 * Two refusals this store answers on its own, because they are about a line
 * that is not there rather than about a rule. Every other sentence a player
 * reads here comes back from `packages/sim`.
 */
const NOT_HELD = 'You do not own that.';
const NOT_WORN = 'That is not something you put on.';
const NOT_YOUR_SIZE = 'That does not fit you.';

/**
 * How many of each thing the player is carrying, by item id.
 *
 * The shape the shop's "owned" badge, the wardrobe and the pocket sheet have
 * always read. It is derived from the lines now rather than stored, so there
 * is one answer to what is owned and it cannot drift from the lines it
 * counts. Things standing in the flat and things worn count too: the shop
 * should not offer you a second cap as though you had none.
 */
export function countsOf(things: PersistedThings): Readonly<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const line of things.items) {
    counts[line.itemId] = (counts[line.itemId] ?? 0) + line.count;
  }
  return counts;
}

/** What is standing in the flat, as objects the scene can build. */
export function placedInFlat(things: PersistedThings): readonly ObjectDef[] {
  return placedObjects(FLAT_3B, things.placements);
}

/** Whether this exact spot would take this line, for a plan that shades it. */
export function spotTakes(
  things: PersistedThings,
  lineId: number,
  itemId: string,
  x: number,
  z: number,
  rotation = 0,
): boolean {
  return canPlace(
    { apartment: FLAT_3B, obstacles: FLAT_OBSTACLES, placed: things.placements },
    snapPlacement(lineId, itemId, x, z, rotation),
  ).ok;
}

/** The outfit the scene hangs models from, built from the lines marked worn. */
export function outfitFrom(things: PersistedThings): Outfit {
  const outfit: Partial<Record<WearSlot, string>> = {};
  for (const line of things.items) {
    if (line.place !== 'worn') continue;
    const slot = slotFor(line.itemId);
    if (slot !== undefined) outfit[slot] = line.itemId;
  }
  return Object.keys(outfit).length === 0 ? BARE : outfit;
}

/**
 * What is in the raccoon's paws, newest line first.
 *
 * `FEEL.md` §3, in the founder's words: *"taking things should show thing in
 * it hand"*. A line marked `carried` is one he has picked up and not yet
 * eaten, put down or stowed, so it is a thing the rig should be holding.
 *
 * Newest first because the thing you just took off a shelf is the thing in
 * your hand; the rig draws the front of this list and the Pockets screen
 * counts the rest. A line of three tins is one tin held, not three.
 */
export function carriedFrom(things: PersistedThings): readonly string[] {
  return things.items
    .filter((line) => line.place === 'carried')
    .sort((a, b) => b.id - a.id)
    .map((line) => line.itemId);
}

export { PLACEMENT, SLOT_SOCKET, WEAR_SLOTS, sellPriceMinor };

/*
 * Seed the profile's mirror from whatever was loaded, once, as this module is
 * evaluated. Without it a screen that reads `profile.owned` before anything
 * has been bought in this session would see an empty collection and tell the
 * player they own nothing.
 */
useProfile.getState().setOwned(countsOf(useThings.getState()));
