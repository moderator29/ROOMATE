/**
 * Keeping a household between rooms: one room at a time, a claim that runs
 * out by itself, and a store two processes can share.
 */

import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { HOME_SERVER } from '@roomate/content';
import { Homes, type HomeState } from './homes.js';
import { homeIdOf, isHomeId, parseHome } from './record.js';
import { FileHomeStore, MemoryHomeStore, type HomeStore } from './store.js';

const HOME = homeIdOf('g_owner-of-the-flat');

function fresh(jar = 25_000): HomeState {
  return {
    household: {
      balance: jar,
      cleanliness: 72,
      rentPaidThroughDay: 0,
      choresDone: 0,
      lateFeesMinor: 0,
      rentMinor: 120_000,
    },
    clock: { day: 1, minuteOfDay: 420 },
    paidIn: [],
    members: [{ purseId: 'g_owner-of-the-flat', name: 'Ada', since: 1 }],
    devices: [],
    place: 'flat-3b',
  };
}

const dirs: string[] = [];
async function fileStore(): Promise<{ dir: string; store: FileHomeStore }> {
  const dir = await mkdtemp(join(tmpdir(), 'roomate-homes-'));
  dirs.push(dir);
  return { dir, store: new FileHomeStore(dir) };
}

afterAll(async () => {
  for (const dir of dirs) await rm(dir, { recursive: true, force: true });
});

describe('a home id', () => {
  it('is the owner’s purse id with h_ in front, and nothing else passes', () => {
    expect(HOME).toBe('h_g_owner-of-the-flat');
    expect(isHomeId(HOME)).toBe(true);
    expect(isHomeId(homeIdOf('u_0123456789abcdef'))).toBe(true);
    expect(isHomeId('g_owner-of-the-flat')).toBe(false);
    expect(isHomeId('h_g_../../etc/passwd')).toBe(false);
    expect(isHomeId('h_g_short')).toBe(false);
  });
});

describe.each([
  ['in memory', (): Promise<HomeStore> => Promise.resolve(new MemoryHomeStore())],
  ['as files', async (): Promise<HomeStore> => (await fileStore()).store],
])('a household kept %s', (_name, make) => {
  it('is saved new by the first room, and found as it was left by the next', async () => {
    let now = 1_000_000;
    const homes = new Homes(await make(), () => now);
    const first = await homes.take(HOME, 'room-1', () => fresh());
    expect(first).toMatchObject({ homeId: HOME, version: 1, lease: { by: 'room-1' } });

    now += 5000;
    const left = { ...fresh(31_000), clock: { day: 3, minuteOfDay: 90 }, paidIn: ['g_x:press-1'] };
    expect(await homes.save(HOME, 'room-1', left)).toBe(true);
    await homes.release(HOME, 'room-1');

    const next = await homes.take(HOME, 'room-2', () => fresh(1));
    expect(next).toMatchObject({
      household: { balance: 31_000 },
      clock: { day: 3, minuteOfDay: 90 },
      paidIn: ['g_x:press-1'],
      lease: { by: 'room-2' },
    });
  });

  it('gives one home to one room at a time', async () => {
    const homes = new Homes(await make(), () => 1_000_000);
    expect(await homes.take(HOME, 'room-1', () => fresh())).not.toBe('busy');
    expect(await homes.take(HOME, 'room-2', () => fresh())).toBe('busy');
    // The room that has it may take it again: a join after a hiccup.
    expect(await homes.take(HOME, 'room-1', () => fresh())).not.toBe('busy');
  });

  it('frees a home whose room stopped renewing, and refuses that room’s late save', async () => {
    let now = 1_000_000;
    const homes = new Homes(await make(), () => now);
    await homes.take(HOME, 'dead-room', () => fresh());
    now += HOME_SERVER.leaseSeconds * 1000 - 1;
    expect(await homes.take(HOME, 'room-2', () => fresh())).toBe('busy');
    now += 2;
    expect(await homes.take(HOME, 'room-2', () => fresh())).toMatchObject({
      lease: { by: 'room-2' },
    });
    // The first room wakes up and tries to write over the top.
    expect(await homes.save(HOME, 'dead-room', fresh(999_999))).toBe(false);
    const kept = await homes.take(HOME, 'room-2', () => fresh());
    expect(kept).toMatchObject({ household: { balance: 25_000 } });
  });

  it('keeps a claim alive for as long as the room saves', async () => {
    let now = 1_000_000;
    const homes = new Homes(await make(), () => now);
    await homes.take(HOME, 'room-1', () => fresh());
    for (let i = 0; i < 10; i += 1) {
      now += HOME_SERVER.saveSeconds * 1000;
      expect(await homes.save(HOME, 'room-1', fresh(25_000 + i))).toBe(true);
    }
    expect(await homes.take(HOME, 'room-2', () => fresh())).toBe('busy');
  });

  it('remembers only so many payments, the newest', async () => {
    const homes = new Homes(await make(), () => 1_000_000);
    await homes.take(HOME, 'room-1', () => fresh());
    const many = Array.from({ length: HOME_SERVER.paidInKept + 5 }, (_, i) => `g_x:p${String(i)}`);
    await homes.save(HOME, 'room-1', { ...fresh(), paidIn: many });
    const kept = await homes.take(HOME, 'room-1', () => fresh());
    if (kept === 'busy') throw new Error('expected the home');
    expect(kept.paidIn).toHaveLength(HOME_SERVER.paidInKept);
    expect(kept.paidIn.at(-1)).toBe(many.at(-1));
  });

  it('lets go only for the room that holds it', async () => {
    const homes = new Homes(await make(), () => 1_000_000);
    await homes.take(HOME, 'room-1', () => fresh());
    await homes.release(HOME, 'room-2');
    expect(await homes.take(HOME, 'room-2', () => fresh())).toBe('busy');
  });
});

describe('who lives there', () => {
  it('is kept with the home, and a home saved before homes had members reads as having none', async () => {
    const { dir, store } = await fileStore();
    const homes = new Homes(store, () => 1_000_000);
    await homes.take(HOME, 'room-1', () => fresh());
    const two = [...fresh().members, { purseId: 'g_a-second-flatmate', name: 'Bo', since: 2 }];
    await homes.save(HOME, 'room-1', { ...fresh(), members: two });
    expect((await store.read(HOME))?.members).toEqual(two);

    const old = homeIdOf('g_saved-long-ago-1');
    const { members: _dropped, ...rest } = fresh();
    await writeFile(
      join(dir, `${old}.json`),
      JSON.stringify({ homeId: old, version: 1, ...rest, lease: null, savedAt: 1 }),
    );
    expect((await store.read(old))?.members).toEqual([]);
  });
});

describe('two processes over one directory', () => {
  it('lets exactly one of two rooms take a free home', async () => {
    const { dir } = await fileStore();
    for (let round = 0; round < 10; round += 1) {
      const home = homeIdOf(`g_racing-owner-${String(round)}`);
      const a = new Homes(new FileHomeStore(dir), () => 1_000_000);
      const b = new Homes(new FileHomeStore(dir), () => 1_000_000);
      const [one, two] = await Promise.all([
        a.take(home, 'room-a', () => fresh()),
        b.take(home, 'room-b', () => fresh()),
      ]);
      expect([one, two].filter((taken) => taken === 'busy')).toHaveLength(1);
    }
  });

  it('never loses a save made from the version that was read', async () => {
    const { dir } = await fileStore();
    const one = new FileHomeStore(dir);
    const two = new FileHomeStore(dir);
    const homes = new Homes(one, () => 1_000_000);
    const taken = await homes.take(HOME, 'room-1', () => fresh());
    if (taken === 'busy') throw new Error('expected the home');
    const writes = await Promise.all(
      [one, two, one, two].map((store, i) =>
        store.write({ ...taken, version: 2, savedAt: i }, taken.version),
      ),
    );
    expect(writes.filter(Boolean)).toHaveLength(1);
    expect((await one.read(HOME))?.version).toBe(2);
  });
});

describe('a stored record', () => {
  it('is refused when somebody has edited it into nonsense', async () => {
    const { dir, store } = await fileStore();
    await writeFile(join(dir, `${HOME}.json`), JSON.stringify({ homeId: HOME, version: 1 }));
    await expect(store.read(HOME)).rejects.toThrow();
    expect(() => parseHome({ ...fresh(), homeId: HOME, version: 0 })).toThrow();
  });

  it('cannot be reached with an id that is not a home’s', async () => {
    const { store } = await fileStore();
    await expect(store.read('../purses/g_somebody')).rejects.toThrow();
  });
});
