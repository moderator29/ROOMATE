/**
 * Shared things and dropped connections, through a real flat.
 *
 * A real Colyseus server on a real port and real clients on the SDK the game
 * ships. What it proves: two players cannot hold one chair, everybody sees
 * who holds what (a late joiner too), a hold is let go on release and on
 * leaving, and a player whose socket is killed comes back to the same
 * raccoon, the same purse and the same seat, while one who never comes back
 * frees the seat for somebody else.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HOLD_MESSAGE, CLIENT_MESSAGE, PRESENCE_MESSAGE, claimResultSchema } from '@roomate/shared';
import { HouseRoom } from './HouseRoom.js';
import {
  holdsSeenBy,
  killSocket,
  openFlat,
  playersSeenBy,
  received,
  settle,
  startServer,
  until,
  walkIn,
  type Player,
  type TestServer,
} from './testFlat.js';

/** How long a dropped player keeps their place in this file's flats. */
let reconnectSeconds = 30;

class TestHouse extends HouseRoom {
  protected override sendsCoin(): boolean {
    return true;
  }

  protected override reconnectSeconds(): number {
    return reconnectSeconds;
  }
}

let test: TestServer;

beforeAll(async () => {
  test = await startServer(TestHouse);
});

afterAll(async () => {
  await test.stop();
});

/** Beside chair-1 (6.4, 2.5), and beside the sofa's standing point (4.2, 3.1). */
const AT_CHAIR = { x: 6.4, z: 1.9 };
const AT_SOFA = { x: 4.2, z: 3.1 };

let press = 0;

async function claim(player: Player, objectId: string, verb = 'sit'): Promise<unknown> {
  press += 1;
  const requestId = `press-${String(press)}`;
  player.room.send(HOLD_MESSAGE.claim, { requestId, objectId, verb });
  let answer: unknown;
  await until(`an answer to ${requestId}`, () => {
    answer = received(player, HOLD_MESSAGE.claimResult).find(
      (payload) => claimResultSchema.parse(payload).requestId === requestId,
    );
    return answer !== undefined;
  });
  return answer;
}

describe('one chair, two players', () => {
  it('gives it to the first, refuses the second, and shows everybody who has it', async () => {
    const flat = await openFlat();
    const a = await walkIn(test.endpoint, flat, 'Ada', AT_CHAIR);
    const b = await walkIn(test.endpoint, flat, 'Bo', AT_CHAIR);

    expect(await claim(a, 'chair-1')).toMatchObject({ ok: true, seat: 0, phase: 'settled' });
    expect(await claim(b, 'chair-1')).toMatchObject({
      ok: false,
      code: 'taken',
      by: a.room.sessionId,
    });

    const held = { objectId: 'chair-1', seat: 0, by: a.room.sessionId, verb: 'sit' };
    await until('both see the hold', () =>
      [a, b].every((player) => holdsSeenBy(player)['chair-1']?.by === a.room.sessionId),
    );
    expect(holdsSeenBy(b)['chair-1']).toMatchObject(held);

    // Somebody who walks in afterwards sees the chair is taken without asking.
    const late = await walkIn(test.endpoint, flat, 'Cy', AT_CHAIR);
    await until('the late joiner sees it', () => holdsSeenBy(late)['chair-1'] !== undefined);
    expect(holdsSeenBy(late)['chair-1']).toMatchObject(held);

    // Asking at the same moment: exactly one of two simultaneous claims wins.
    a.room.send(HOLD_MESSAGE.release, {});
    await until('the chair is free', () => holdsSeenBy(b)['chair-1'] === undefined);
    await settle(300);
    const [one, two] = await Promise.all([claim(b, 'chair-1'), claim(late, 'chair-1')]);
    const wins = [one, two].filter((answer) => claimResultSchema.parse(answer).ok);
    expect(wins).toHaveLength(1);

    await Promise.all([a.room.leave(), b.room.leave(), late.room.leave()]);
  });

  it('seats two on the sofa on different cushions and nobody on top of them', async () => {
    const flat = await openFlat();
    const a = await walkIn(test.endpoint, flat, 'Ada', AT_SOFA);
    const b = await walkIn(test.endpoint, flat, 'Bo', AT_SOFA);
    const c = await walkIn(test.endpoint, flat, 'Cy', AT_SOFA);

    expect(await claim(a, 'sofa')).toMatchObject({ ok: true, seat: 0 });
    expect(await claim(b, 'sofa')).toMatchObject({ ok: true, seat: 1 });
    expect(await claim(c, 'sofa')).toMatchObject({ ok: false, code: 'taken' });
    await settle(300);
    expect(await claim(c, 'sofa', 'nap')).toMatchObject({ ok: false, code: 'taken' });
    await until('both cushions show', () => Object.keys(holdsSeenBy(c)).length === 2);
    expect(Object.keys(holdsSeenBy(c)).sort()).toEqual(['sofa#0', 'sofa#1']);

    await Promise.all([a.room.leave(), b.room.leave(), c.room.leave()]);
  });

  it('refuses a thing that is not there, and a use the thing does not have', async () => {
    const flat = await openFlat();
    const a = await walkIn(test.endpoint, flat, 'Ada', AT_CHAIR);
    expect(await claim(a, 'throne')).toMatchObject({ ok: false, code: 'unknown' });
    await settle(300);
    expect(await claim(a, 'fridge', 'sleep')).toMatchObject({ ok: false, code: 'not-that' });
    expect(holdsSeenBy(a)).toEqual({});
    await a.room.leave();
  });

  it('holds a thing while its player walks to it, and settles when they arrive', async () => {
    const flat = await openFlat();
    const a = await walkIn(test.endpoint, flat, 'Ada', { x: 3.2, z: 1.6 });
    const b = await walkIn(test.endpoint, flat, 'Bo', AT_CHAIR);
    expect(await claim(a, 'chair-1')).toMatchObject({ ok: true, phase: 'approach' });
    // It is theirs on the way: the player standing right beside it is refused.
    expect(await claim(b, 'chair-1')).toMatchObject({ ok: false, code: 'taken' });
    await settle(500);
    a.room.send(PRESENCE_MESSAGE.pose, { seq: 1, x: 6.2, z: 1.8, facing: 0, speed: 2 });
    await until('the server sees them arrive', () => {
      const seen = playersSeenBy(b)[a.room.sessionId];
      return seen !== undefined && Math.hypot(seen.x - 6.4, seen.z - 2.5) < 1.9;
    });
    expect(await claim(a, 'chair-1')).toMatchObject({ ok: true, phase: 'settled' });
    await until('the phase reaches the watcher', () => {
      return holdsSeenBy(b)['chair-1']?.phase === 'settled';
    });
    await Promise.all([a.room.leave(), b.room.leave()]);
  });
});

describe('elbow room at a thing with no seat', () => {
  /** In front of the kitchen counter (11.6, 2.5), on the floor side. */
  const AT_COUNTER = { x: 10.9, z: 2.5 };
  const ACROSS_THE_KITCHEN = { x: 9.6, z: 3.6 };

  it('does not settle on top of somebody standing there, and settles once they step away', async () => {
    const flat = await openFlat();
    const a = await walkIn(test.endpoint, flat, 'Ada', AT_COUNTER);
    const b = await walkIn(test.endpoint, flat, 'Bo', AT_COUNTER);

    // Bo is standing exactly where Ada would work: hers, but she is not there yet.
    expect(await claim(a, 'counter', 'tidy')).toMatchObject({ ok: true, phase: 'approach' });
    expect(await claim(a, 'counter', 'tidy')).toMatchObject({ ok: true, phase: 'approach' });

    b.room.send(PRESENCE_MESSAGE.pose, { seq: 1, ...ACROSS_THE_KITCHEN, facing: 0, speed: 0 });
    await until('the room sees Bo step away', () => {
      const seen = playersSeenBy(a)[b.room.sessionId];
      return seen !== undefined && Math.abs(seen.x - ACROSS_THE_KITCHEN.x) < 0.05;
    });
    expect(await claim(a, 'counter', 'tidy')).toMatchObject({ ok: true, phase: 'settled' });
    await Promise.all([a.room.leave(), b.room.leave()]);
  });
});

describe('letting go', () => {
  it('frees the chair when its holder leaves', async () => {
    const flat = await openFlat();
    const a = await walkIn(test.endpoint, flat, 'Ada', AT_CHAIR);
    const b = await walkIn(test.endpoint, flat, 'Bo', AT_CHAIR);
    expect(await claim(a, 'chair-1')).toMatchObject({ ok: true });
    await until('the watcher sees it', () => holdsSeenBy(b)['chair-1'] !== undefined);
    await a.room.leave();
    await until('the chair is free', () => holdsSeenBy(b)['chair-1'] === undefined);
    expect(await claim(b, 'chair-1')).toMatchObject({ ok: true });
    await b.room.leave();
  });
});

describe('a killed socket', () => {
  it('comes back as the same raccoon, with the same purse, in the same seat', async () => {
    reconnectSeconds = 30;
    const flat = await openFlat();
    const a = await walkIn(test.endpoint, flat, 'Ada', AT_CHAIR);
    const b = await walkIn(test.endpoint, flat, 'Bo', AT_CHAIR);
    const sessionId = a.room.sessionId;
    // The SDK only retries a room that has been up a while; this one has not.
    a.room.reconnection.minUptime = 0;

    // Something to lose: a gift moves the purse, a claim takes the chair.
    a.room.send(CLIENT_MESSAGE.gift, {
      requestId: 'gift-press-1',
      to: b.room.sessionId,
      giftId: 'brew',
    });
    await until('the gift lands', () => {
      const seen = playersSeenBy(b);
      const giver = seen[sessionId];
      const taker = seen[b.room.sessionId];
      return giver !== undefined && taker !== undefined && taker.coinsMinor > giver.coinsMinor;
    });
    const purse = playersSeenBy(b)[sessionId]?.coinsMinor;
    expect(await claim(a, 'chair-1')).toMatchObject({ ok: true, phase: 'settled' });

    let dropped = false;
    let back = false;
    a.room.onDrop(() => {
      dropped = true;
    });
    a.room.onReconnect(() => {
      back = true;
    });
    killSocket(flat, sessionId);

    // Everybody else sees them dim, not vanish, and the chair stays theirs.
    await until('the watcher sees the drop', () => {
      return playersSeenBy(b)[sessionId]?.connected === false;
    });
    expect(holdsSeenBy(b)['chair-1']?.by).toBe(sessionId);
    expect(await claim(b, 'chair-1')).toMatchObject({ ok: false, code: 'taken' });

    await until('the client noticed and came back', () => dropped && back, 15_000);
    await until('the watcher sees them back', () => {
      return playersSeenBy(b)[sessionId]?.connected === true;
    });
    expect(a.room.sessionId).toBe(sessionId);
    expect(Object.keys(playersSeenBy(b))).toHaveLength(2);
    expect(playersSeenBy(b)[sessionId]?.coinsMinor).toBe(purse);
    expect(playersSeenBy(b)[sessionId]?.x).toBeCloseTo(AT_CHAIR.x, 4);
    expect(playersSeenBy(b)[sessionId]?.z).toBeCloseTo(AT_CHAIR.z, 4);
    // Still theirs: asking again keeps it rather than taking it afresh.
    expect(await claim(a, 'chair-1')).toMatchObject({ ok: true, phase: 'settled' });
    expect(holdsSeenBy(b)['chair-1']?.by).toBe(sessionId);

    await Promise.all([a.room.leave(), b.room.leave()]);
  }, 30_000);

  it('frees the seat and the row when the player never comes back', async () => {
    reconnectSeconds = 1;
    const flat = await openFlat();
    const a = await walkIn(test.endpoint, flat, 'Ada', AT_CHAIR);
    const b = await walkIn(test.endpoint, flat, 'Bo', AT_CHAIR);
    const sessionId = a.room.sessionId;
    a.room.reconnection.enabled = false;
    expect(await claim(a, 'chair-1')).toMatchObject({ ok: true });

    killSocket(flat, sessionId);
    await until('the row goes', () => playersSeenBy(b)[sessionId] === undefined, 6000);
    await until('the chair is free', () => holdsSeenBy(b)['chair-1'] === undefined);
    expect(await claim(b, 'chair-1')).toMatchObject({ ok: true });
    reconnectSeconds = 30;
    await b.room.leave();
  }, 15_000);
});
