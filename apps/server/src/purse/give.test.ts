/**
 * Coins from one purse to another, as one write.
 *
 * The giver's record takes the coins and says they are owed in the same
 * write. Everything after that can be interrupted and repeated without a
 * coin being lost or made, which is what these tests interrupt and repeat.
 */

import { describe, expect, it } from 'vitest';
import { PURSE, coins } from '@roomate/content';
import { STARTER_PURSE_RULES, debit } from '@roomate/sim';
import { adopt, balanceOf, type Decision, type PurseRecord } from './ledger.js';
import { Purse } from './service.js';
import { MemoryPurseStore, type PurseStore } from './store.js';

const AMOUNT = coins(50);

/** The giver's half, as the room writes it: debit and owe, together. */
function takeFor(to: string, transferId: string) {
  return (record: PurseRecord): Decision<boolean> => {
    const paid = debit(
      record.till.holdings.wallet,
      AMOUNT,
      'transfer-out',
      'A brew',
      undefined,
      to,
    );
    if (!paid.ok) return { answer: false };
    const owed = [
      ...record.owed,
      { transferId, to, amountMinor: AMOUNT, note: 'A brew', type: 'gift', id: 'brew' },
    ];
    return {
      answer: true,
      next: adopt(
        record,
        { wallet: paid.wallet, owed },
        { intentId: transferId, type: 'gift', id: 'brew', count: 1 },
        Date.now(),
      ),
    };
  };
}

async function total(purse: Purse, ...ids: string[]): Promise<number> {
  let sum = 0;
  for (const id of ids) sum += balanceOf(await purse.read(id));
  return sum;
}

describe('giving', () => {
  it('moves the coins, clears the debt, and conserves the total', async () => {
    const purse = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES);
    const a = await purse.openGuest();
    const b = await purse.openGuest();
    const gave = await purse.give(a.playerId, takeFor(b.playerId, 'gift-0001'));
    expect(gave).toEqual({ answer: true, takerBalanceMinor: PURSE.start + AMOUNT });
    expect(balanceOf(await purse.read(a.playerId))).toBe(PURSE.start - AMOUNT);
    expect((await purse.read(a.playerId)).owed).toEqual([]);
    expect(await total(purse, a.playerId, b.playerId)).toBe(PURSE.start * 2);
  });

  it('is finished later when the process dies between the two purses', async () => {
    const store = new MemoryPurseStore();
    const opener = new Purse(store, STARTER_PURSE_RULES);
    const a = await opener.openGuest();
    const b = await opener.openGuest();
    // A store that stops answering for the taker after the giver's write.
    let dead = false;
    const dying: PurseStore = {
      read: (id) => store.read(id),
      write: (next, expected) => {
        if (dead && next.playerId === b.playerId) return Promise.resolve(false);
        if (next.playerId === a.playerId) dead = true;
        return store.write(next, expected);
      },
    };
    const crashing = new Purse(dying, STARTER_PURSE_RULES);
    // Given, though not there yet: an error here would be read as "nothing moved".
    expect(await crashing.give(a.playerId, takeFor(b.playerId, 'gift-0001'))).toEqual({
      answer: true,
      takerBalanceMinor: null,
    });
    // The coins have left the giver and are written down as owed: not lost.
    const giver = await store.read(a.playerId);
    expect(giver === null ? 0 : balanceOf(giver)).toBe(PURSE.start - AMOUNT);
    expect(giver?.owed).toHaveLength(1);

    // A new process. The first time anybody looks at the giver, the debt is paid.
    const restarted = new Purse(store, STARTER_PURSE_RULES);
    await restarted.view(a.playerId);
    expect((await restarted.read(a.playerId)).owed).toEqual([]);
    expect(balanceOf(await restarted.read(b.playerId))).toBe(PURSE.start + AMOUNT);
    expect(await total(restarted, a.playerId, b.playerId)).toBe(PURSE.start * 2);
  });

  it('pays once when the settling is run twice', async () => {
    const store = new MemoryPurseStore();
    const opener = new Purse(store, STARTER_PURSE_RULES);
    const a = await opener.openGuest();
    const b = await opener.openGuest();
    // The taker's write lands, then the process dies before the debt is cleared.
    let cleared = false;
    const dying: PurseStore = {
      read: (id) => store.read(id),
      write: (next, expected) => {
        if (next.playerId === a.playerId && next.owed.length === 0 && !cleared) {
          cleared = true;
          return Promise.resolve(false);
        }
        return store.write(next, expected);
      },
    };
    const crashing = new Purse(dying, STARTER_PURSE_RULES);
    await crashing.give(a.playerId, takeFor(b.playerId, 'gift-0001')).catch(() => undefined);
    const restarted = new Purse(store, STARTER_PURSE_RULES);
    await restarted.settle(a.playerId);
    await restarted.settle(a.playerId);
    expect(balanceOf(await restarted.read(b.playerId))).toBe(PURSE.start + AMOUNT);
    expect((await restarted.read(a.playerId)).owed).toEqual([]);
    expect(await total(restarted, a.playerId, b.playerId)).toBe(PURSE.start * 2);
  });

  it('brings the coins home when the other purse is gone', async () => {
    const purse = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES);
    const a = await purse.openGuest();
    const visit = await purse.openVisit('session-1');
    purse.closeVisit(visit.playerId);
    await purse.give(a.playerId, takeFor(visit.playerId, 'gift-0001'));
    const giver = await purse.read(a.playerId);
    expect(balanceOf(giver)).toBe(PURSE.start);
    expect(giver.owed).toEqual([]);
  });
});
