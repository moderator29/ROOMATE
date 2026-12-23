/**
 * Shared places, through a real server.
 *
 * A real Colyseus server on a real port and real clients on the SDK the game
 * ships. What it proves: players in the same place meet without a code, a
 * place is scoped to itself, a flat cannot be entered as a place, a pose is
 * believed only as far as it could be true, a dropped player comes back to
 * where they were, and sending Coin is decided by the server and moved
 * through the purse, with a fake Supabase that only says who a token is.
 */

import { createServer } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Server, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { Client, type Room } from '@colyseus/sdk';
import {
  COIN_SEND,
  HOLDS,
  HOME_UNIT,
  INTERIORS,
  LIVE_VOICE,
  MULTIPLAYER,
  SEED_DISTRICT,
  GROCER,
} from '@roomate/content';
import {
  CLIENT_MESSAGE,
  HOLD_MESSAGE,
  MAX_HOLD_SEATS,
  PLACE_ROOM,
  PRESENCE_MESSAGE,
  SERVER_MESSAGE,
  claimResultSchema,
  coinReceivedSchema,
  coinResultSchema,
  rtcSignalSchema,
  type ClaimIntent,
  type ClaimResult,
  type CoinReceived,
  type CoinResult,
  type RtcSignal,
} from '@roomate/shared';
import { PlaceRoom } from './PlaceRoom.js';
import { STARTER_PURSE_RULES, seatsOf } from '@roomate/sim';
import { CoinDesk, type Fetcher } from './coin.js';
import { Purse, accountPlayerId } from '../purse/service.js';
import { MemoryPurseStore } from '../purse/store.js';
import { freePort } from './freePort.js';

let PORT = 0;
let ENDPOINT = '';

const PROFILE_A = '11111111-1111-4111-8111-111111111111';
const PROFILE_B = '22222222-2222-4222-8222-222222222222';
const TOKEN_A = 'token-for-player-a.aaaaaaaaaaaa.bbbb';
const TOKEN_B = 'token-for-player-b.aaaaaaaaaaaa.bbbb';

/** A Supabase that says who a token belongs to, and is asked nothing else. */
const fakeSupabase: Fetcher = (url, init) => {
  const auth = (init.headers as Record<string, string>)['Authorization'] ?? '';
  const token = auth.replace('Bearer ', '');
  if (url.endsWith('/auth/v1/user')) {
    if (token === TOKEN_A) return Promise.resolve(Response.json({ id: PROFILE_A }));
    if (token === TOKEN_B) return Promise.resolve(Response.json({ id: PROFILE_B }));
    return Promise.resolve(Response.json({ message: 'bad jwt' }, { status: 401 }));
  }
  // The room moves no money through Supabase any more: any other call is a fault.
  return Promise.resolve(
    Response.json({ message: 'not a call this server makes' }, { status: 500 }),
  );
};

/** The one purse this file's rooms spend, as the routes would see it. */
const purse = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES);
const PURSE_A = accountPlayerId(PROFILE_A);
const PURSE_B = accountPlayerId(PROFILE_B);

async function balance(playerId: string): Promise<number> {
  return (await purse.view(playerId)).balanceMinor;
}

/** How long a dropped player keeps their place here. */
let reconnectSeconds: number = MULTIPLAYER.reconnectSeconds;

/** The place room with a Supabase that answers from the table above. */
class TestPlaceRoom extends PlaceRoom {
  protected override coinDesk(): CoinDesk {
    return new CoinDesk({ url: 'https://fake.supabase.co', anonKey: 'anon' }, fakeSupabase);
  }

  protected override purse(): Purse {
    return purse;
  }

  protected override reconnectSeconds(): number {
    return reconnectSeconds;
  }
}

let server: Server;

interface Seen {
  readonly room: Room;
  readonly results: CoinResult[];
  readonly received: CoinReceived[];
  /** Live voice signalling this player was sent. */
  readonly signals: RtcSignal[];
  /** How many of their pings were answered. */
  readonly pongs: number[];
}

interface RawPlayer {
  x: number;
  z: number;
  name: string;
  signedIn: boolean;
  liveMic: boolean;
  coinsMinor: number;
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

/**
 * Walk into a place.
 *
 * A pose comes as standard because the shipped client always sends one: a
 * shared place has no spawn points of its own, so where you are standing is
 * part of walking in (finding 15). `extra` can replace it; `stepInBlind`
 * below is the one that leaves it out.
 */
async function stepIn(
  area: string,
  name: string,
  extra: Record<string, unknown> = {},
): Promise<Seen> {
  return watch(
    await new Client(ENDPOINT).joinOrCreate(PLACE_ROOM, {
      area,
      name,
      characterId: 'boss',
      pose: { x: 0, z: 0, facing: 0, speed: 0 },
      ...extra,
    }),
  );
}

/** Walk in saying nothing about where you are standing. */
async function stepInBlind(area: string, name: string): Promise<Seen> {
  return watch(
    await new Client(ENDPOINT).joinOrCreate(PLACE_ROOM, { area, name, characterId: 'boss' }),
  );
}

function watch(room: Room): Seen {
  const seen: Seen = { room, results: [], received: [], signals: [], pongs: [] };
  room.onMessage(SERVER_MESSAGE.rtcSignal, (payload: unknown) => {
    seen.signals.push(rtcSignalSchema.parse(payload));
  });
  room.onMessage(SERVER_MESSAGE.pong, () => seen.pongs.push(1));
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
  PORT = await freePort();
  ENDPOINT = `http://localhost:${String(PORT)}`;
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
    a.room.send(PRESENCE_MESSAGE.pose, {
      seq: 3,
      x: 11,
      z: 20,
      facing: 0,
      speed: 0,
      teleport: true,
    });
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
  it("moves it from the sender's purse to the receiver's, once, and tells the receiver", async () => {
    const a = await stepIn(SEED_DISTRICT, 'Jo', {
      pose: { x: 0, z: 0, facing: 0, speed: 0 },
      accessToken: TOKEN_A,
    });
    const b = await stepIn(SEED_DISTRICT, 'Kit', {
      pose: { x: 1, z: 0, facing: 0, speed: 0 },
      accessToken: TOKEN_B,
    });
    await until(() => playersOf(a.room).get(b.room.sessionId)?.signedIn === true);
    const hadA = await balance(PURSE_A);
    const hadB = await balance(PURSE_B);

    // No token in the intent: who is paying is the connection.
    const send = (requestId: string, amountMinor: number): void => {
      a.room.send(PRESENCE_MESSAGE.coinSend, { requestId, to: b.room.sessionId, amountMinor });
    };
    send('send-0001', 700);
    await until(() => a.results.length === 1 && b.received.length === 1);
    expect(a.results[0]).toEqual({
      ok: true,
      requestId: 'send-0001',
      to: b.room.sessionId,
      amountMinor: 700,
      balanceMinor: hadA - 700,
    });
    expect(b.received[0]).toEqual({ from: a.room.sessionId, name: 'Jo', amountMinor: 700 });
    expect(await balance(PURSE_A)).toBe(hadA - 700);
    expect(await balance(PURSE_B)).toBe(hadB + 700);
    // Everybody in the place sees both balances move.
    await until(() => playersOf(b.room).get(a.room.sessionId)?.coinsMinor === hadA - 700);

    // The same request again is the same answer, not a second payment.
    send('send-0001', 700);
    await until(() => a.results.length === 2);
    expect(a.results[1]).toEqual(a.results[0]);
    expect(await balance(PURSE_A)).toBe(hadA - 700);

    // A second, new send inside the cooldown is refused before anything moves.
    send('send-0002', 100);
    await until(() => a.results.length === 3);
    expect(a.results[2]).toEqual({ ok: false, requestId: 'send-0002', code: 'too-soon' });
    expect(await balance(PURSE_B)).toBe(hadB + 700);
    expect(b.received).toHaveLength(1);
    await a.room.leave();
    await b.room.leave();
  });

  it('refuses more than the sender has, and moves nothing', async () => {
    const a = await stepIn(SEED_DISTRICT, 'Jo', { accessToken: TOKEN_A });
    const b = await stepIn(SEED_DISTRICT, 'Kit', {
      pose: { x: 1, z: 0, facing: 0, speed: 0 },
      accessToken: TOKEN_B,
    });
    await until(() => playersOf(a.room).get(b.room.sessionId)?.signedIn === true);
    const hadA = await balance(PURSE_A);
    const hadB = await balance(PURSE_B);
    expect(hadA).toBeLessThan(COIN_SEND.maxMinor);
    a.room.send(PRESENCE_MESSAGE.coinSend, {
      requestId: 'send-short',
      to: b.room.sessionId,
      amountMinor: hadA + 1,
    });
    await until(() => a.results.length === 1);
    expect(a.results[0]).toEqual({ ok: false, requestId: 'send-short', code: 'short' });
    expect(await balance(PURSE_A)).toBe(hadA);
    expect(await balance(PURSE_B)).toBe(hadB);
    expect(b.received).toEqual([]);
    await a.room.leave();
    await b.room.leave();
  });

  it('refuses a player with no purse that lasts, a stranger across the street, and a malformed intent', async () => {
    const hadA = await balance(PURSE_A);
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

    // Cooldown is stamped only when the purse is asked, so this is judged on distance.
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
    expect(await balance(PURSE_A)).toBe(hadA);
    for (const one of [a, guest, far]) await one.room.leave();
  });
});

/** Switch live voice on, the way the client does when the player asks for it. */
function wantsLive(seen: Seen): void {
  seen.room.send(CLIENT_MESSAGE.chatPrefs, { text: true, voice: true, live: true });
}

/**
 * Live voice in a place full of strangers.
 *
 * Audit 2026-12-09, findings 2, 3 and 16. A street holds sixteen players and
 * they can be hundreds of metres apart; the flat's rules alone did not say
 * no to a call across all of it, and the signalling spent the allowance a
 * player needs to play.
 */
describe('live voice on a street', () => {
  it('carries a call only between players near enough to hear each other', async () => {
    const near = await stepIn(SEED_DISTRICT, 'Pat', { pose: { x: 0, z: 0, facing: 0, speed: 0 } });
    const far = await stepIn(SEED_DISTRICT, 'Quin', {
      pose: { x: LIVE_VOICE.callMetres + 20, z: 0, facing: 0, speed: 0 },
    });
    const beside = await stepIn(SEED_DISTRICT, 'Rae', {
      pose: { x: 1.5, z: 0, facing: 0, speed: 0 },
    });
    for (const one of [near, far, beside]) wantsLive(one);
    await until(() => playersOf(near.room).size === 3);
    await settle();

    const offer = (to: Seen): void => {
      near.room.send(CLIENT_MESSAGE.rtcSignal, {
        to: to.room.sessionId,
        kind: 'offer',
        data: 'v=0',
      });
    };
    offer(far);
    offer(beside);
    await settle();

    expect(far.signals).toEqual([]);
    expect(beside.signals).toEqual([{ from: near.room.sessionId, kind: 'offer', data: 'v=0' }]);

    for (const one of [near, far, beside]) await one.room.leave();
  });

  it('hangs the call up when the two walk apart', async () => {
    const stays = await stepIn(SEED_DISTRICT, 'Sam', { pose: { x: 0, z: 0, facing: 0, speed: 0 } });
    const walks = await stepIn(SEED_DISTRICT, 'Tam', { pose: { x: 2, z: 0, facing: 0, speed: 0 } });
    for (const one of [stays, walks]) wantsLive(one);
    await until(() => playersOf(stays.room).size === 2);
    await settle();

    stays.room.send(CLIENT_MESSAGE.rtcSignal, {
      to: walks.room.sessionId,
      kind: 'offer',
      data: 'v=0',
    });
    await until(() => walks.signals.length === 1);

    // Tam walks off up the street, as fast as a pose is believed.
    walks.room.send(PRESENCE_MESSAGE.pose, {
      seq: 1,
      x: LIVE_VOICE.callMetres + 15,
      z: 0,
      facing: 0,
      speed: 4,
    });

    // Both ends are told, because a listener has no reason of its own to let go.
    await until(() => walks.signals.length === 2 && stays.signals.length === 1);
    expect(walks.signals[1]).toEqual({ from: stays.room.sessionId, kind: 'bye', data: '' });
    expect(stays.signals[0]).toEqual({ from: walks.room.sessionId, kind: 'bye', data: '' });

    for (const one of [stays, walks]) await one.room.leave();
  });

  it('carries one offer per pair per cooldown, and still carries the candidates', async () => {
    const one = await stepIn(SEED_DISTRICT, 'Uma', { pose: { x: 0, z: 0, facing: 0, speed: 0 } });
    const two = await stepIn(SEED_DISTRICT, 'Vic', { pose: { x: 1, z: 0, facing: 0, speed: 0 } });
    for (const seen of [one, two]) wantsLive(seen);
    await until(() => playersOf(one.room).size === 2);
    await settle();

    for (let i = 0; i < 6; i += 1) {
      one.room.send(CLIENT_MESSAGE.rtcSignal, {
        to: two.room.sessionId,
        kind: 'offer',
        data: `v=0 ${String(i)}`,
      });
    }
    one.room.send(CLIENT_MESSAGE.rtcSignal, {
      to: two.room.sessionId,
      kind: 'ice',
      data: '{"candidate":"one"}',
    });
    await settle();

    expect(two.signals.filter((signal) => signal.kind === 'offer')).toHaveLength(1);
    expect(two.signals.filter((signal) => signal.kind === 'ice')).toHaveLength(1);

    for (const seen of [one, two]) await seen.room.leave();
  });

  it('keeps a microphone switch off the wire until the cooldown is up', async () => {
    const mic = await stepIn(SEED_DISTRICT, 'Wren', { pose: { x: 0, z: 0, facing: 0, speed: 0 } });
    wantsLive(mic);
    await settle();

    mic.room.send(CLIENT_MESSAGE.liveMic, { on: true });
    await until(() => playersOf(mic.room).get(mic.room.sessionId)?.liveMic === true);
    // Flicked straight back: too soon, so the room is not patched again.
    mic.room.send(CLIENT_MESSAGE.liveMic, { on: false });
    await settle();
    expect(playersOf(mic.room).get(mic.room.sessionId)?.liveMic).toBe(true);

    // Once the cooldown is up it is theirs to switch off again.
    await settle(LIVE_VOICE.micCooldownMs);
    mic.room.send(CLIENT_MESSAGE.liveMic, { on: false });
    await until(() => playersOf(mic.room).get(mic.room.sessionId)?.liveMic === false);

    await mic.room.leave();
  });

  it('spends its own allowance, so a busy call leaves the game playable', async () => {
    const one = await stepIn(SEED_DISTRICT, 'Xan', { pose: { x: 0, z: 0, facing: 0, speed: 0 } });
    const two = await stepIn(SEED_DISTRICT, 'Yaz', { pose: { x: 1, z: 0, facing: 0, speed: 0 } });
    for (const seen of [one, two]) wantsLive(seen);
    await until(() => playersOf(one.room).size === 2);
    await settle();

    // A burst of candidates well past the signalling allowance.
    for (let i = 0; i < LIVE_VOICE.signalsPerSecond * 2 + 10; i += 1) {
      one.room.send(CLIENT_MESSAGE.rtcSignal, {
        to: two.room.sessionId,
        kind: 'ice',
        data: `{"candidate":"${String(i)}"}`,
      });
    }
    // And then an ordinary message, which the room must still answer.
    one.room.send(CLIENT_MESSAGE.ping, { t: 1 });
    await until(() => one.pongs.length === 1);
    expect(one.room.connection.isOpen).toBe(true);

    for (const seen of [one, two]) await seen.room.leave();
  });
});

/**
 * Audit 2026-12-09, finding 11. A player who has narrowed who may reach
 * them, or muted somebody, has said something; Coin does not talk over it.
 */
describe('Coin and the player who is not open to it', () => {
  it('refuses a send to somebody set to Friends, and to somebody who has muted the sender', async () => {
    const hadA = await balance(PURSE_A);
    const sender = await stepIn(SEED_DISTRICT, 'Zed', {
      pose: { x: 0, z: 0, facing: 0, speed: 0 },
      accessToken: TOKEN_A,
    });
    const picky = await stepIn(SEED_DISTRICT, 'Ash', {
      pose: { x: 1, z: 0, facing: 0, speed: 0 },
      accessToken: TOKEN_B,
    });
    await until(() => playersOf(sender.room).get(picky.room.sessionId)?.signedIn === true);

    const send = (requestId: string): void => {
      sender.room.send(PRESENCE_MESSAGE.coinSend, {
        requestId,
        to: picky.room.sessionId,
        amountMinor: 100,
        accessToken: TOKEN_A,
      });
    };

    picky.room.send(CLIENT_MESSAGE.reach, { openTo: 'friends' });
    await settle();
    send('friends-01');
    await until(() => sender.results.length === 1);
    expect(sender.results[0]).toEqual({ ok: false, requestId: 'friends-01', code: 'closed' });

    // Open again, but with the sender muted: still no.
    picky.room.send(CLIENT_MESSAGE.reach, { openTo: 'anyone' });
    picky.room.send(CLIENT_MESSAGE.mute, { about: sender.room.sessionId, on: true });
    await settle();
    send('muted-001');
    await until(() => sender.results.length === 2);
    expect(sender.results[1]).toEqual({ ok: false, requestId: 'muted-001', code: 'closed' });

    // And the other way round: the sender muted them.
    picky.room.send(CLIENT_MESSAGE.mute, { about: sender.room.sessionId, on: false });
    sender.room.send(CLIENT_MESSAGE.mute, { about: picky.room.sessionId, on: true });
    await settle();
    send('muter-001');
    await until(() => sender.results.length === 3);
    expect(sender.results[2]).toEqual({ ok: false, requestId: 'muter-001', code: 'closed' });

    // Nothing moved.
    expect(await balance(PURSE_A)).toBe(hadA);

    for (const one of [sender, picky]) await one.room.leave();
  });
});

/**
 * Audit 2026-12-09, finding 12, now closed at the root. The token used to
 * arrive in the intent and decide who paid. Who pays is now the connection:
 * a token in the intent is not read at all.
 */
describe('Coin and a borrowed token', () => {
  it("pays from the sender's own purse whatever token the intent carries", async () => {
    const sender = await stepIn(SEED_DISTRICT, 'Bea', { accessToken: TOKEN_A });
    const other = await stepIn(SEED_DISTRICT, 'Cai', {
      pose: { x: 1, z: 0, facing: 0, speed: 0 },
      accessToken: TOKEN_B,
    });
    await until(() => playersOf(sender.room).get(other.room.sessionId)?.signedIn === true);
    const hadA = await balance(PURSE_A);
    const hadB = await balance(PURSE_B);

    // Bea walked in as A and offers B's token, hoping B pays B.
    sender.room.send(PRESENCE_MESSAGE.coinSend, {
      requestId: 'borrowed1',
      to: other.room.sessionId,
      amountMinor: 100,
      accessToken: TOKEN_B,
    });
    await until(() => sender.results.length === 1);
    expect(sender.results[0]).toMatchObject({ ok: true, balanceMinor: hadA - 100 });
    expect(await balance(PURSE_A)).toBe(hadA - 100);
    expect(await balance(PURSE_B)).toBe(hadB + 100);

    for (const one of [sender, other]) await one.room.leave();
  });
});

/**
 * Audit 2026-12-09, finding 13. Pocket money is the flat's. A street opened
 * a purse the game would never honour, and a hand-written client could ask
 * it to buy a van.
 */
describe('a shared place has no pocket money in it', () => {
  it('opens no purse, and refuses to buy a vehicle', async () => {
    const one = await stepIn(SEED_DISTRICT, 'Dee', { pose: { x: 0, z: 0, facing: 0, speed: 0 } });
    await until(() => playersOf(one.room).size === 1);
    await settle();
    expect(playersOf(one.room).get(one.room.sessionId)?.coinsMinor).toBe(0);

    const answers: unknown[] = [];
    one.room.onMessage(SERVER_MESSAGE.vehicleBought, (payload: unknown) => answers.push(payload));
    one.room.onMessage(SERVER_MESSAGE.vehicleRefused, (payload: unknown) => answers.push(payload));
    one.room.send(CLIENT_MESSAGE.buyVehicle, { kindId: 'scooter', requestId: 'buy-00001' });
    await settle(400);
    expect(answers).toEqual([]);
    expect(playersOf(one.room).get(one.room.sessionId)?.coinsMinor).toBe(0);

    await one.room.leave();
  });
});

/**
 * Audit 2026-12-09, finding 15. The room's spawn points and obstacles are
 * the flat's; a street is neither of those shapes.
 */
describe('a shared place and the flat’s own geometry', () => {
  it('refuses a joiner who does not say where they are standing', async () => {
    await expect(stepInBlind(SEED_DISTRICT, 'Eli')).rejects.toThrow();
  });

  it('ignores a move intent: a pose is the only thing that moves a raccoon', async () => {
    const walker = await stepIn(SEED_DISTRICT, 'Fen', {
      pose: { x: 6, z: 6, facing: 0, speed: 0 },
    });
    const watcher = await stepIn(SEED_DISTRICT, 'Gil', {
      pose: { x: 7, z: 6, facing: 0, speed: 0 },
    });
    await until(() => playersOf(watcher.room).get(walker.room.sessionId)?.x === 6);

    for (let seq = 1; seq <= 10; seq += 1) {
      walker.room.send(CLIENT_MESSAGE.move, { seq, x: 1, z: 0, run: true });
    }
    await settle(500);
    expect(playersOf(watcher.room).get(walker.room.sessionId)).toMatchObject({ x: 6, z: 6 });

    // The pose still moves them, as far as it could be true.
    walker.room.send(PRESENCE_MESSAGE.pose, { seq: 1, x: 8, z: 6, facing: 0, speed: 2 });
    await until(() => playersOf(watcher.room).get(walker.room.sessionId)?.x === 8);

    for (const one of [walker, watcher]) await one.room.leave();
  });
});

describe('a seat in a public room', () => {
  const LOBBY = Object.entries(INTERIORS).find(([, room]) => room.id === 'tern-house-lobby');
  if (LOBBY === undefined) throw new Error('no lobby');
  const [area, lobby] = LOBBY;
  const bench = lobby.objects.find(({ id }) => id === 'bench-lift-hall');
  if (bench === undefined) throw new Error('no bench');
  const seats = seatsOf(bench);

  /** Asks, and gives back what the server said to it. */
  function askFrom(room: Room): (intent: Omit<ClaimIntent, 'requestId'>) => Promise<ClaimResult> {
    const answers: ClaimResult[] = [];
    let presses = 0;
    room.onMessage(HOLD_MESSAGE.claimResult, (payload: unknown) => {
      answers.push(claimResultSchema.parse(payload));
    });
    return async (intent) => {
      presses += 1;
      const requestId = `press-${String(presses)}`;
      room.send(HOLD_MESSAGE.claim, { requestId, ...intent });
      await until(() => answers.some((answer) => answer.requestId === requestId));
      const answer = answers.find((one) => one.requestId === requestId);
      if (answer === undefined) throw new Error('no answer');
      return answer;
    };
  }

  const near = { pose: { ...(seats[0]?.approach ?? { x: 0, z: 0 }), facing: 0, speed: 0 } };
  const sit = { objectId: bench.id, verb: 'sit' as const };

  it("is one raccoon's, the one he asked for, and everybody sees whose", async () => {
    const a = await stepIn(area, 'Ada', near);
    const b = await stepIn(area, 'Bo', near);
    const [askA, askB] = [askFrom(a.room), askFrom(b.room)];
    expect(await askA({ ...sit, seat: 1 })).toMatchObject({ ok: true, seat: 1, phase: 'settled' });
    expect(await askB({ ...sit, seat: 1 })).toMatchObject({ ok: false, code: 'taken' });
    await settle(300);
    expect(await askB({ ...sit, seat: 0 })).toMatchObject({ ok: true, seat: 0 });
    const seen = (): string[] => {
      const out: string[] = [];
      const { holds } = b.room.state as {
        holds: { forEach: (cb: (hold: { by: string; seat: number }) => void) => void };
      };
      holds.forEach(({ by, seat }) => out.push(`${by}:${String(seat)}`));
      return out.sort();
    };
    const both = [`${a.room.sessionId}:1`, `${b.room.sessionId}:0`].sort();
    await until(() => seen().length === 2);
    expect(seen()).toEqual(both);
    a.room.send(HOLD_MESSAGE.release, {});
    await until(() => seen().length === 1);
    await Promise.all([a.room.leave(), b.room.leave()]);
  });

  it('is counted by the server: no such seat, no such thing, nothing but sitting, nobody far off', async () => {
    const a = await stepIn(area, 'Cy', near);
    const ask = askFrom(a.room);
    expect(await ask({ ...sit, seat: seats.length })).toMatchObject({ code: 'unknown' });
    await settle(300);
    expect(await ask({ objectId: 'throne', verb: 'sit', seat: 0 })).toMatchObject({
      code: 'unknown',
    });
    expect(await ask({ ...sit, verb: 'nap', seat: 0 })).toMatchObject({ code: 'not-that' });
    await a.room.leave();
    const far = await stepIn(area, 'Di', { pose: { x: 90, z: 90, facing: 0, speed: 0 } });
    expect(await askFrom(far.room)({ ...sit, seat: 0 })).toMatchObject({ code: 'too-far' });
    await far.room.leave();
  });

  it('is not sat in from across the room, only promised', async () => {
    const [first] = seats;
    if (first === undefined) throw new Error('no seat');
    const across = { x: first.x + 6, z: first.z, facing: 0, speed: 0 };
    const a = await stepIn(area, 'Ed', { pose: across });
    const ask = askFrom(a.room);
    expect(await ask({ ...sit, seat: 0 })).toMatchObject({ ok: true, phase: 'approach' });
    expect(await ask({ ...sit, seat: 0 })).toMatchObject({ ok: true, phase: 'approach' });
    await a.room.leave();
  });

  it('goes to exactly one of two who ask at the same moment', async () => {
    const a = await stepIn(area, 'Flo', near);
    const b = await stepIn(area, 'Gus', near);
    const both = await Promise.all([a, b].map(({ room }) => askFrom(room)({ ...sit, seat: 0 })));
    expect(both.filter(({ ok }) => ok)).toHaveLength(1);
    await Promise.all([a.room.leave(), b.room.leave()]);
  });

  it('is free again when he leaves the room', async () => {
    const a = await stepIn(area, 'Hal', near);
    const b = await stepIn(area, 'Ida', near);
    const ask = askFrom(b.room);
    expect(await askFrom(a.room)({ ...sit, seat: 0 })).toMatchObject({ ok: true });
    expect(await ask({ ...sit, seat: 0 })).toMatchObject({ code: 'taken' });
    await a.room.leave();
    await settle(300);
    expect(await ask({ ...sit, seat: 0 })).toMatchObject({ ok: true });
    await b.room.leave();
  });

  it('is free again when his tab closes or his connection dies', async () => {
    reconnectSeconds = 1;
    const a = await stepIn(area, 'Jo', near);
    const b = await stepIn(area, 'Kit', near);
    a.room.reconnection.enabled = false;
    const ask = askFrom(b.room);
    expect(await askFrom(a.room)({ ...sit, seat: 0 })).toMatchObject({ ok: true });
    const held = matchMaker
      .getLocalRoomById(a.room.roomId)
      .clients.find(({ sessionId }) => sessionId === a.room.sessionId);
    (held as unknown as { ref: { terminate: () => void } }).ref.terminate();
    await until(() => !playersOf(b.room).has(a.room.sessionId), 6000);
    await settle(300);
    expect(await ask({ ...sit, seat: 0 })).toMatchObject({ ok: true });
    reconnectSeconds = MULTIPLAYER.reconnectSeconds;
    await b.room.leave();
  }, 15_000);

  it('can be asked for by its number on the wire, every seat there is', () => {
    expect(HOLDS.seatsAtMost).toBeLessThanOrEqual(MAX_HOLD_SEATS);
  });
});
