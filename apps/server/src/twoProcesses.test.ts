/**
 * Two real server processes, sharing one matchmaker.
 *
 * Everything else is tested inside one process. This starts two, with a
 * throwaway Redis between them and one directory of purses, and proves the
 * things that only exist with two: a purse written through one process is
 * redrawn in a room on the other, each process counts its own players, a
 * process that dies stops being offered, and a process told to stop tells
 * its players first.
 *
 * It needs a Redis: `TWO_PROCESS_REDIS_URL` names one already running (the
 * CI job's service container, emptied by nobody else), and without that it
 * starts `redis-server` from the machine, and is skipped where there is none.
 */

import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client, type Room } from '@colyseus/sdk';
import { PURSE, buyable } from '@roomate/content';
import {
  PURSE_ROUTES,
  SERVER_MESSAGE,
  closingSchema,
  purseGuestSchema,
  type PurseGuest,
} from '@roomate/shared';
import { freePort } from './rooms/freePort.js';

const GIVEN_REDIS = process.env['TWO_PROCESS_REDIS_URL'] ?? '';
const hasRedis = GIVEN_REDIS !== '' || spawnSync('redis-server', ['--version']).status === 0;
const SERVER_DIR = fileURLToPath(new URL('..', import.meta.url));
const NOODLES = buyable('instant-noodles')?.priceMinor ?? 0;

interface Running {
  readonly url: string;
  readonly child: ChildProcess;
}

const children: ChildProcess[] = [];
let work = '';
let a: Running;
let b: Running;

async function settle(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function until(
  what: string,
  check: () => boolean | Promise<boolean>,
  ms = 15_000,
): Promise<void> {
  const end = Date.now() + ms;
  while (!(await check())) {
    if (Date.now() > end) throw new Error(`never happened: ${what}`);
    await settle(100);
  }
}

interface Health {
  readonly rooms: number;
  readonly players: number;
  readonly here: { rooms: number; players: number };
  readonly draining: boolean;
}

async function health(server: Running): Promise<Health | null> {
  try {
    return (await (await fetch(`${server.url}/health`)).json()) as Health;
  } catch {
    return null;
  }
}

async function startServer(port: number, redisUrl: string): Promise<Running> {
  const child = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
    cwd: SERVER_DIR,
    env: {
      ...process.env,
      PORT: String(port),
      REDIS_URL: redisUrl,
      PUBLIC_ADDRESS: `localhost:${String(port)}`,
      PURSE_DIR: join(work, 'purses'),
      PURSE_SERVER_HOUSEHOLD: '1',
      DRAIN_SECONDS: '2',
      DEAD_PROCESS_CHECK_MS: '1000',
      NODE_ENV: 'development',
    },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  // What it said if it never came up: a server that will not start is the
  // one failure here that the test cannot explain by itself.
  let said = '';
  child.stderr.on('data', (chunk: Buffer) => {
    said = (said + chunk.toString('utf8')).slice(-2000);
  });
  children.push(child);
  const running: Running = { url: `http://localhost:${String(port)}`, child };
  try {
    await until(
      `the server on ${String(port)} answers`,
      async () => (await health(running)) !== null,
      40_000,
    );
  } catch (error) {
    throw new Error(`${error instanceof Error ? error.message : 'no answer'}\n${said}`);
  }
  return running;
}

interface Seen {
  readonly room: Room;
  readonly closing: number[];
  left: boolean;
}

function coinsOf(seen: Seen): number | undefined {
  let coins: number | undefined;
  (
    seen.room.state as {
      players?: { forEach: (cb: (p: { coinsMinor: number }, key: string) => void) => void };
    }
  ).players?.forEach((player, key) => {
    if (key === seen.room.sessionId) coins = player.coinsMinor;
  });
  return coins;
}

async function walkIn(
  via: Running,
  roomId: string,
  code: string,
  guest: PurseGuest,
): Promise<Seen> {
  const room = await new Client(via.url).joinById(roomId, {
    code,
    name: 'Ada',
    characterId: 'boss',
    pose: { x: 6.4, z: 1.9, facing: 0, speed: 0 },
    guest,
  });
  room.reconnection.enabled = false;
  const seen: Seen = { room, closing: [], left: false };
  room.onMessage(SERVER_MESSAGE.closing, (payload: unknown) => {
    seen.closing.push(closingSchema.parse(payload).inSeconds);
  });
  room.onMessage('*', () => undefined);
  room.onLeave(() => {
    seen.left = true;
  });
  return seen;
}

beforeAll(async () => {
  if (!hasRedis) return;
  work = await mkdtemp(join(tmpdir(), 'roomate-two-'));
  let redisUrl = GIVEN_REDIS;
  if (redisUrl === '') {
    const redisPort = await freePort();
    const redis = spawn(
      'redis-server',
      ['--port', String(redisPort), '--save', '', '--appendonly', 'no', '--dir', work],
      { stdio: 'ignore' },
    );
    children.push(redis);
    redisUrl = `redis://localhost:${String(redisPort)}`;
    await settle(700);
  }
  [a, b] = await Promise.all([
    startServer(await freePort(), redisUrl),
    startServer(await freePort(), redisUrl),
  ]);
}, 90_000);

afterAll(async () => {
  for (const child of children) child.kill('SIGKILL');
  if (work !== '') await rm(work, { recursive: true, force: true });
});

describe.skipIf(!hasRedis)('two server processes', () => {
  it('share a purse, keep one home in one room, count their own players, drop a dead process and drain a stopping one', async () => {
    // A guest's purse, opened through the first process.
    const guest = purseGuestSchema.parse(
      await (await fetch(`${a.url}${PURSE_ROUTES.guest}`, { method: 'POST' })).json(),
    );
    const auth = `Guest ${guest.playerId}.${guest.secret}`;

    // Two flats, both asked of the first process. The matchmaker puts one on each.
    const open = async (): Promise<{ code: string; roomId: string }> =>
      (await (await fetch(`${a.url}/rooms`, { method: 'POST' })).json()) as {
        code: string;
        roomId: string;
      };
    const where = async (code: string): Promise<boolean> =>
      ((await (await fetch(`${a.url}/rooms/${code}`)).json()) as { here: boolean }).here;
    // Open flats until there is one on each process, and take one of each.
    let one: { code: string; roomId: string } | undefined;
    let two: { code: string; roomId: string } | undefined;
    for (let i = 0; i < 12 && (one === undefined || two === undefined); i += 1) {
      // Each process learns how full the other is a moment after it changes.
      await settle(400);
      const flat = await open();
      if (await where(flat.code)) one ??= flat;
      else two ??= flat;
    }
    if (one === undefined || two === undefined) {
      throw new Error('the matchmaker put every flat on one process');
    }
    const [ha, hb] = await Promise.all([health(a), health(b)]);
    expect(ha?.here.rooms).toBeGreaterThanOrEqual(1);
    expect(hb?.here.rooms).toBeGreaterThanOrEqual(1);

    // The same player walks into both, through the SECOND process's address.
    const inOne = await walkIn(b, one.roomId, one.code, guest);
    const inTwo = await walkIn(b, two.roomId, two.code, guest);
    await until('both rooms show the purse', () => {
      return coinsOf(inOne) === PURSE.start && coinsOf(inTwo) === PURSE.start;
    });

    // One home, two rooms on two processes: the first room to ask keeps the
    // household, and the other is told it is taken and keeps notes of its own.
    const savedIn = (seen: Seen): boolean | undefined =>
      (seen.room.state as { household?: { saved: boolean } } | undefined)?.household?.saved;
    await until('each room knows whether the home is its own', () => {
      return savedIn(inOne) === true && savedIn(inTwo) === false;
    });
    const homeFile = join(work, 'purses', 'homes', `h_${guest.playerId}.json`);
    const kept = JSON.parse(await readFile(homeFile, 'utf8')) as {
      lease: { by: string } | null;
    };
    expect(kept.lease?.by).toBe(one.roomId);

    // Each process counts the one connection it holds, and the total is two.
    await until('each process counts its own player', async () => {
      const [ha, hb] = await Promise.all([health(a), health(b)]);
      return ha?.here.players === 1 && hb?.here.players === 1;
    });

    // A purchase over HTTP on the first process. One of the two rooms is on the
    // other process, and it is redrawn there too.
    const bought = await fetch(`${a.url}${PURSE_ROUTES.intents}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: auth },
      body: JSON.stringify({
        intentId: 'two-proc-0001',
        kind: 'spend',
        what: { type: 'item', id: 'instant-noodles' },
      }),
    });
    expect(bought.status).toBe(200);
    await until('both rooms, on both processes, show the new balance', () => {
      return coinsOf(inOne) === PURSE.start - NOODLES && coinsOf(inTwo) === PURSE.start - NOODLES;
    });

    // The second process dies without a word.
    b.child.kill('SIGKILL');
    await until('one of the two rooms is gone', () => inOne.left !== inTwo.left, 20_000);
    const dead = inOne.left ? one : two;
    const alive = inOne.left ? two : one;
    const stillIn = inOne.left ? inTwo : inOne;
    // Its flat stops being offered; the other is still there; the purse is untouched.
    await until(
      'the dead flat is no longer found',
      async () => (await fetch(`${a.url}/rooms/${dead.code}`)).status === 404,
      30_000,
    );
    expect((await fetch(`${a.url}/rooms/${alive.code}`)).status).toBe(200);
    const purse = (await (
      await fetch(`${a.url}${PURSE_ROUTES.view}`, { headers: { authorization: auth } })
    ).json()) as { balanceMinor: number };
    expect(purse.balanceMinor).toBe(PURSE.start - NOODLES);

    // The first process is told to stop. It tells its player first, then goes.
    a.child.kill('SIGTERM');
    await until('the player is told', () => stillIn.closing.length === 1);
    expect(stillIn.closing[0]).toBe(2);
    await until('and then let go', () => stillIn.left, 15_000);
    await until('the process has gone', async () => (await health(a)) === null, 15_000);

    // It gave the household back on its way out, so the next room need not wait for the lease.
    const after = JSON.parse(await readFile(homeFile, 'utf8')) as { lease: unknown };
    expect(after.lease).toBeNull();
  }, 120_000);
});
