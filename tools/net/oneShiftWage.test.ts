/**
 * One run of work, one wage, whichever side pays.
 *
 * The work screen's own store, in a build that plays on the server's purse,
 * against a real purse server over HTTP: with the server settling work, with
 * it leaving work to the device, and with the line going down between the
 * press and the answer. The browser's purse and the server's together are
 * one wage fuller each time, and nothing is called paid before it is.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CLOCK,
  PURSE,
  WORK,
  coins,
  oddJobById,
  shiftById,
} from '../../packages/content/src/index.ts';
import { purseGuestSchema } from '../../packages/shared/src/index.ts';
import { STARTER_PURSE_RULES } from '../../packages/sim/src/index.ts';
import type * as WorkModule from '../../apps/client/src/screens/work/workStore.ts';
import type * as EarnModule from '../../apps/client/src/state/earn.ts';
import type * as GameModule from '../../apps/client/src/game/store.ts';
import type * as JarModule from '../../apps/client/src/state/jar.ts';
import type * as PlaceModule from '../../apps/client/src/world/place/placeStore.ts';
import type * as ProfileModule from '../../apps/client/src/state/profile.ts';
import type * as WipeModule from '../../apps/client/src/state/wipe.ts';
import { Purse } from '../../apps/server/src/purse/service.js';
import { MemoryPurseStore } from '../../apps/server/src/purse/store.js';
import { servePurse, type PurseServer } from '../../apps/server/src/purse/testPurseServer.js';

const PORTER = 'hall-porter';
const BINS = 'shift-the-bins';

let server: PurseServer;
let purse: Purse;
/** `drop`: the ask is settled and the answer lost on the way back. `gone`: nothing answers at all. */
let line: 'up' | 'down' | 'drop' | 'gone' = 'up';
const saved = new Map<string, string>();

interface Client {
  readonly work: typeof WorkModule;
  readonly earn: typeof EarnModule;
  readonly game: typeof GameModule;
  readonly jar: typeof JarModule;
  readonly place: typeof PlaceModule;
  readonly profile: typeof ProfileModule;
  readonly wipe: typeof WipeModule;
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
    wipe: await import('../../apps/client/src/state/wipe.ts'),
  };
  givePapers(client);
  return client;
}

function givePapers({ jar }: Client): void {
  jar.useJar.setState({ papers: [{ id: 'work-permit', issuedDay: 1 }] });
}

/** "Start again" in the Den, and the new raccoon's papers. */
function startOver(client: Client): void {
  client.wipe.wipeSave();
  givePapers(client);
}

/** How far the server's clock has been moved on, in milliseconds. */
let later = 0;
/** One day of the purse's own: 36 real minutes. */
const PURSE_DAY_MS = CLOCK.secondsPerSimHour * 24 * 1000;

async function serve(serverCoins: boolean): Promise<void> {
  purse = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES, () => Date.now() + later, {
    serverCoins,
  });
  server = await servePurse(purse);
  vi.stubEnv('VITE_SERVER_URL', server.url);
}

const realFetch = globalThis.fetch;

beforeEach(() => {
  line = 'up';
  later = 0;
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
    if (line === 'gone') throw new TypeError('no server');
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
  await server.stop();
});

async function workShift(client: Client, id = PORTER, day = 3): Promise<void> {
  // What the board does on opening: asks what is left before anything is offered.
  await client.work.useWork.getState().askPayLeft();
  playShift(client, id, day);
}

function playShift({ work, game, place }: Client, id: string, day: number): void {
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

let runs = 0;
const newRun = (): string => `test-run-${String((runs += 1))}`;

const CARD = coins(210);
/** The same shift by the device's own rule, played perfectly. */
const PLAYED = coins(252);

describe('with the server settling work', () => {
  beforeEach(() => serve(true));

  it('a shift pays the card’s wage there, nothing here, and the slip shows that wage', async () => {
    const client = await open();
    await workShift(client);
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
    await client.work.useWork.getState().askPayLeft();
    client.place.usePlace.getState().placeAt(job.placeId, { x: 0, z: 0, facing: 0 });
    expect(client.work.useWork.getState().takeOddJob(BINS)).toEqual({ ok: true });
    await answered(client);
    expect({ server: await serverGot(), device: deviceGot(client) }).toEqual({
      server: job.payMinor,
      device: 0,
    });
  }, 30_000);

  it('says a third shift is practice before it starts, whatever day the device thinks it is', async () => {
    const client = await open();
    const store = client.work.useWork;
    const left = () => client.work.payFor('shift', store.getState().payLeft);
    await workShift(client, PORTER, 3);
    await answered(client);
    await vi.waitFor(() => expect(store.getState().payLeft).toMatchObject({ shifts: 1 }));
    await workShift(client, 'crate-sort', 4);
    await answered(client);
    await vi.waitFor(() =>
      expect(store.getState().payLeft).toMatchObject({ shifts: 0, oddJobs: 4 }),
    );
    expect(left()).toBe('practice');

    const two = await serverGot();
    const taught = client.profile.useProfile.getState().xp;
    const known = store.getState().shiftsWorked;
    await workShift(client, PORTER, 5);
    // Told so on the slip as well, at once: nothing was asked and nothing is on its way.
    expect(store.getState().done?.pay).toBe('practice');
    expect(saved.get('roomate.coin.asks.v1')).toBe('[]');
    expect(client.profile.useProfile.getState().xp).toBeGreaterThan(taught);
    expect(store.getState().shiftsWorked).toBe(known);
    expect({ server: await serverGot(), device: deviceGot(client) }).toEqual({
      server: two,
      device: 0,
    });
  }, 30_000);

  it('the last paid shift worked in another tab first: the server says no, and nothing is paid here', async () => {
    const client = await open();
    await workShift(client, PORTER, 3);
    await answered(client);
    await workShift(client, 'crate-sort', 4);
    await answered(client);
    const two = await serverGot();
    // What this tab last heard is out of date.
    client.work.useWork.setState({ payLeft: { shifts: 1, oddJobs: 4, nextDayInMs: 60_000 } });
    playShift(client, PORTER, 5);
    await answered(client, 'refused');
    expect({ server: await serverGot(), device: deviceGot(client) }).toEqual({
      server: two,
      device: 0,
    });
  }, 30_000);

  it('with nobody to ask it is practice: not knowing is not a promise', async () => {
    const client = await open();
    line = 'gone';
    await workShift(client);
    expect(client.work.useWork.getState().done?.pay).toBe('practice');
    expect(deviceGot(client)).toBe(0);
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

describe('starting over', () => {
  beforeEach(() => serve(true));

  const entries = async (type: string): Promise<number> => {
    const guest = purseGuestSchema.parse(JSON.parse(saved.get('roomate.purse.guest.v1') ?? 'null'));
    const view = await purse.view(guest.playerId);
    return view.entries.filter((entry) => entry.type === type).length;
  };

  it('the new raccoon’s first shift, on day 1 at the same place, is worked and paid once', async () => {
    const client = await open();
    await workShift(client, PORTER, 1);
    await answered(client);
    startOver(client);
    expect(client.work.useWork.getState()).toMatchObject({ shiftsWorked: 0, doneToday: [] });
    await workShift(client, PORTER, 1);
    await answered(client);
    await client.earn.resendEarnings();
    expect({ server: await serverGot(), device: deviceGot(client) }).toEqual({
      server: 2 * CARD,
      device: 0,
    });
  }, 30_000);

  it('five times in one day of the purse is still two paid shifts, four odd jobs and one bonus', async () => {
    const client = await open();
    const job = oddJobById(BINS);
    if (job === undefined) throw new Error('no bins');
    const bonuses: string[] = [];
    const bonus = async (): Promise<void> => {
      const told = await new Promise<EarnModule.Earned>((settled) => {
        client.earn.earnCoin(
          { runId: newRun(), type: 'day-bonus', id: 'day-1', deviceMinor: 1, note: 'A clean day' },
          { day: 1, minuteOfDay: 0 },
          settled,
        );
      });
      bonuses.push(told.state);
    };
    const live = async (): Promise<void> => {
      await workShift(client, PORTER, 1);
      await vi.waitFor(() => {
        expect(client.work.useWork.getState().done?.pay).not.toBe('waiting');
      }, 5000);
      await client.work.useWork.getState().askPayLeft();
      client.place.usePlace.getState().placeAt(job.placeId, { x: 0, z: 0, facing: 0 });
      expect(client.work.useWork.getState().takeOddJob(BINS)).toEqual({ ok: true });
      await vi.waitFor(() => {
        expect(client.work.useWork.getState().done?.pay).not.toBe('waiting');
      }, 5000);
      await bonus();
    };
    await live();
    for (let n = 0; n < 5; n += 1) {
      startOver(client);
      await live();
    }
    expect({
      shifts: await entries('shift'),
      oddJobs: await entries('odd-job'),
      bonuses: await entries('day-bonus'),
      device: deviceGot(client),
    }).toEqual({ shifts: 2, oddJobs: 4, bonuses: 1, device: 0 });
    expect(bonuses).toEqual(['paid', 'refused', 'refused', 'refused', 'refused', 'refused']);

    // Refused for today, not for good: this life's day 1 is its own.
    later = PURSE_DAY_MS;
    await bonus();
    expect(bonuses.at(-1)).toBe('paid');
  }, 60_000);

  it('a day on the Roster with the same number is another day', async () => {
    const client = await open();
    const dayOnTheBooks = async (): Promise<void> => {
      client.work.useWork.setState({
        roster: { rosterId: 'hall-books', signedDay: 1, misses: 0, lastPaidDay: 1 },
      });
      client.work.useWork.getState().settleDay(3);
      await vi.waitFor(() => expect(saved.get('roomate.coin.asks.v1')).toBe('[]'), 5000);
    };
    await dayOnTheBooks();
    startOver(client);
    later = PURSE_DAY_MS;
    await dayOnTheBooks();
    expect(await entries('roster')).toBe(2);
  }, 30_000);

  it('with no line, a life still starts, and is paid when there is one', async () => {
    const client = await open();
    await workShift(client, PORTER, 1);
    await answered(client);
    line = 'gone';
    startOver(client);
    // He was told of a paid shift before the line went.
    client.work.useWork.setState({ payLeft: { shifts: 1, oddJobs: 4, nextDayInMs: 60_000 } });
    playShift(client, PORTER, 1);
    expect(client.work.useWork.getState().done?.pay).toBe('waiting');
    await new Promise((resolve) => setTimeout(resolve, 100));
    line = 'up';
    await client.earn.resendEarnings();
    expect(await serverGot()).toBe(2 * CARD);
  }, 30_000);

  it('a wage the last raccoon was still owed is not paid into the new one’s pocket', async () => {
    await server.stop();
    await serve(false);
    const client = await open();
    line = 'gone';
    client.work.useWork.setState({ payLeft: 'device' });
    playShift(client, PORTER, 1);
    startOver(client);
    expect(saved.get('roomate.coin.asks.v1')).toBe('[]');
    line = 'up';
    await new Promise((resolve) => setTimeout(resolve, 100));
    await client.earn.resendEarnings();
    expect(deviceGot(client)).toBe(0);
    expect(client.work.useWork.getState().earnedMinor).toBe(0);
  }, 30_000);
});

describe('when the line goes down', () => {
  beforeEach(() => serve(true));

  it.each(['down', 'drop'] as const)(
    '%s: it waits, says so, and is paid once after a reload',
    async (how) => {
      const client = await open();
      line = how;
      await workShift(client);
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
    await workShift(client);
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
    await workShift(client);
    expect(client.work.useWork.getState().done?.pay).toBe('paid');
    expect(deviceGot(client)).toBe(PLAYED);
    expect(saved.has('roomate.purse.guest.v1')).toBe(false);
  }, 30_000);
});
