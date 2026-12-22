/**
 * One run of work, one wage, whichever side pays.
 *
 * The work screen's own store, in a build that plays on the server's purse,
 * against a real purse server over HTTP: with the server settling work, with
 * it leaving work to the device, and with the line going down between the
 * press and the answer. The browser's purse and the server's together are
 * one wage fuller each time, and nothing is called paid before it is.
 */

import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import express from '../../apps/server/node_modules/express/index.js';
import { PURSE, WORK, coins, oddJobById, shiftById } from '../../packages/content/src/index.ts';
import { purseGuestSchema } from '../../packages/shared/src/index.ts';
import { STARTER_PURSE_RULES } from '../../packages/sim/src/index.ts';
import type * as WorkModule from '../../apps/client/src/screens/work/workStore.ts';
import type * as EarnModule from '../../apps/client/src/state/earn.ts';
import type * as GameModule from '../../apps/client/src/game/store.ts';
import type * as JarModule from '../../apps/client/src/state/jar.ts';
import type * as PlaceModule from '../../apps/client/src/world/place/placeStore.ts';
import type * as ProfileModule from '../../apps/client/src/state/profile.ts';
import { purseRoutes } from '../../apps/server/src/purse/routes.js';
import { Purse } from '../../apps/server/src/purse/service.js';
import { MemoryPurseStore } from '../../apps/server/src/purse/store.js';

const PORTER = 'hall-porter';
const BINS = 'shift-the-bins';

let server: Server;
let purse: Purse;
let url = '';
/** `drop`: the server settles the ask and the answer is lost on the way back. */
let line: 'up' | 'down' | 'drop' = 'up';
const saved = new Map<string, string>();

interface Client {
  readonly work: typeof WorkModule;
  readonly earn: typeof EarnModule;
  readonly game: typeof GameModule;
  readonly jar: typeof JarModule;
  readonly place: typeof PlaceModule;
  readonly profile: typeof ProfileModule;
}

/** The client as a page loads it. Calling it again is a reload: only what was saved is left. */
async function open(): Promise<Client> {
  vi.resetModules();
  const client: Client = {
    profile: await import('../../apps/client/src/state/profile.ts'),
    jar: await import('../../apps/client/src/state/jar.ts'),
    game: await import('../../apps/client/src/game/store.ts'),
    place: await import('../../apps/client/src/world/place/placeStore.ts'),
    earn: await import('../../apps/client/src/state/earn.ts'),
    work: await import('../../apps/client/src/screens/work/workStore.ts'),
  };
  client.jar.useJar.setState({ papers: [{ id: 'work-permit', issuedDay: 1 }] });
  return client;
}

async function serve(serverCoins: boolean): Promise<void> {
  purse = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES, Date.now, { serverCoins });
  const app = express();
  app.use(express.json());
  app.use(purseRoutes({ purse, whoIs: () => Promise.resolve(null), writeAllowed: () => true }));
  server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  url = `http://localhost:${String((server.address() as AddressInfo).port)}`;
  vi.stubEnv('VITE_SERVER_URL', url);
}

const realFetch = globalThis.fetch;

beforeEach(() => {
  line = 'up';
  saved.clear();
  vi.stubEnv('VITE_PURSE', 'server');
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
      removeItem: (key: string) => saved.delete(key),
    },
    location: { protocol: 'http:', hostname: 'localhost', search: '', pathname: '/' },
  });
  vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
    const asksForCoin = input.endsWith('/purse/intents');
    if (asksForCoin && line === 'down') throw new TypeError('the line is down');
    const response = await realFetch(input, init);
    if (asksForCoin && line === 'drop') throw new TypeError('the answer was lost');
    return response;
  });
});

afterEach(async () => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

function workShift({ work, game, place }: Client, id = PORTER, day = 3): void {
  const shift = shiftById(id);
  if (shift === undefined) throw new Error(`no shift ${id}`);
  place.usePlace.getState().placeAt(shift.placeId, { x: 0, z: 0, facing: 0 });
  game.useGameStore.setState({ clock: { day, minuteOfDay: shift.opensHour * 60 } });
  work.useWork.getState().settleDay(day);
  const started = work.useWork.getState().startShift(id);
  if (!started.ok) throw new Error(`the shift would not start: ${started.refusal}`);
  // Played as well as it can be, so the device's own figure is not the card's.
  for (;;) {
    const run = work.useWork.getState().run;
    const beat = run?.beats[run.at];
    if (run === null || beat === undefined) break;
    const best = beat.options.find((option) => option.grade === 'good') ?? beat.options[0];
    if (best === undefined) throw new Error('a beat with no answers');
    work.useWork.getState().answer(best.id);
    if (run.at === run.beats.length - 1) break;
    work.useWork.getState().carryOn();
  }
  work.useWork.getState().finishShift();
  // A second press finds no run left to finish.
  work.useWork.getState().finishShift();
}

async function answered({ work }: Client, state: 'paid' | 'refused' = 'paid'): Promise<void> {
  await vi.waitFor(() => expect(work.useWork.getState().done?.pay).toBe(state), 5000);
}

const deviceGot = ({ profile }: Client): number =>
  profile.useProfile.getState().coinsMinor - PURSE.start;

async function serverGot(): Promise<number> {
  const guest = purseGuestSchema.parse(JSON.parse(saved.get('roomate.purse.guest.v1') ?? 'null'));
  return (await purse.view(guest.playerId)).balanceMinor - PURSE.start;
}

const CARD = coins(210);
/** The same shift by the device's own rule, played perfectly. */
const PLAYED = coins(252);

describe('with the server settling work', () => {
  beforeEach(() => serve(true));

  it('a shift pays the card’s wage there, nothing here, and the slip shows that wage', async () => {
    const client = await open();
    workShift(client);
    expect(client.work.useWork.getState().done?.pay).toBe('waiting');
    await answered(client);
    expect({ server: await serverGot(), device: deviceGot(client) }).toEqual({
      server: CARD,
      device: 0,
    });
    expect(client.work.useWork.getState().done?.slip).toMatchObject({
      payMinor: CARD,
      qualityPct: 100,
    });
    expect(client.work.useWork.getState().earnedMinor).toBe(CARD);
    // How well it was played still teaches him something.
    expect(client.profile.useProfile.getState().xp).toBeGreaterThan(24);
  }, 30_000);

  it('an odd job takes the same way', async () => {
    const client = await open();
    const job = oddJobById(BINS);
    if (job === undefined) throw new Error('no bins');
    client.place.usePlace.getState().placeAt(job.placeId, { x: 0, z: 0, facing: 0 });
    expect(client.work.useWork.getState().takeOddJob(BINS)).toEqual({ ok: true });
    await answered(client);
    expect({ server: await serverGot(), device: deviceGot(client) }).toEqual({
      server: job.payMinor,
      device: 0,
    });
  }, 30_000);

  it('a device that says it is another day is not paid for a third shift', async () => {
    const client = await open();
    workShift(client, PORTER, 3);
    await answered(client);
    workShift(client, 'crate-sort', 4);
    await answered(client);
    const two = await serverGot();
    workShift(client, PORTER, 5);
    await answered(client, 'refused');
    expect({ server: await serverGot(), device: deviceGot(client) }).toEqual({
      server: two,
      device: 0,
    });
  }, 30_000);

  it('days on the Roster that went by while he was away are not paid in a heap', async () => {
    const client = await open();
    client.work.useWork.setState({
      roster: { rosterId: 'hall-books', signedDay: 1, misses: 0, lastPaidDay: 1 },
    });
    client.work.useWork.getState().settleDay(4);
    await vi.waitFor(() => expect(saved.get('roomate.coin.asks.v1')).toBe('[]'), 5000);
    // Two forgiven misses on the device; one docked day from the server.
    expect({ server: await serverGot(), device: deviceGot(client) }).toEqual({
      server: coins(90) - WORK.missDockMinor,
      device: 0,
    });
  }, 30_000);
});

describe('when the line goes down', () => {
  beforeEach(() => serve(true));

  it.each(['down', 'drop'] as const)(
    '%s: it waits, says so, and is paid once after a reload',
    async (how) => {
      const client = await open();
      line = how;
      workShift(client);
      await vi.waitFor(() => expect(saved.get('roomate.coin.asks.v1')).toContain(PORTER), 5000);
      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(client.work.useWork.getState().done?.pay).toBe('waiting');
      expect(client.work.useWork.getState().earnedMinor).toBe(0);
      expect(deviceGot(client)).toBe(0);

      line = 'up';
      const again = await open();
      await Promise.all([again.earn.resendEarnings(), again.earn.resendEarnings()]);
      await again.earn.resendEarnings();
      expect({ server: await serverGot(), device: deviceGot(again) }).toEqual({
        server: CARD,
        device: 0,
      });
    },
    30_000,
  );
});

describe('with the server leaving work to the device', () => {
  it('the device pays what it worked out, once, and the server nothing', async () => {
    await serve(false);
    const client = await open();
    workShift(client);
    await answered(client);
    await client.earn.resendEarnings();
    expect({ server: await serverGot(), device: deviceGot(client) }).toEqual({
      server: 0,
      device: PLAYED,
    });
  }, 30_000);

  it('and a build with no server purse pays at once and asks nobody', async () => {
    await serve(true);
    vi.stubEnv('VITE_PURSE', '');
    const client = await open();
    workShift(client);
    expect(client.work.useWork.getState().done?.pay).toBe('paid');
    expect(deviceGot(client)).toBe(PLAYED);
    expect(saved.has('roomate.purse.guest.v1')).toBe(false);
  }, 30_000);
});
