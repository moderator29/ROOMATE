/**
 * Every message a client can send, sent wrong.
 *
 * The room wires each message through one gate that counts it, parses it
 * with zod and hands the handler only the parsed value. This proves three
 * things about that: there is no other way in, no name in the protocol is
 * left unanswered, and a hostile client that sends every message with every
 * kind of nonsense changes nothing in the room and takes nobody down.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { matchMaker } from '@colyseus/core';
import { PURSE } from '@roomate/content';
import {
  CLIENT_MESSAGE,
  HOLD_MESSAGE,
  PRESENCE_MESSAGE,
  PURSE_MESSAGE,
  SERVER_MESSAGE,
  SPIN_MESSAGE,
  HOUSEHOLD_MESSAGE,
  DEVICE_MESSAGE,
} from '@roomate/shared';
import { RATE_LIMIT } from './budget.js';
import { HouseRoom } from './HouseRoom.js';
import {
  holdsSeenBy,
  openFlat,
  playersSeenBy,
  received,
  settle,
  startServer,
  until,
  walkIn,
  type TestServer,
} from './testFlat.js';

/** Every name a client may send, from the three places the protocol keeps them. */
const CLIENT_NAMES: readonly string[] = [
  ...Object.values(CLIENT_MESSAGE),
  PRESENCE_MESSAGE.pose,
  PRESENCE_MESSAGE.coinSend,
  HOLD_MESSAGE.claim,
  HOLD_MESSAGE.release,
  PURSE_MESSAGE.ask,
  PURSE_MESSAGE.intent,
  PURSE_MESSAGE.claimLocal,
  PURSE_MESSAGE.wear,
  PURSE_MESSAGE.takeOff,
  SPIN_MESSAGE.state,
  SPIN_MESSAGE.begin,
  SPIN_MESSAGE.reveal,
  HOUSEHOLD_MESSAGE.jarPay,
  HOUSEHOLD_MESSAGE.homeJoin,
  HOUSEHOLD_MESSAGE.homeLeave,
  HOUSEHOLD_MESSAGE.homeRemove,
  DEVICE_MESSAGE.set,
];

class OpenHouse extends HouseRoom {
  get wired(): ReadonlySet<string> {
    return this.wiredMessages;
  }
}

let test: TestServer;

beforeAll(async () => {
  test = await startServer(OpenHouse);
});

afterAll(async () => {
  await test.stop();
});

describe('the gate', () => {
  it('is the only place a room listens for a client', () => {
    const source = readFileSync(fileURLToPath(new URL('./HouseRoom.ts', import.meta.url)), 'utf8');
    const listens = source.match(/\.onMessage\(/g) ?? [];
    // One call, inside `#gate`. A second is a handler that skipped the gate.
    expect(listens).toHaveLength(1);
    const place = readFileSync(fileURLToPath(new URL('./PlaceRoom.ts', import.meta.url)), 'utf8');
    expect(place.includes('.onMessage(')).toBe(false);
  });

  it('answers every name in the protocol, and nothing that is not in it', async () => {
    const flat = await openFlat();
    const room = matchMaker.getLocalRoomById(flat.roomId) as unknown as OpenHouse;
    expect([...room.wired].sort()).toEqual([...CLIENT_NAMES].sort());
    await room.disconnect();
  });
});

/** Things that are not what any message should carry. */
const NONSENSE: readonly unknown[] = [
  undefined,
  null,
  0,
  -1,
  Number.MAX_SAFE_INTEGER,
  '',
  'x'.repeat(3000),
  [],
  [1, 2, 3],
  {},
  { __proto__: { admin: true } },
  { constructor: { prototype: { admin: true } } },
  { x: 'NaN', z: {}, seq: -5, run: 'yes' },
  { x: 1e308, z: -1e308, seq: 1.5, facing: 1e9, speed: -1 },
  { to: '', giftId: 'everything', amountMinor: -100, coinsMinor: 999_999_999 },
  { requestId: '../../x', kindId: '<script>', eventId: 'x'.repeat(200), count: 1e9 },
  { objectId: 'chair-1', verb: 'own', seat: 99, requestId: 'r' },
  { objectId: 'CHAIR 1; drop', verb: 'sit', requestId: 'r', by: 'someone-else' },
  { text: 12, to: 34, ref: {}, group: [], name: null, invite: 'everyone' },
  { clipId: 'c', index: -1, data: 'not bytes', bytes: 1e12, chunks: 1e9 },
];

describe('a hostile client', () => {
  it('changes nothing with any message sent as nonsense, and takes nobody down', async () => {
    const flat = await openFlat();
    const victim = await walkIn(test.endpoint, flat, 'Ada', { x: 6.4, z: 1.9 });
    await until('the state arrives', () => {
      return playersSeenBy(victim)[victim.room.sessionId] !== undefined;
    });
    const before = playersSeenBy(victim)[victim.room.sessionId];

    // A fresh attacker per message name, paced under the allowance, so what
    // is tested is the parsing and not the flood rule.
    for (const name of CLIENT_NAMES) {
      const attacker = await walkIn(test.endpoint, flat, 'Mal', { x: 3, z: 3 });
      for (const payload of NONSENSE) attacker.room.send(name, payload);
      await settle(60);
      await attacker.room.leave();
    }
    await settle(300);

    const after = playersSeenBy(victim);
    expect(Object.keys(after)).toEqual([victim.room.sessionId]);
    expect(after[victim.room.sessionId]).toEqual(before);
    expect(after[victim.room.sessionId]?.coinsMinor).toBe(PURSE.start);
    expect(holdsSeenBy(victim)).toEqual({});
    // Nothing a stranger sent was carried to the player who was only standing there.
    const carried = victim.got.filter(
      (entry) =>
        entry.name !== SERVER_MESSAGE.simEvents && entry.name !== SERVER_MESSAGE.comedyStage,
    );
    expect(carried).toEqual([]);
    // The room is still a room: the victim's own message is answered.
    victim.room.send(CLIENT_MESSAGE.ping, { t: 1 });
    await until('a pong', () => received(victim, SERVER_MESSAGE.pong).length === 1);
    await victim.room.leave();
  }, 60_000);

  it('cannot name another player as the one acting', async () => {
    const flat = await openFlat();
    const a = await walkIn(test.endpoint, flat, 'Ada', { x: 6.4, z: 1.9 });
    const mal = await walkIn(test.endpoint, flat, 'Mal', { x: 6.4, z: 1.9 });
    // `by`, `from` and `sessionId` are not fields of any intent: the schema
    // is strict for a claim, so the whole message is refused.
    mal.room.send(HOLD_MESSAGE.claim, {
      requestId: 'r1',
      objectId: 'chair-1',
      verb: 'sit',
      by: a.room.sessionId,
    });
    mal.room.send(HOLD_MESSAGE.release, { objectId: 'chair-1', by: a.room.sessionId });
    await settle(300);
    expect(holdsSeenBy(a)).toEqual({});
    await Promise.all([a.room.leave(), mal.room.leave()]);
  });

  it('is disconnected for a message the protocol does not have', async () => {
    const flat = await openFlat();
    const a = await walkIn(test.endpoint, flat, 'Ada', { x: 6.4, z: 1.9 });
    const mal = await walkIn(test.endpoint, flat, 'Mal', { x: 3, z: 3 });
    mal.room.reconnection.enabled = false;
    let left = false;
    mal.room.onLeave(() => {
      left = true;
    });
    mal.room.send('grantCoins', { amountMinor: 1_000_000 });
    await until('the socket is closed', () => left);
    await until('the row goes', () => Object.keys(playersSeenBy(a)).length === 1, 8000);
    expect(playersSeenBy(a)[a.room.sessionId]?.coinsMinor).toBe(PURSE.start);
    await a.room.leave();
  }, 15_000);

  it('is cut off by the transport for a frame over 4 KB', async () => {
    const flat = await openFlat();
    const mal = await walkIn(test.endpoint, flat, 'Mal', { x: 3, z: 3 });
    mal.room.reconnection.enabled = false;
    let left = false;
    mal.room.onLeave(() => {
      left = true;
    });
    mal.room.send(CLIENT_MESSAGE.chat, { text: 'x'.repeat(5000) });
    await until('the socket is closed', () => left);
    const room = matchMaker.getLocalRoomById(flat.roomId);
    await room.disconnect();
  });

  it('is dropped past its allowance and shown the door if it keeps on', async () => {
    const flat = await openFlat();
    const a = await walkIn(test.endpoint, flat, 'Ada', { x: 6.4, z: 1.9 });
    const mal = await walkIn(test.endpoint, flat, 'Mal', { x: 3, z: 3 });
    mal.room.reconnection.enabled = false;
    let code = 0;
    mal.room.onLeave((why) => {
      code = why;
    });
    // One window of flood: the allowance answers, the rest are dropped.
    for (let i = 0; i < RATE_LIMIT.maxMessages * 3; i += 1) {
      mal.room.send(CLIENT_MESSAGE.ping, { t: i });
    }
    await settle(400);
    expect(received(mal, SERVER_MESSAGE.pong).length).toBeLessThanOrEqual(RATE_LIMIT.maxMessages);
    // Window after window of it: out, with the code the client explains.
    for (let window = 0; window < 8 && code === 0; window += 1) {
      for (let i = 0; i < RATE_LIMIT.maxMessages * 3; i += 1) {
        mal.room.send(CLIENT_MESSAGE.ping, { t: i });
      }
      await settle(RATE_LIMIT.windowMs + 100);
    }
    expect(code).toBe(4290);
    // The player who did nothing is still there and still answered.
    a.room.send(CLIENT_MESSAGE.ping, { t: 1 });
    await until('a pong for the bystander', () => received(a, SERVER_MESSAGE.pong).length === 1);
    await a.room.leave();
  }, 30_000);
});
