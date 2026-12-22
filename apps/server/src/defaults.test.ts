/**
 * The server with nothing set.
 *
 * A real server process started with an empty environment: no purse
 * storage, no switch, no Redis, no keys. It must start, serve `/health`,
 * and have every switch off, which is proved twice: by what it says of
 * itself, and by what it does when asked for the things a switch would
 * change. The only variable it is given is the port, so the test does not
 * fight a developer's own server for 2567.
 */

import { spawn, type ChildProcess } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from '@colyseus/sdk';
import { PURSE } from '@roomate/content';
import { PRESENCE_MESSAGE, PURSE_ROUTES, purseGuestSchema } from '@roomate/shared';
import { freePort } from './rooms/freePort.js';

const SERVER_DIR = fileURLToPath(new URL('..', import.meta.url));

let child: ChildProcess;
let url = '';
let said = '';

async function until(what: string, check: () => boolean | Promise<boolean>, ms = 40_000) {
  const end = Date.now() + ms;
  while (!(await check())) {
    if (Date.now() > end) throw new Error(`never happened: ${what}\n${said}`);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

async function health(): Promise<Record<string, unknown> | null> {
  try {
    return (await (await fetch(`${url}/health`)).json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

beforeAll(async () => {
  const port = await freePort();
  url = `http://localhost:${String(port)}`;
  child = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
    cwd: SERVER_DIR,
    // Nothing of the developer's or the CI's environment: what the program
    // needs to be found and run, and the port.
    env: { PATH: process.env['PATH'] ?? '', PORT: String(port) },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  child.stderr?.on('data', (chunk: Buffer) => {
    said = (said + chunk.toString('utf8')).slice(-2000);
  });
  await until('the server answers', async () => (await health()) !== null);
}, 60_000);

afterAll(() => {
  child.kill('SIGKILL');
});

describe('a server started with nothing set', () => {
  it('serves /health and says every switch is off', async () => {
    const answer = await health();
    expect(answer).toMatchObject({
      ok: true,
      rooms: 0,
      places: 0,
      players: 0,
      draining: false,
      here: { rooms: 0, players: 0 },
      homes: ['flat-3b'],
      switches: {
        purses: 'memory',
        claimOpen: false,
        serverChores: false,
        serverHousehold: false,
        serverCoins: false,
        shared: false,
        flatmates: false,
        devices: false,
        sendCoin: false,
      },
    });
  });

  it('behaves as switched off: the device is paid for a chore and a day, and no claim is taken', async () => {
    const guest = purseGuestSchema.parse(
      await (await fetch(`${url}${PURSE_ROUTES.guest}`, { method: 'POST' })).json(),
    );
    const post = async (route: string, body: unknown): Promise<Record<string, unknown>> =>
      (await (
        await fetch(`${url}${route}`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Guest ${guest.playerId}.${guest.secret}`,
          },
          body: JSON.stringify(body),
        })
      ).json()) as Record<string, unknown>;

    // PURSE_SERVER_CHORES off: the device's own ask for a chore wage is paid.
    expect(
      await post(PURSE_ROUTES.intents, {
        intentId: 'defaults-chore-1',
        kind: 'earn',
        what: { type: 'chore', id: 'dishes' },
      }),
    ).toMatchObject({ ok: true, balanceMinor: PURSE.start + PURSE.choreWage });
    // PURSE_SERVER_HOUSEHOLD off: so is its ask for the day bonus.
    expect(
      await post(PURSE_ROUTES.intents, {
        intentId: 'defaults-day-1',
        kind: 'earn',
        what: { type: 'day-bonus', id: 'day-1' },
      }),
    ).toMatchObject({ ok: true });
    // PURSE_CLAIM_OPEN off: a browser's old save is not taken.
    expect(
      await post(PURSE_ROUTES.claimLocal, {
        intentId: 'defaults-claim-1',
        statedMinor: 999_999,
        owned: [],
      }),
    ).toMatchObject({ ok: false, code: 'not-open' });
  });

  it('opens the present flat for a home it does not serve, and says so', async () => {
    const open = async (body?: unknown): Promise<Record<string, unknown>> =>
      (await (
        await fetch(`${url}/rooms`, {
          method: 'POST',
          ...(body === undefined
            ? {}
            : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
        })
      ).json()) as Record<string, unknown>;

    const unserved = await open({ home: 'a-house-in-the-clouds' });
    expect(unserved).toMatchObject({ home: 'flat-3b', why: 'not-served' });
    const looked = (await (await fetch(`${url}/rooms/${String(unserved['code'])}`)).json()) as {
      home?: string;
    };
    expect(looked.home).toBe('flat-3b');
    // An older client names none; anything that is not a name is nobody's home.
    for (const plain of [await open(), await open({ home: '../../etc' }), await open([])]) {
      expect(plain).toMatchObject({ home: 'flat-3b' });
      expect(plain).not.toHaveProperty('why');
    }
  });

  it('opens a flat whose household is the room’s own notes: not live, not saved, nobody living there', async () => {
    const made = (await (await fetch(`${url}/rooms`, { method: 'POST' })).json()) as {
      code: string;
      roomId: string;
    };
    const room = await new Client(url).joinById(made.roomId, {
      code: made.code,
      name: 'Ada',
      characterId: 'boss',
    });
    room.onMessage('*', () => undefined);
    interface Household {
      live: boolean;
      saved: boolean;
      jarMinor: number;
      members: { length: number };
    }
    const seen = (): Household | undefined =>
      (room.state as { household?: Household } | undefined)?.household;
    await until('the household is read', () => (seen()?.jarMinor ?? 0) > 0);
    expect(seen()?.live).toBe(false);
    expect(seen()?.saved).toBe(false);
    expect(seen()?.members.length).toBe(0);
    // PURSE_SEND_COIN off: a send is refused before the room asks who it is for.
    const answers: unknown[] = [];
    room.onMessage(PRESENCE_MESSAGE.coinResult, (answer: unknown) => answers.push(answer));
    room.send(PRESENCE_MESSAGE.coinSend, {
      requestId: 'defaults-send-1',
      to: 'nobody-here',
      amountMinor: 100,
    });
    await until('the send is answered', () => answers.length === 1);
    expect(answers[0]).toEqual({ ok: false, requestId: 'defaults-send-1', code: 'unavailable' });
    // ROOM_SERVER_FLATMATES off: the room runs no flatmates; each device runs its own.
    const state = room.state as {
      flatmatesLive?: boolean;
      choresLive?: boolean;
      flatmates?: { size: number };
      devicesLive?: boolean;
      devices?: { size: number };
    };
    // PURSE_SERVER_CHORES off: the room says the device pays.
    expect(state.choresLive).toBe(false);
    // ROOM_SERVER_DEVICES off: the room keeps no device's setting.
    expect(state.devicesLive).toBe(false);
    expect(state.devices?.size).toBe(0);
    expect(state.flatmatesLive).toBe(false);
    expect(state.flatmates?.size).toBe(0);
    await room.leave();
  });
});
