/**
 * A flaky socket, in the middle of things.
 *
 * The moments a phone loses its signal are never convenient: a thumb has
 * just pressed Buy, a raccoon is half-way to a chair, a gift is on its way.
 * Each test here kills the socket from the server's side at one of those
 * moments, with no close handshake, and then says what must be true: no
 * coin made or lost, no press counted twice, no seat left held by nobody,
 * and a player who comes back finding what they left.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from '@colyseus/sdk';
import { HOLDS, PURSE, buyable } from '@roomate/content';
import {
  CLIENT_MESSAGE,
  HOLD_MESSAGE,
  PURSE_MESSAGE,
  purseAnswerSchema,
  type PurseGuest,
} from '@roomate/shared';
import { STARTER_PURSE_RULES } from '@roomate/sim';
import { HouseRoom } from './HouseRoom.js';
import { Purse } from '../purse/service.js';
import { MemoryPurseStore } from '../purse/store.js';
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
  type Flat,
  type Player,
  type TestServer,
} from './testFlat.js';

const purse = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES);

/** How long a dropped player keeps their place in this file's flats. */
let reconnectSeconds = 30;

class TestHouse extends HouseRoom {
  protected override purse(): Purse {
    return purse;
  }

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

const AT_CHAIR = { x: 6.4, z: 1.9 };
const NOODLES = buyable('instant-noodles')?.priceMinor ?? 0;

async function asGuest(
  flat: Flat,
  name: string,
  at = AT_CHAIR,
): Promise<{ player: Player; guest: PurseGuest }> {
  const guest = await purse.openGuest();
  const player = await walkIn(test.endpoint, flat, name, at, { guest });
  // The SDK only retries a room that has been up a while; these have not.
  player.room.reconnection.minUptime = 0;
  return { player, guest };
}

/** Kill the socket and wait until the client has noticed and come back by itself. */
async function dropAndReturn(flat: Flat, player: Player): Promise<void> {
  let back = false;
  player.room.onReconnect(() => {
    back = true;
  });
  killSocket(flat, player.room.sessionId);
  await until('the client came back', () => back, 15_000);
}

const buyNoodles = (intentId: string) => ({
  intentId,
  kind: 'spend',
  what: { type: 'item', id: 'instant-noodles' },
});

function answersTo(player: Player, intentId: string): unknown[] {
  return (received(player, PURSE_MESSAGE.answer) as { intentId: string; answer: unknown }[])
    .filter((payload) => payload.intentId === intentId)
    .map((payload) => payload.answer);
}

describe('dropped in the middle of a purchase', () => {
  it('buys once: the press sent again after coming back is the same purchase', async () => {
    const flat = await openFlat();
    const { player, guest } = await asGuest(flat, 'Ada');
    const watcher = await walkIn(test.endpoint, flat, 'Bo', AT_CHAIR);
    await until('both are in', () => Object.keys(playersSeenBy(watcher)).length === 2);

    // The press reaches the server, and the signal goes as it is answered.
    player.room.send(PURSE_MESSAGE.intent, buyNoodles('flaky-buy-0001'));
    for (;;) {
      if ((await purse.view(guest.playerId)).entriesTotal === 2) break;
      await settle(10);
    }
    await dropAndReturn(flat, player);

    // The client cannot be sure it was bought. It sends the same press again.
    const before = answersTo(player, 'flaky-buy-0001').length;
    player.room.send(PURSE_MESSAGE.intent, buyNoodles('flaky-buy-0001'));
    await until('an answer after coming back', () => {
      return answersTo(player, 'flaky-buy-0001').length > before;
    });
    const answer = purseAnswerSchema.parse(answersTo(player, 'flaky-buy-0001').at(-1));
    expect(answer).toMatchObject({ ok: true, replayed: true, owned: { 'instant-noodles': 1 } });

    // A press that never left the phone at all is simply a first press.
    killSocket(flat, player.room.sessionId);
    await until('seen as dropped', () => {
      return playersSeenBy(watcher)[player.room.sessionId]?.connected === false;
    });
    await until(
      'back again',
      () => {
        return playersSeenBy(watcher)[player.room.sessionId]?.connected === true;
      },
      15_000,
    );
    await settle(300);
    player.room.send(PURSE_MESSAGE.intent, buyNoodles('flaky-buy-0002'));
    await until(
      'the second press is answered',
      () => answersTo(player, 'flaky-buy-0002').length === 1,
    );
    expect(purseAnswerSchema.parse(answersTo(player, 'flaky-buy-0002')[0])).toMatchObject({
      ok: true,
      replayed: false,
    });

    const view = await purse.view(guest.playerId);
    expect(view.balanceMinor).toBe(PURSE.start - NOODLES * 2);
    expect(view.owned).toEqual({ 'instant-noodles': 2 });
    expect(view.entries.filter((entry) => entry.intentId === 'flaky-buy-0001')).toHaveLength(1);
    // Everybody else sees two purchases and no more.
    await until('the room shows it', () => {
      return (
        playersSeenBy(watcher)[player.room.sessionId]?.coinsMinor === PURSE.start - NOODLES * 2
      );
    });
    await Promise.all([player.room.leave(), watcher.room.leave()]);
  }, 30_000);

  it('shows a purchase made over HTTP while the socket was down', async () => {
    const flat = await openFlat();
    const { player, guest } = await asGuest(flat, 'Cy');
    const watcher = await walkIn(test.endpoint, flat, 'Di', AT_CHAIR);
    await until('both are in', () => Object.keys(playersSeenBy(watcher)).length === 2);
    player.room.reconnection.enabled = false;
    const token = player.room.reconnectionToken;
    killSocket(flat, player.room.sessionId);
    await until('seen as dropped', () => {
      return playersSeenBy(watcher)[player.room.sessionId]?.connected === false;
    });

    // A second device, or the account screen, buys while this one is away.
    await purse.intent(guest.playerId, {
      intentId: 'flaky-http-0001',
      kind: 'spend',
      what: { type: 'item', id: 'instant-noodles' },
    });
    // The room redraws the balance for everybody while the owner is still away.
    await until('the room shows it', () => {
      return playersSeenBy(watcher)[player.room.sessionId]?.coinsMinor === PURSE.start - NOODLES;
    });

    const back = await new Client(test.endpoint).reconnect(token);
    back.onMessage('*', () => undefined);
    await until('seen as back', () => {
      return playersSeenBy(watcher)[player.room.sessionId]?.connected === true;
    });
    expect(playersSeenBy(watcher)[player.room.sessionId]?.coinsMinor).toBe(PURSE.start - NOODLES);
    await Promise.all([back.leave(), watcher.room.leave()]);
  }, 30_000);
});

describe('dropped in the middle of sitting down', () => {
  it('keeps the chair for a player who comes straight back, half-way there or sat down', async () => {
    const flat = await openFlat();
    const { player } = await asGuest(flat, 'Ed', { x: 3.2, z: 1.6 });
    const rival = await walkIn(test.endpoint, flat, 'Flo', AT_CHAIR);
    await until('both are in', () => Object.keys(playersSeenBy(rival)).length === 2);

    // Walking to it when the signal goes.
    player.room.send(HOLD_MESSAGE.claim, { requestId: 'sit-1', objectId: 'chair-1', verb: 'sit' });
    await until('the chair is on its way to being his', () => {
      return holdsSeenBy(rival)['chair-1']?.phase === 'approach';
    });
    await dropAndReturn(flat, player);
    expect(holdsSeenBy(rival)['chair-1']?.by).toBe(player.room.sessionId);

    // He arrives and asks again, as the client does: now he is sat.
    await settle(500);
    player.room.send('pose', { seq: 1, x: 6.2, z: 1.8, facing: 0, speed: 2 });
    await until('the server sees him arrive', () => {
      const seen = playersSeenBy(rival)[player.room.sessionId];
      return seen !== undefined && Math.hypot(seen.x - 6.4, seen.z - 2.5) < 1.9;
    });
    player.room.send(HOLD_MESSAGE.claim, { requestId: 'sit-2', objectId: 'chair-1', verb: 'sit' });
    await until('he is sat', () => holdsSeenBy(rival)['chair-1']?.phase === 'settled');

    // Sat down when it goes again: still his, and nobody takes it meanwhile.
    killSocket(flat, player.room.sessionId);
    await until('seen as dropped', () => {
      return playersSeenBy(rival)[player.room.sessionId]?.connected === false;
    });
    rival.room.send(HOLD_MESSAGE.claim, { requestId: 'steal-1', objectId: 'chair-1', verb: 'sit' });
    await until(
      'the rival is answered',
      () => received(rival, HOLD_MESSAGE.claimResult).length === 1,
    );
    expect(received(rival, HOLD_MESSAGE.claimResult)[0]).toMatchObject({
      ok: false,
      code: 'taken',
    });
    await until(
      'he is back',
      () => {
        return playersSeenBy(rival)[player.room.sessionId]?.connected === true;
      },
      15_000,
    );
    expect(holdsSeenBy(rival)['chair-1']).toMatchObject({
      by: player.room.sessionId,
      phase: 'settled',
    });
    await Promise.all([player.room.leave(), rival.room.leave()]);
  }, 40_000);

  it('frees the chair for somebody else when he is gone longer than a seat waits, and still lets him back in', async () => {
    const flat = await openFlat();
    const { player, guest } = await asGuest(flat, 'Gus');
    const rival = await walkIn(test.endpoint, flat, 'Hal', AT_CHAIR);
    await until('both are in', () => Object.keys(playersSeenBy(rival)).length === 2);
    await purse.intent(guest.playerId, {
      intentId: 'flaky-keep-0001',
      kind: 'spend',
      what: { type: 'item', id: 'instant-noodles' },
    });
    player.room.send(HOLD_MESSAGE.claim, { requestId: 'sit-1', objectId: 'chair-1', verb: 'sit' });
    await until('he is sat', () => holdsSeenBy(rival)['chair-1']?.phase === 'settled');

    player.room.reconnection.enabled = false;
    const token = player.room.reconnectionToken;
    const sessionId = player.room.sessionId;
    killSocket(flat, sessionId);
    // Longer than a seat waits (15 s), shorter than his place in the room does (30 s).
    await until(
      'the chair is let go',
      () => holdsSeenBy(rival)['chair-1'] === undefined,
      (HOLDS.dropGraceSeconds + 4) * 1000,
    );
    expect(playersSeenBy(rival)[sessionId]?.connected).toBe(false);
    rival.room.send(HOLD_MESSAGE.claim, { requestId: 'take-1', objectId: 'chair-1', verb: 'sit' });
    await until(
      'the rival has it',
      () => holdsSeenBy(rival)['chair-1']?.by === rival.room.sessionId,
    );

    // He comes back inside the window: the same raccoon and purse, standing, the chair not his.
    const back = await new Client(test.endpoint).reconnect(token);
    back.onMessage('*', () => undefined);
    expect(back.sessionId).toBe(sessionId);
    await until('seen as back', () => playersSeenBy(rival)[sessionId]?.connected === true);
    expect(playersSeenBy(rival)[sessionId]?.coinsMinor).toBe(PURSE.start - NOODLES);
    expect(holdsSeenBy(rival)['chair-1']?.by).toBe(rival.room.sessionId);
    await Promise.all([back.leave(), rival.room.leave()]);
  }, 60_000);
});

describe('dropped in the middle of a gift', () => {
  it('gives once and conserves every coin, whichever side the signal fails on', async () => {
    const flat = await openFlat();
    const giver = await asGuest(flat, 'Ivy');
    const taker = await asGuest(flat, 'Jo');
    await until('both are in', () => Object.keys(playersSeenBy(taker.player)).length === 2);
    const total = async (): Promise<number> =>
      (await purse.view(giver.guest.playerId)).balanceMinor +
      (await purse.view(taker.guest.playerId)).balanceMinor;
    expect(await total()).toBe(PURSE.start * 2);

    const giftsTaken = async (): Promise<number> =>
      (await purse.view(taker.guest.playerId)).entries.filter((entry) => entry.type === 'gift')
        .length;

    // The giver's signal goes the moment the coins have left their purse.
    giver.player.room.send(CLIENT_MESSAGE.gift, {
      requestId: 'gift-press-1',
      to: taker.player.room.sessionId,
      giftId: 'brew',
    });
    for (;;) {
      if ((await purse.view(giver.guest.playerId)).balanceMinor < PURSE.start) break;
      await settle(5);
    }
    await dropAndReturn(flat, giver.player);
    await settle(300);
    expect(await giftsTaken()).toBe(1);
    expect(await total()).toBe(PURSE.start * 2);

    // The taker is away when the next one is sent: it is in their purse when they are back.
    killSocket(flat, taker.player.room.sessionId);
    await until('the taker is seen as dropped', () => {
      return playersSeenBy(giver.player)[taker.player.room.sessionId]?.connected === false;
    });
    await settle(1500);
    giver.player.room.send(CLIENT_MESSAGE.gift, {
      requestId: 'gift-press-2',
      to: taker.player.room.sessionId,
      giftId: 'fare',
    });
    await until(
      'the taker is back',
      () => {
        return playersSeenBy(giver.player)[taker.player.room.sessionId]?.connected === true;
      },
      15_000,
    );
    await settle(500);
    // Given or refused, never half: the total is what it was.
    expect(await giftsTaken()).toBeLessThanOrEqual(2);
    expect(await total()).toBe(PURSE.start * 2);
    const afterSecond = await purse.view(taker.guest.playerId);
    // What the room shows for each of them is what their purse holds.
    await until('the room agrees with the purses', () => {
      const now = playersSeenBy(giver.player);
      return now[taker.player.room.sessionId]?.coinsMinor === afterSecond.balanceMinor;
    });
    expect(Object.keys(playersSeenBy(giver.player))).toHaveLength(2);
    await Promise.all([giver.player.room.leave(), taker.player.room.leave()]);
  }, 40_000);
});

describe('gone for good', () => {
  it('loses the seat and the row, and keeps the purse for the next time they walk in', async () => {
    reconnectSeconds = 1;
    const flat = await openFlat();
    const { player, guest } = await asGuest(flat, 'Kay');
    const watcher = await walkIn(test.endpoint, flat, 'Lee', AT_CHAIR);
    await until('both are in', () => Object.keys(playersSeenBy(watcher)).length === 2);
    player.room.send(PURSE_MESSAGE.intent, buyNoodles('flaky-gone-0001'));
    player.room.send(HOLD_MESSAGE.claim, { requestId: 'sit-1', objectId: 'chair-1', verb: 'sit' });
    await until('sat and bought', () => {
      return (
        holdsSeenBy(watcher)['chair-1'] !== undefined &&
        playersSeenBy(watcher)[player.room.sessionId]?.coinsMinor === PURSE.start - NOODLES
      );
    });
    player.room.reconnection.enabled = false;
    const sessionId = player.room.sessionId;
    killSocket(flat, sessionId);
    await until('the row goes', () => playersSeenBy(watcher)[sessionId] === undefined, 8000);
    expect(holdsSeenBy(watcher)['chair-1']).toBeUndefined();

    // Later, the same browser walks back in: a new connection, the same purse.
    reconnectSeconds = 30;
    const again = await walkIn(test.endpoint, flat, 'Kay', AT_CHAIR, { guest });
    await until('back in', () => playersSeenBy(watcher)[again.room.sessionId] !== undefined);
    expect(playersSeenBy(watcher)[again.room.sessionId]?.coinsMinor).toBe(PURSE.start - NOODLES);
    expect((await purse.view(guest.playerId)).owned).toEqual({ 'instant-noodles': 1 });
    await Promise.all([again.room.leave(), watcher.room.leave()]);
  }, 30_000);
});
