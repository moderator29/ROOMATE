/**
 * Households in Postgres, against a real database with the migrations
 * applied, connected as the least-privilege role the game server will use.
 * Runs when `PURSE_TEST_DATABASE_URL` is set, which is what
 * `tools/db/test.sh` does in CI; skipped on a machine with no database.
 */

import { afterAll, describe, expect, it } from 'vitest';
import { HOME_SERVER } from '@roomate/content';
import { purseDatabase } from '../purse/postgresStore.js';
import { Homes, type HomeState } from './homes.js';
import { homeIdOf } from './record.js';
import { PostgresHomeStore } from './store.js';

const url = process.env['PURSE_TEST_DATABASE_URL'] ?? '';

function fresh(jar = 25_000): HomeState {
  return {
    household: {
      balance: jar,
      cleanliness: 71.45,
      rentPaidThroughDay: 0,
      choresDone: 2,
      lateFeesMinor: 0,
      rentMinor: 120_000,
    },
    clock: { day: 2, minuteOfDay: 615 },
    paidIn: ['g_somebody:press-0001'],
    members: [{ purseId: 'g_owner-of-the-flat', name: 'Ada', since: 1 }],
    devices: [],
    place: 'flat-3b',
  };
}

describe.skipIf(url === '')('households against a real Postgres, as the game server role', () => {
  const db = url === '' ? null : purseDatabase(url);
  const run = Date.now().toString(36);
  const home = (name: string): string => homeIdOf(`g_${name}-${run}`);

  afterAll(async () => {
    await db?.end();
  });

  function store(): PostgresHomeStore {
    if (db === null) throw new Error('no database');
    return new PostgresHomeStore(db);
  }

  it('reads nothing for a home never saved', async () => {
    expect(await store().read(home('nobody'))).toBeNull();
  });

  it('keeps a household exactly as it was handed over', async () => {
    let now = 1_000_000;
    const homes = new Homes(store(), () => now);
    const taken = await homes.take(home('kept'), 'room-1', () => fresh());
    expect(taken).toMatchObject({ version: 1, lease: { by: 'room-1' } });
    now += 1000;
    expect(await homes.save(home('kept'), 'room-1', fresh(31_000))).toBe(true);
    await homes.release(home('kept'), 'room-1');
    const read = await store().read(home('kept'));
    expect(read).toEqual({
      homeId: home('kept'),
      version: 3,
      ...fresh(31_000),
      lease: null,
      savedAt: now,
    });
  });

  it('gives a free home to exactly one of two rooms asking at once', async () => {
    for (let round = 0; round < 5; round += 1) {
      const id = home(`raced${String(round)}`);
      const [one, two] = await Promise.all([
        new Homes(store(), () => 1_000_000).take(id, 'room-a', () => fresh()),
        new Homes(store(), () => 1_000_000).take(id, 'room-b', () => fresh()),
      ]);
      expect([one, two].filter((answer) => answer === 'busy')).toHaveLength(1);
    }
  });

  it('lands one of many writes from one version, and refuses a stale room’s save', async () => {
    let now = 1_000_000;
    const homes = new Homes(store(), () => now);
    const id = home('stale');
    const taken = await homes.take(id, 'room-1', () => fresh());
    if (taken === 'busy') throw new Error('expected the home');
    const writes = await Promise.all(
      [1, 2, 3, 4].map((n) => store().write({ ...taken, version: 2, savedAt: n }, taken.version)),
    );
    expect(writes.filter(Boolean)).toHaveLength(1);

    now += HOME_SERVER.leaseSeconds * 1000 + 1;
    expect(await homes.take(id, 'room-2', () => fresh())).toMatchObject({
      lease: { by: 'room-2' },
    });
    expect(await homes.save(id, 'room-1', fresh(999_999))).toBe(false);
    expect((await store().read(id))?.household.balance).toBe(25_000);
  });

  it('will not store a jar in debt', async () => {
    const id = home('indebt');
    const homes = new Homes(store(), () => 1_000_000);
    await homes.take(id, 'room-1', () => fresh());
    await expect(homes.save(id, 'room-1', fresh(-1))).rejects.toThrow();
  });
});
