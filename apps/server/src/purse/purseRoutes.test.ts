/**
 * The purse through real HTTP, against a store that survives a restart.
 *
 * `ledger.test.ts` proves the rules. This proves a server uses them and
 * writes them once: many identical presses at the same moment make one
 * entry, many different ones never overdraw, a restarted server still has
 * the balance and the item, and nobody moves a purse that is not theirs.
 */

import { createServer, type Server } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import express from 'express';
import { PURSE, PURSE_SERVER, coins } from '@roomate/content';
import {
  PURSE_ROUTES,
  purseAnswerSchema,
  purseGuestSchema,
  purseViewSchema,
  purseWornAnswerSchema,
  type PurseAnswer,
  type PurseGuest,
  type PurseView,
} from '@roomate/shared';
import { honestClaimCapMinor, type PurseRules } from '@roomate/sim';
import { purseRoutes } from './routes.js';
import { Purse } from './service.js';
import { FilePurseStore, MemoryPurseStore, type PurseStore } from './store.js';
import type { PurseRecord } from './ledger.js';

const RULES: PurseRules = {
  spend: {
    snack: (ask) => ({ ok: true, amountMinor: coins(10) * ask.count, label: 'Snack' }),
  },
  earn: {
    chore: () => ({ ok: true, amountMinor: coins(45), label: 'Chore' }),
  },
};

const PROFILE = '11111111-1111-4111-8111-111111111111';
const TOKEN = 'token-for-a-signed-in-player.aaaaaaaa.bbbb';

interface Running {
  readonly url: string;
  readonly stop: () => Promise<void>;
}

/** A server with the purse routes and nothing else, on a free port. */
async function start(
  store: PurseStore,
  origin: (o: string | undefined) => boolean = () => true,
  guestsPerAddressPerHour?: number,
) {
  const app = express();
  app.use(express.json({ limit: '8kb' }));
  app.use(
    purseRoutes({
      purse: new Purse(store, RULES, Date.now, { claimOpen: true }),
      whoIs: (token) => Promise.resolve(token === TOKEN ? PROFILE : null),
      writeAllowed: origin,
      ...(guestsPerAddressPerHour === undefined ? {} : { guestsPerAddressPerHour }),
    }),
  );
  const server: Server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const port = (server.address() as AddressInfo).port;
  const running: Running = {
    url: `http://localhost:${String(port)}`,
    stop: () => new Promise((resolve) => server.close(() => resolve())),
  };
  return running;
}

async function call(
  running: Running,
  method: 'GET' | 'POST',
  path: string,
  auth: string | null,
  body?: unknown,
): Promise<{ status: number; json: unknown }> {
  const response = await fetch(`${running.url}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(auth === null ? {} : { authorization: auth }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: response.status, json: await response.json() };
}

async function guest(running: Running): Promise<{ guest: PurseGuest; auth: string }> {
  const made = await call(running, 'POST', PURSE_ROUTES.guest, null);
  const parsed = purseGuestSchema.parse(made.json);
  return { guest: parsed, auth: `Guest ${parsed.playerId}.${parsed.secret}` };
}

async function intent(running: Running, auth: string, body: unknown): Promise<PurseAnswer> {
  const done = await call(running, 'POST', PURSE_ROUTES.intents, auth, body);
  expect(done.status).toBe(200);
  return purseAnswerSchema.parse(done.json);
}

async function view(running: Running, auth: string): Promise<PurseView> {
  const done = await call(running, 'GET', PURSE_ROUTES.view, auth);
  expect(done.status).toBe(200);
  return purseViewSchema.parse(done.json);
}

const snack = (intentId: string, count = 1) => ({
  intentId,
  kind: 'spend',
  what: { type: 'snack', id: 'crisps', count },
});

let dir = '';
let running: Running;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'roomate-purse-'));
  running = await start(new FilePurseStore(dir), undefined, 1000);
});

afterAll(async () => {
  await running.stop();
  await rm(dir, { recursive: true, force: true });
});

describe('who is asking', () => {
  it('opens a guest purse with the starting balance and a secret only they hold', async () => {
    const { guest: made, auth } = await guest(running);
    expect(made.playerId).toMatch(/^g_/);
    const seen = await view(running, auth);
    expect(seen).toMatchObject({ playerId: made.playerId, balanceMinor: PURSE.start });
    expect(seen.entries).toHaveLength(1);
  });

  it('refuses no identity, a wrong secret, an unknown guest and a bad token', async () => {
    const { guest: made } = await guest(running);
    const wrong = [
      null,
      'Guest',
      `Guest ${made.playerId}.${'x'.repeat(43)}`,
      `Guest g_${'a'.repeat(22)}.${made.secret}`,
      'Bearer not-the-right-token.aaaaaaaa.bbbb',
      `Basic ${made.playerId}`,
    ];
    for (const auth of wrong) {
      expect((await call(running, 'GET', PURSE_ROUTES.view, auth)).status).toBe(401);
      const spent = await call(running, 'POST', PURSE_ROUTES.intents, auth, snack('press-0001'));
      expect(spent.status).toBe(401);
    }
  });

  it('gives a signed-in player a purse of their own, keyed by who Supabase says they are', async () => {
    const seen = await view(running, `Bearer ${TOKEN}`);
    expect(seen.playerId).toBe(`u_${PROFILE}`);
    expect(seen.balanceMinor).toBe(PURSE.start);
  });

  it('never reads whose purse it is from the body', async () => {
    const victim = await guest(running);
    const mal = await guest(running);
    // Fields the schema does not know make the whole request invalid.
    for (const extra of [
      { playerId: victim.guest.playerId },
      { amountMinor: -100_000 },
      { balanceMinor: 99_999_999 },
    ]) {
      const done = await call(running, 'POST', PURSE_ROUTES.intents, mal.auth, {
        ...snack('press-0001'),
        ...extra,
      });
      expect(done.status).toBe(400);
    }
    const priced = await call(running, 'POST', PURSE_ROUTES.intents, mal.auth, {
      intentId: 'press-0002',
      kind: 'spend',
      what: { type: 'snack', id: 'crisps', priceMinor: 1 },
    });
    expect(priced.status).toBe(400);
    expect((await view(running, victim.auth)).balanceMinor).toBe(PURSE.start);
    expect((await view(running, mal.auth)).balanceMinor).toBe(PURSE.start);
  });
});

describe('one press, one entry', () => {
  it('makes one entry of twenty identical presses sent at the same moment', async () => {
    const { auth } = await guest(running);
    const answers = await Promise.all(
      Array.from({ length: 20 }, () => intent(running, auth, snack('press-same-0001'))),
    );
    expect(answers.every((answer) => answer.ok)).toBe(true);
    expect(answers.filter((answer) => answer.ok && !answer.replayed)).toHaveLength(1);
    const seen = await view(running, auth);
    expect(seen.balanceMinor).toBe(PURSE.start - coins(10));
    expect(seen.entries.filter((entry) => entry.intentId === 'press-same-0001')).toHaveLength(1);
  });

  it('never overdraws, however many different presses race', async () => {
    const { auth } = await guest(running);
    // 320 Coin, and twenty-four presses of 20 Coin each: sixteen can be afforded.
    const answers = await Promise.all(
      Array.from({ length: 24 }, (_, i) =>
        intent(running, auth, snack(`press-race-${String(1000 + i)}`, 2)),
      ),
    );
    const bought = answers.filter((answer) => answer.ok).length;
    const short = answers.filter((answer) => !answer.ok && answer.code === 'short').length;
    expect(bought).toBe(16);
    expect(short).toBe(8);
    const seen = await view(running, auth);
    expect(seen.balanceMinor).toBe(0);
    expect(seen.entriesTotal).toBe(17);
  });
});

describe('a restart', () => {
  it('loses nothing: the balance, the item and the answer to an old press are still there', async () => {
    const { auth } = await guest(running);
    const noodles = {
      intentId: 'press-keep-0001',
      kind: 'spend',
      what: { type: 'item', id: 'instant-noodles', count: 3 },
    };
    const first = await intent(running, auth, noodles);
    expect(first).toMatchObject({ ok: true, replayed: false, receipt: { count: 3 } });
    const paid = first.ok ? -first.entry.amountMinor : 0;
    expect(paid).toBeGreaterThan(0);
    await intent(running, auth, {
      intentId: 'press-keep-0002',
      kind: 'earn',
      what: { type: 'chore', id: 'dishes' },
    });
    const before = await view(running, auth);

    // A new process would be a new store object over the same directory.
    await running.stop();
    running = await start(new FilePurseStore(dir), undefined, 1000);

    const after = await view(running, auth);
    expect(after).toEqual(before);
    expect(after.balanceMinor).toBe(PURSE.start - paid + coins(45));
    expect(after.owned).toEqual({ 'instant-noodles': 3 });
    expect(after.lines).toMatchObject([{ itemId: 'instant-noodles', count: 3 }]);
    // The press that was answered before the restart is still answered, not bought again.
    const again = await intent(running, auth, noodles);
    expect(again).toMatchObject({ ok: true, replayed: true, receipt: { count: 3 } });
    expect((await view(running, auth)).balanceMinor).toBe(before.balanceMinor);
  });
});

describe('the one-time claim', () => {
  it('is granted once, capped, and refused the second time', async () => {
    const { auth } = await guest(running);
    const claim = (intentId: string, statedMinor: number) =>
      call(running, 'POST', PURSE_ROUTES.claimLocal, auth, { intentId, statedMinor });
    const first = purseAnswerSchema.parse((await claim('claim-0001', coins(1_000_000))).json);
    expect(first).toMatchObject({ ok: true, balanceMinor: honestClaimCapMinor() });
    const second = purseAnswerSchema.parse((await claim('claim-0002', coins(1_000_000))).json);
    expect(second).toMatchObject({ ok: false, code: 'claimed' });
    const seen = await view(running, auth);
    expect(seen.claimedLocal).toBe(true);
    expect(seen.balanceMinor).toBe(honestClaimCapMinor());
    expect((await claim('claim-0003', -5)).status).toBe(400);
  });
});

describe('wearing over HTTP', () => {
  it('wears what is owned, shows it in the view, and refuses what is not owned', async () => {
    const { auth } = await guest(running);
    const post = (path: string, body: unknown) => call(running, 'POST', path, auth, body);
    const notOwned = await post(PURSE_ROUTES.wear, { intentId: 'wear-0001', itemId: 'flat-cap' });
    expect(purseWornAnswerSchema.parse(notOwned.json)).toMatchObject({
      ok: false,
      code: 'not-owned',
    });
    // A cap is not on sale yet, so it arrives the way a wardrobe does: with the old save.
    await post(PURSE_ROUTES.claimLocal, {
      intentId: 'claim-0001',
      statedMinor: PURSE.start,
      owned: [{ itemId: 'flat-cap', count: 1 }],
    });
    const worn = await post(PURSE_ROUTES.wear, { intentId: 'wear-0002', itemId: 'flat-cap' });
    expect(purseWornAnswerSchema.parse(worn.json)).toEqual({
      ok: true,
      worn: { head: 'flat-cap' },
    });
    expect((await view(running, auth)).worn).toEqual({ head: 'flat-cap' });
    const off = await post(PURSE_ROUTES.takeOff, { intentId: 'wear-0003', slot: 'head' });
    expect(purseWornAnswerSchema.parse(off.json)).toEqual({ ok: true, worn: {} });
    expect((await post(PURSE_ROUTES.takeOff, { intentId: 'wear-0004', slot: 'tail' })).status).toBe(
      400,
    );
  });
});

describe('limits', () => {
  it('refuses a write from a page it does not know', async () => {
    const strict = await start(new MemoryPurseStore(), (origin) => origin === 'https://ok.example');
    const refused = await fetch(`${strict.url}${PURSE_ROUTES.guest}`, {
      method: 'POST',
      headers: { origin: 'https://evil.example' },
    });
    expect(refused.status).toBe(403);
    const allowed = await fetch(`${strict.url}${PURSE_ROUTES.guest}`, {
      method: 'POST',
      headers: { origin: 'https://ok.example' },
    });
    expect(allowed.status).toBe(200);
    await strict.stop();
  });

  it('stops one address opening purse after purse, and one player hammering', async () => {
    const fresh = await start(new MemoryPurseStore());
    const statuses: number[] = [];
    for (let i = 0; i < PURSE_SERVER.guestsPerAddressPerHour + 2; i += 1) {
      statuses.push((await call(fresh, 'POST', PURSE_ROUTES.guest, null)).status);
    }
    expect(statuses.filter((status) => status === 200)).toHaveLength(
      PURSE_SERVER.guestsPerAddressPerHour,
    );
    expect(statuses.at(-1)).toBe(429);
    await fresh.stop();

    const other = await start(new MemoryPurseStore());
    const { auth } = await guest(other);
    const hammer = await Promise.all(
      Array.from({ length: PURSE_SERVER.requestsPerTenSeconds + 10 }, () =>
        call(other, 'GET', PURSE_ROUTES.view, auth),
      ),
    );
    expect(hammer.filter((done) => done.status === 429).length).toBeGreaterThanOrEqual(10);
    await other.stop();
  });
});

describe('two processes over one directory of files', () => {
  it('never overdraw and never lose a write, with each process racing the other', async () => {
    // Two store objects over one directory know nothing of each other's
    // queues, which is what two processes are. Only the lock file is shared.
    const shared = await mkdtemp(join(tmpdir(), 'roomate-purse-two-'));
    const one = new Purse(new FilePurseStore(shared), RULES);
    const two = new Purse(new FilePurseStore(shared), RULES);
    const { playerId } = await one.openGuest();
    const press = (purse: Purse, i: number) =>
      purse.intent(playerId, {
        intentId: `press-two-${String(1000 + i)}`,
        kind: 'spend',
        what: { type: 'snack', id: 'crisps', count: 2 },
      });
    // 320 Coin and thirty presses of 20 Coin: sixteen can be afforded.
    const answers = await Promise.all(
      Array.from({ length: 30 }, (_, i) => press(i % 2 === 0 ? one : two, i)),
    );
    expect(answers.filter((answer) => answer.ok)).toHaveLength(16);
    expect(answers.filter((answer) => !answer.ok && answer.code === 'short')).toHaveLength(14);
    const view = await two.view(playerId);
    expect(view.balanceMinor).toBe(0);
    expect(view.entriesTotal).toBe(17);
    await rm(shared, { recursive: true, force: true });
  });

  it('take turns at one purse, so no write is ever lost to the other and none has to be tried again', async () => {
    /*
     * The test above failed about one run in three on a loaded machine:
     * each process could lose all five of its tries to the other and answer
     * "busy" for a purse that was never stuck. The file store now holds a
     * player's turn across the read, the decision and the write. This counts
     * the writes that lose, which is what there must be none of; the result
     * no longer depends on how the two happen to be scheduled.
     */
    const shared = await mkdtemp(join(tmpdir(), 'roomate-purse-turns-'));
    let lost = 0;
    class Counting extends FilePurseStore {
      override async write(next: PurseRecord, expected: number | null): Promise<boolean> {
        const written = await super.write(next, expected);
        if (!written) lost += 1;
        return written;
      }
    }
    const one = new Purse(new Counting(shared), RULES);
    const two = new Purse(new Counting(shared), RULES);
    const { playerId } = await one.openGuest();
    const answers = await Promise.all(
      Array.from({ length: 40 }, (_, i) =>
        (i % 2 === 0 ? one : two).intent(playerId, {
          intentId: `press-turn-${String(1000 + i)}`,
          kind: 'spend',
          what: { type: 'snack', id: 'crisps', count: 1 },
        }),
      ),
    );
    expect(lost).toBe(0);
    expect(answers.filter((answer) => answer.ok)).toHaveLength(32);
    expect((await one.view(playerId)).balanceMinor).toBe(0);
    await rm(shared, { recursive: true, force: true });
  });
});

describe('two server processes', () => {
  it('cannot both write from the same read: the loser decides again', async () => {
    /*
     * A store that lets a second writer in between every read and write,
     * which is what two processes over one database look like. The second
     * purse must see the first one's entry rather than overwrite it.
     */
    const shared = new MemoryPurseStore();
    const one = new Purse(shared, RULES);
    const { playerId } = await one.openGuest();
    let interleave = true;
    const racing: PurseStore = {
      read: (id) => shared.read(id),
      write: async (next: PurseRecord, expected) => {
        if (interleave) {
          interleave = false;
          await one.intent(playerId, {
            intentId: 'press-other-process',
            kind: 'spend',
            what: { type: 'snack', id: 'crisps', count: 30 },
          });
        }
        return shared.write(next, expected);
      },
    };
    const two = new Purse(racing, RULES);
    const answer = await two.intent(playerId, {
      intentId: 'press-this-process',
      kind: 'spend',
      what: { type: 'snack', id: 'crisps', count: 30 },
    });
    // 320 Coin cannot pay for two lots of 300: the second is refused, not written over the first.
    expect(answer).toMatchObject({ ok: false, code: 'short', balanceMinor: coins(20) });
    expect((await one.view(playerId)).balanceMinor).toBe(coins(20));
  });
});
