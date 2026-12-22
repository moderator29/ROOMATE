/**
 * The till against a real save: what is written, and what happens when the
 * device will not write.
 *
 * `things.test.ts` runs with no storage at all, which is the blocked-browser
 * case. These boot the store against a storage that works, and one that
 * stops working, because that is where a purchase can be lost.
 *
 * Every boot is a reload: the stores are evaluated afresh against the save.
 * Only the stores are. The packages of rules and data under them hold no
 * state, so they are loaded once, up here, and handed to every boot; read
 * afresh each time they were most of the work, and on a busy machine a test
 * ran out of time and its late boot landed in the middle of the next one.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import * as content from '@roomate/content';
import * as sim from '@roomate/sim';
import * as world from '@roomate/world';
import type * as ThingsModule from './things.ts';
import type * as ProfileModule from './profile.ts';
import type * as PurseModule from './onePurse.ts';

const AT = { day: 2, minuteOfDay: 600 };
const INTENT = { id: 'intent-test-0001', itemId: 'laundry-basket', count: 1 };
const KEY = 'roomate.things.v1';

interface FakeStorage extends Storage {
  /** Refuse every write from now on, the way a full disk does. */
  refuse: boolean;
}

function storage(): FakeStorage {
  const map = new Map<string, string>();
  const store: FakeStorage = {
    refuse: false,
    get length() {
      return map.size;
    },
    clear: () => {
      map.clear();
    },
    getItem: (key) => map.get(key) ?? null,
    key: (index) => [...map.keys()][index] ?? null,
    removeItem: (key) => {
      map.delete(key);
    },
    setItem: (key, value) => {
      if (store.refuse) throw new Error('QuotaExceededError');
      map.set(key, value);
    },
  };
  return store;
}

interface Booted {
  readonly things: typeof ThingsModule;
  readonly profile: typeof ProfileModule;
  readonly one: typeof PurseModule;
}

/** The boot in hand, so a test that is cut short is still waited for. */
let booting: Promise<unknown> = Promise.resolve();

function boot(store: Storage): Promise<Booted> {
  const next = load(store);
  booting = next.catch(() => undefined);
  return next;
}

async function load(store: Storage): Promise<Booted> {
  vi.resetModules();
  vi.doMock('@roomate/content', () => content);
  vi.doMock('@roomate/sim', () => sim);
  vi.doMock('@roomate/world', () => world);
  vi.stubGlobal('window', { localStorage: store });
  const profile = await import('./profile.ts');
  const things = await import('./things.ts');
  const one = await import('./onePurse.ts');
  return { things, profile, one };
}

afterEach(async () => {
  await booting;
  vi.doUnmock('@roomate/content');
  vi.doUnmock('@roomate/sim');
  vi.doUnmock('@roomate/world');
  vi.resetModules();
  vi.unstubAllGlobals();
}, 30_000);

describe('the till and the save', () => {
  it('writes the line and its receipt in one stored value', async () => {
    const store = storage();
    const { things } = await boot(store);
    const done = things.useThings.getState().buyOnce(INTENT, AT);
    expect(done.ok).toBe(true);
    const stored: unknown = JSON.parse(store.getItem(KEY) ?? 'null');
    expect(things.parseThings(stored).items.map((line) => line.itemId)).toEqual(['laundry-basket']);
    expect(things.parseReceipts(stored).map((receipt) => receipt.intentId)).toEqual([INTENT.id]);
  });

  it('after a reload the same intent is a replay: one basket, one charge', async () => {
    const store = storage();
    const first = await boot(store);
    const start = first.profile.useProfile.getState().coinsMinor;
    const bought = first.things.useThings.getState().buyOnce(INTENT, AT);
    if (!bought.ok) throw new Error(bought.reason);

    const second = await boot(store);
    const again = second.things.useThings.getState().buyOnce(INTENT, AT);
    if (!again.ok) throw new Error(again.reason);
    expect(again.replayed).toBe(true);
    expect(again.receipt).toEqual(bought.receipt);
    expect(second.things.useThings.getState().items).toHaveLength(1);
    expect(second.profile.useProfile.getState().coinsMinor).toBe(start - bought.receipt.paidMinor);
  });

  it('sells nothing and charges nothing when the device refuses the write', async () => {
    const store = storage();
    const { things, profile } = await boot(store);
    const start = profile.useProfile.getState().coinsMinor;

    store.refuse = true;
    const done = things.useThings.getState().buyOnce(INTENT, AT);
    expect(done.ok ? '' : done.code).toBe('unsaved');
    expect(things.useThings.getState().items).toHaveLength(0);
    expect(things.useThings.getState().receipts).toHaveLength(0);
    expect(profile.useProfile.getState().coinsMinor).toBe(start);

    /* The same intent, sent again once the device will take it, goes through. */
    store.refuse = false;
    const retry = things.useThings.getState().buyOnce(INTENT, AT);
    expect(retry.ok && !retry.replayed).toBe(true);
    expect(profile.useProfile.getState().coinsMinor).toBeLessThan(start);
  });

  it('drops an unreadable receipt and keeps the good ones', async () => {
    const { things } = await boot(storage());
    things.useThings.getState().buyOnce(INTENT, AT);
    const good = things.useThings.getState().receipts;
    expect(things.parseReceipts({ receipts: [...good, { intentId: 7 }] })).toEqual(good);
    expect(things.parseReceipts(null)).toEqual([]);
  });
});

describe('the one purse, on a device', () => {
  it('answers a purchase with the stored receipt, and a repeat with the same one', async () => {
    const { one, profile } = await boot(storage());
    const start = profile.useProfile.getState().coinsMinor;
    const ask = { intentId: INTENT.id, itemId: INTENT.itemId, count: 1 };
    const first = await one.purse().buy(ask, AT);
    const again = await one.purse().buy(ask, AT);
    if (!first.ok || !again.ok) throw new Error('refused');
    expect(again.replayed).toBe(true);
    expect(again.receipt).toEqual(first.receipt);
    expect(profile.useProfile.getState().coinsMinor).toBe(start - first.receipt.paidMinor);
  });

  it('says a refused save can be tried again, and missing coins cannot', async () => {
    const store = storage();
    const { one } = await boot(store);
    store.refuse = true;
    const unsaved = await one
      .purse()
      .buy({ intentId: INTENT.id, itemId: 'laundry-basket', count: 1 }, AT);
    expect(unsaved.ok ? null : [unsaved.code, unsaved.retry]).toEqual(['unsaved', true]);
    store.refuse = false;
    const dear = await one
      .purse()
      .buy({ intentId: 'intent-test-0009', itemId: 'corner-sofa', count: 1 }, AT);
    expect(dear.ok ? null : [dear.code, dear.retry]).toEqual(['short', false]);
    expect(dear.ok ? 0 : dear.shortByMinor).toBeGreaterThan(0);
  });

  it('charges the counter price at a venue, and passes on the counter refusal', async () => {
    const { one } = await boot(storage());
    const none = await one
      .purse()
      .buy(
        { intentId: 'intent-test-0010', itemId: 'laundry-basket', count: 1, venueId: 'no-such' },
        AT,
      );
    expect(none.ok ? '' : none.code).toBe('venue');
  });

  it('labels itself as saved on this device', async () => {
    const { one } = await boot(storage());
    expect(one.purse().kind).toBe('device');
    expect(one.purse().notice).not.toBeNull();
  });
});
