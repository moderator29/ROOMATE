/**
 * The Postgres purse store.
 *
 * Two halves. The mapping between a record and what the database's two
 * functions take and return is tested here, anywhere. The store itself is
 * tested against a real Postgres with the migrations applied, connected as
 * the least-privilege role the game server will use; that half runs when
 * `PURSE_TEST_DATABASE_URL` is set, which is what `tools/db/test.sh` does in
 * CI, and is skipped on a machine with no database.
 */

import { afterAll, describe, expect, it } from 'vitest';
import { PURSE, buyable } from '@roomate/content';
import { STARTER_PURSE_RULES, debit } from '@roomate/sim';
import { adopt, balanceOf, decideIntent, openRecord, type PurseRecord } from './ledger.js';
import {
  PostgresPurseStore,
  purseDatabase,
  recordFromRead,
  writeArguments,
} from './postgresStore.js';
import { Purse } from './service.js';

const NOW = Date.parse('2026-12-22T10:00:00Z');
const NOODLE_PRICE = buyable('instant-noodles')?.priceMinor ?? 0;

function played(): PurseRecord {
  let record = openRecord('g_roundtrip-player', NOW, 'a'.repeat(64));
  const steps = [
    {
      intentId: 'press-0001',
      kind: 'spend',
      what: { type: 'item', id: 'instant-noodles', count: 2 },
    },
    { intentId: 'press-0002', kind: 'earn', what: { type: 'chore', id: 'dishes' } },
  ] as const;
  for (const step of steps) {
    const decision = decideIntent(record, step, STARTER_PURSE_RULES, NOW + 1000);
    if (decision.next === undefined) throw new Error('expected a write');
    record = decision.next;
  }
  return record;
}

describe('a record, to the database and back', () => {
  it('comes back exactly as it went', () => {
    const record = played();
    const { body, lines } = writeArguments(record);
    const read = recordFromRead({
      playerId: record.playerId,
      version: record.version,
      openedAt: record.openedAt,
      balanceMinor: balanceOf(record),
      body,
      ledger: lines,
    });
    expect(read).toEqual(record);
  });

  it('loses nothing a record keeps, whatever is added to it later', () => {
    const plain = played();
    const full: Required<PurseRecord> = {
      ...plain,
      secretHash: 'c'.repeat(64),
      flat: { ...plain.flat, admissions: ['the-long-night:3'] },
      onceKeys: ['played:3'],
      claimedLocal: true,
      spin: { ...plain.spin, spins: 2 },
      owed: [{ transferId: 't-1', to: 'g_x', amountMinor: 5, note: 'n', type: 'gift', id: 'cake' }],
      lives: [{ number: 2, mark: 'a1'.repeat(8), at: NOW }],
      played: { days: 9, lastDay: 20_000, minutes: 3, beatAt: NOW, waiting: [20_000], carried: 4 },
    };
    // Every field differs from a new purse's, so one that is dropped cannot pass for its default.
    const blank = openRecord('g_somebody-else', NOW + 1);
    for (const key of Object.keys(full) as (keyof PurseRecord)[]) {
      expect(full[key], key).not.toEqual(blank[key]);
    }
    const { body, lines } = writeArguments(full);
    const read = recordFromRead({
      playerId: full.playerId,
      version: full.version,
      openedAt: full.openedAt,
      balanceMinor: balanceOf(full),
      body: JSON.parse(JSON.stringify(body)) as unknown,
      ledger: lines,
    });
    expect(read).toEqual(full);
  });

  it('sends each line with the press it answered, and no balance in the body', () => {
    const { body, lines } = writeArguments(played());
    expect(lines.map((line) => line['intentId'])).toEqual([
      'open-g_roundtrip-player',
      'press-0001',
      'press-0002',
    ]);
    expect(JSON.stringify(body)).not.toContain('balanceMinor');
    expect(body['secretHash']).toBe('a'.repeat(64));
  });

  it('refuses what is not a purse', () => {
    expect(() => recordFromRead({ playerId: 'g_x', version: 0 })).toThrow();
    const record = played();
    const { body, lines } = writeArguments(record);
    // A ledger line missing: the marks and the ledger would disagree with the balance.
    expect(() =>
      recordFromRead({
        playerId: record.playerId,
        version: record.version,
        openedAt: record.openedAt,
        balanceMinor: -5,
        body,
        ledger: lines,
      }),
    ).toThrow();
  });
});

const url = process.env['PURSE_TEST_DATABASE_URL'] ?? '';

describe.skipIf(url === '')('against a real Postgres, as the game server role', () => {
  const db = purseDatabase(url);
  const store = new PostgresPurseStore(db);
  const unique = `${String(Date.now())}${String(Math.floor(Math.random() * 1e6))}`;

  afterAll(async () => {
    await db.end();
  });

  it('opens, reads, writes from the version it read, and refuses a stale write', async () => {
    const playerId = `g_store${unique}a`;
    expect(await store.read(playerId)).toBeNull();
    const opened = openRecord(playerId, Date.now(), 'b'.repeat(64));
    expect(await store.write(opened, null)).toBe(true);
    expect(await store.write(opened, null)).toBe(false);
    expect(await store.read(playerId)).toEqual(opened);

    const decision = decideIntent(
      opened,
      { intentId: 'press-0001', kind: 'earn', what: { type: 'chore', id: 'dishes' } },
      STARTER_PURSE_RULES,
      Date.now(),
    );
    if (decision.next === undefined) throw new Error('expected a write');
    expect(await store.write(decision.next, opened.version)).toBe(true);
    // The same write again is from a stale version now.
    expect(await store.write(decision.next, opened.version)).toBe(false);
    expect(await store.read(playerId)).toEqual(decision.next);
  });

  it('runs the purse: racing presses never overdraw and one press is one line', async () => {
    const purse = new Purse(store, STARTER_PURSE_RULES);
    const other = new Purse(new PostgresPurseStore(db), STARTER_PURSE_RULES);
    const guest = await purse.openGuest();
    const buy = (intentId: string) => ({
      intentId,
      kind: 'spend' as const,
      what: { type: 'item', id: 'instant-noodles', count: 2 },
    });
    // Two server processes, the same press sent to both at once, five times over.
    const same = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        (i % 2 === 0 ? purse : other).intent(guest.playerId, buy('press-same-0001')),
      ),
    );
    expect(same.filter((answer) => answer.ok && !answer.replayed)).toHaveLength(1);
    // And different presses racing across both: the purse never goes below nothing.
    await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        (i % 2 === 0 ? purse : other).intent(guest.playerId, buy(`press-race-${String(100 + i)}`)),
      ),
    );
    const view = await purse.view(guest.playerId);
    expect(view.balanceMinor).toBeGreaterThanOrEqual(0);
    const noodles = view.owned['instant-noodles'] ?? 0;
    // Every coin that left bought noodles: the balance and the bag agree.
    expect(PURSE.start - view.balanceMinor).toBe(noodles * NOODLE_PRICE);
    expect(view.entries.filter((entry) => entry.intentId === 'press-same-0001')).toHaveLength(1);
  });

  it('gives between two purses and conserves the total', async () => {
    const purse = new Purse(store, STARTER_PURSE_RULES);
    const a = await purse.openGuest();
    const b = await purse.openGuest();
    await purse.intent(a.playerId, {
      intentId: 'press-0001',
      kind: 'earn',
      what: { type: 'chore', id: 'dishes' },
    });
    const total = async (): Promise<number> =>
      (await purse.view(a.playerId)).balanceMinor + (await purse.view(b.playerId)).balanceMinor;
    expect(await total()).toBe(PURSE.start * 2 + PURSE.choreWage);
    const amount = 1500;
    await purse.give(a.playerId, (record) => {
      const paid = debit(record.till.holdings.wallet, amount, 'transfer-out', 'Coin');
      if (!paid.ok) return { answer: false };
      const owed = [
        ...record.owed,
        {
          transferId: `coin-${a.playerId}-0001`,
          to: b.playerId,
          amountMinor: amount,
          note: 'Coin',
          type: 'coin',
          id: 'send',
        },
      ];
      return {
        answer: true,
        next: adopt(
          record,
          { wallet: paid.wallet, owed },
          { intentId: `coin-${a.playerId}-0001`, type: 'coin', id: 'send', count: 1 },
          Date.now(),
        ),
      };
    });
    expect((await purse.view(b.playerId)).balanceMinor).toBe(PURSE.start + amount);
    expect(await total()).toBe(PURSE.start * 2 + PURSE.choreWage);
  });

  it('cannot touch the tables, only the two functions', async () => {
    await expect(db.query('select count(*) from public.purses', [])).rejects.toThrow(/permission/);
    await expect(db.query('update public.purses set balance_minor = 99999999', [])).rejects.toThrow(
      /permission/,
    );
    await expect(db.query('select count(*) from public.wallets', [])).rejects.toThrow(/permission/);
  });
});
