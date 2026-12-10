/**
 * Shared places, through a real server.
 *
 * A real Colyseus server on a real port and real clients on the SDK the game
 * ships. What it proves: players in the same place meet without a code, a
 * place is scoped to itself, a flat cannot be entered as a place, a pose is
 * believed only as far as it could be true, a dropped player comes back to
 * where they were, and sending Coin is decided by the server — with the
 * money itself moved by a fake Supabase that records what it was asked.
 */

import { createServer } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { Client, type Room } from '@colyseus/sdk';
import { HOME_UNIT, MULTIPLAYER, SEED_DISTRICT, GROCER } from '@roomate/content';
import {
  PLACE_ROOM,
  PRESENCE_MESSAGE,
  coinReceivedSchema,
  coinResultSchema,
  type CoinReceived,
  type CoinResult,
} from '@roomate/shared';
import { PlaceRoom } from './PlaceRoom.js';
import { CoinDesk, type Fetcher } from './coin.js';

const PORT = 2900 + Math.floor(Math.random() * 200);
const ENDPOINT = `http://localhost:${String(PORT)}`;

const PROFILE_A = '11111111-1111-4111-8111-111111111111';
const PROFILE_B = '22222222-2222-4222-8222-222222222222';
const TOKEN_A = 'token-for-player-a.aaaaaaaaaaaa.bbbb';
const TOKEN_B = 'token-for-player-b.aaaaaaaaaaaa.bbbb';

/** What the fake Supabase was asked to move. */
const moved: { token: string; to: string; amount: number }[] = [];

const fakeSupabase: Fetcher = (url, init) => {
  const auth = (init.headers as Record<string, string>)['Authorization'] ?? '';
  const token = auth.replace('Bearer ', '');
  if (url.endsWith('/auth/v1/user')) {
    if (token === TOKEN_A) return Promise.resolve(Response.json({ id: PROFILE_A }));
    if (token === TOKEN_B) return Promise.resolve(Response.json({ id: PROFILE_B }));
    return Promise.resolve(Response.json({ message: 'bad jwt' }, { status: 401 }));
  }
  const body = JSON.parse(typeof init.body === 'string' ? init.body : '{}') as { to_profile: string; amount_minor: number };
  moved.push({ token, to: body.to_profile, amount: body.amount_minor });
  return Promise.resolve(Response.json(10_000 - body.amount_minor));
};

/** The place room with a Supabase that answers from the table above. */
class TestPlaceRoom extends PlaceRoom {
  protected override coinDesk(): CoinDesk {
    return new CoinDesk({ url: 'https://fake.supabase.co', anonKey: 'anon' }, fakeSupabase);
  }
}

let server: Server;

interface Seen {
  readonly room: Room;
  readonly results: CoinResult[];
  readonly received: CoinReceived[];
}

interface RawPlayer {
  x: number;
  z: number;
  name: string;
  signedIn: boolean;
}
interface RawState {
  area: string;
  players: { forEach: (cb: (player: RawPlayer, key: string) => void) => void };
}

function playersOf(room: Room): Map<string, RawPlayer> {
  const out = new Map<string, RawPlayer>();
  // The schema decodes a moment after the join resolves.
  const state = room.state as Partial<RawState> | undefined;
  state?.players?.forEach((player, key) => out.set(key, player));
  return out;
}

async function stepIn(
  area: string,
  name: string,
  extra: Record<string, unknown> = {},
): Promise<Seen> {
  const client = new Client(ENDPOINT);
  const room = await client.joinOrCreate(PLACE_ROOM, {
    area,
    name,
    characterId: 'boss',
    ...extra,
  });
  const seen: Seen = { room, results: [], received: [] };
  room.onMessage(PRESENCE_MESSAGE.coinResult, (payload: unknown) => {
    seen.results.push(coinResultSchema.parse(payload));
  });
  room.onMessage(PRESENCE_MESSAGE.coinReceived, (payload: unknown) => {
    seen.received.push(coinReceivedSchema.parse(payload));
  });
  room.onMessage('*', () => undefined);
  return seen;
}

async function settle(ms = 250): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function until(check: () => boolean, ms = 3000): Promise<void> {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error('timed out waiting');
    await settle(40);
  }
}

beforeAll(async () => {
  const http = createServer();
  server = new Server({ transport: new WebSocketTransport({ server: http }) });
  server.define(PLACE_ROOM, TestPlaceRoom).filterBy(['area']);
  await server.listen(PORT);
});

afterAll(async () => {
  await server.gracefullyShutdown(false);
});

describe('meeting in a shared place', () => {
  it('puts two players on the same street in the same room, with no code', async () => {
    const a = await stepIn(SEED_DISTRICT, 'Ada');
    const b = await stepIn(SEED_DISTRICT, 'Bo');
    expect(b.room.roomId).toBe(a.room.roomId);
    await until(() => playersOf(a.room).size === 2);
    expect([...playersOf(a.room).values()].map((p) => p.name).sort()).toEqual(['Ada', 'Bo']);
    expect((a.room.state as RawState).area).toBe(SEED_DISTRICT);
    await a.room.leave();
    await b.room.leave();
  });

  it('keeps one place to itself: the grocer is not the street', async () => {
    const street = await stepIn(SEED_DISTRICT, 'Cy');
    const shop = await stepIn(GROCER, 'Di');
    expect(shop.room.roomId).not.toBe(street.room.roomId);
    await settle();
    expect(playersOf(street.room).size).toBe(1);
    expect(playersOf(shop.room).size).toBe(1);
    await street.room.leave();
    await shop.room.leave();
  });

  it('refuses a flat, and a place that does not exist', async () => {
    await expect(stepIn(HOME_UNIT, 'Eve')).rejects.toThrow();
    await expect(stepIn('mainland/nowhere/at-all', 'Eve')).rejects.toThrow();
    await expect(stepIn('../../etc', 'Eve')).rejects.toThrow();
  });

  it('opens a second copy of a place once the first is full', async () => {
    const crowd: Seen[] = [];
    for (let i = 0; i < MULTIPLAYER.placeMaxPlayers + 1; i += 1) {
      crowd.push(await stepIn(GROCER, `P${String(i)}`));
    }
    const rooms = new Set(crowd.map((one) => one.room.roomId));
    expect(rooms.size).toBe(2);
    for (const one of crowd) await one.room.leave();
  });
});

describe('poses', () => {
  it('appears where it walked in, and is pulled back from a teleport', async () => {
    const a = await stepIn(SEED_DISTRICT, 'Fay', { pose: { x: 10, z: 20, facing: 0, speed: 0 } });
    const b = await stepIn(SEED_DISTRICT, 'Gus');
    await until(() => playersOf(b.room).get(a.room.sessionId)?.x === 10);
    expect(playersOf(b.room).get(a.room.sessionId)?.z).toBe(20);

    a.room.send(PRESENCE_MESSAGE.pose, { seq: 1, x: 300, z: 20, facing: 0, speed: 3 });
    await settle(300);
    const x = playersOf(b.room).get(a.room.sessionId)?.x ?? 0;
    expect(x).toBeGreaterThan(10);
    expect(x).toBeLessThan(60);

    // Nonsense is dropped whole, not half-applied.
    a.room.send(PRESENCE_MESSAGE.pose, { seq: 2, x: 'far', z: 0, facing: 0, speed: 0 });
    a.room.send(PRESENCE_MESSAGE.pose, { seq: 3, x: 11, z: 20, facing: 0, speed: 0, teleport: true });
    await settle(300);
    expect(playersOf(b.room).get(a.room.sessionId)?.x).toBe(x);
    await a.room.leave();
    await b.room.leave();
  });
});

describe('reconnecting', () => {
  it('puts a dropped player back where they were, as the same raccoon', async () => {
    const a = await stepIn(SEED_DISTRICT, 'Hal', { pose: { x: -5, z: 7, facing: 1, speed: 0 } });
    const watcher = await stepIn(SEED_DISTRICT, 'Ivy');
    await until(() => playersOf(watcher.room).get(a.room.sessionId)?.x === -5);
    const token = a.room.reconnectionToken;
    const sessionId = a.room.sessionId;

    a.room.reconnection.enabled = false;
    await a.room.leave(false);
    await until(() => playersOf(watcher.room).size === 2);

    const back = await new Client(ENDPOINT).reconnect(token);
    expect(back.sessionId).toBe(sessionId);
    await settle(200);
    const seen = playersOf(watcher.room).get(sessionId);
    expect(seen).toMatchObject({ x: -5, z: 7 });
    expect(playersOf(watcher.room).size).toBe(2);
    await back.leave();
    await watcher.room.leave();
  });
});

describe('sending Coin to the raccoon in front of you', () => {
  it('moves it through send_coin as the sender, and tells the receiver', async () => {
    moved.length = 0;
    const a = await stepIn(SEED_DISTRICT, 'Jo', {
      pose: { x: 0, z: 0, facing: 0, speed: 0 },
      accessToken: TOKEN_A,
    });
    const b = await stepIn(SEED_DISTRICT, 'Kit', {
      pose: { x: 1, z: 0, facing: 0, speed: 0 },
      accessToken: TOKEN_B,
    });
    await until(() => playersOf(a.room).get(b.room.sessionId)?.signedIn === true);

    a.room.send(PRESENCE_MESSAGE.coinSend, {
      requestId: 'send-0001',
      to: b.room.sessionId,
      amountMinor: 700,
      accessToken: TOKEN_A,
    });
    await until(() => a.results.length === 1 && b.received.length === 1);
    expect(a.results[0]).toEqual({
      ok: true,
      requestId: 'send-0001',
      to: b.room.sessionId,
      amountMinor: 700,
      balanceMinor: 9300,
    });
    expect(b.received[0]).toEqual({ from: a.room.sessionId, name: 'Jo', amountMinor: 700 });
    expect(moved).toEqual([{ token: TOKEN_A, to: PROFILE_B, amount: 700 }]);

    // The same request again is the same answer, not a second payment.
    a.room.send(PRESENCE_MESSAGE.coinSend, {
      requestId: 'send-0001',
      to: b.room.sessionId,
      amountMinor: 700,
      accessToken: TOKEN_A,
    });
    await until(() => a.results.length === 2);
    expect(moved).toHaveLength(1);

    // A second, new send inside the cooldown is refused before Supabase.
    a.room.send(PRESENCE_MESSAGE.coinSend, {
      requestId: 'send-0002',
      to: b.room.sessionId,
      amountMinor: 100,
      accessToken: TOKEN_A,
    });
    await until(() => a.results.length === 3);
    expect(a.results[2]).toEqual({ ok: false, requestId: 'send-0002', code: 'too-soon' });
    expect(moved).toHaveLength(1);
    await a.room.leave();
    await b.room.leave();
  });

  it('refuses a guest, a stranger across the street, and a malformed intent', async () => {
    moved.length = 0;
    const a = await stepIn(SEED_DISTRICT, 'Lu', {
      pose: { x: 0, z: 0, facing: 0, speed: 0 },
      accessToken: TOKEN_A,
    });
    const guest = await stepIn(SEED_DISTRICT, 'Mo', { pose: { x: 1, z: 0, facing: 0, speed: 0 } });
    const far = await stepIn(SEED_DISTRICT, 'Ned', {
      pose: { x: 40, z: 0, facing: 0, speed: 0 },
      accessToken: TOKEN_B,
    });
    await until(() => playersOf(a.room).get(far.room.sessionId)?.signedIn === true);

    const send = (requestId: string, to: string): void => {
      a.room.send(PRESENCE_MESSAGE.coinSend, {
        requestId,
        to,
        amountMinor: 100,
        accessToken: TOKEN_A,
      });
    };
    send('guest-0001', guest.room.sessionId);
    await until(() => a.results.length === 1);
    expect(a.results[0]).toMatchObject({ ok: false, code: 'sign-in' });

    // Cooldown is stamped only when Supabase is asked, so this is judged on distance.
    send('far-00001', far.room.sessionId);
    await until(() => a.results.length === 2);
    expect(a.results[1]).toMatchObject({ ok: false, code: 'too-far' });

    // A balance in the intent is not a field the server knows: dropped whole.
    a.room.send(PRESENCE_MESSAGE.coinSend, {
      requestId: 'bad-00001',
      to: far.room.sessionId,
      amountMinor: 100,
      accessToken: TOKEN_A,
      balanceMinor: 1_000_000,
    });
    await settle(300);
    expect(a.results).toHaveLength(2);
    expect(moved).toHaveLength(0);
    for (const one of [a, guest, far]) await one.room.leave();
  });
});
