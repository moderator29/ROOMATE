/**
 * Chores the room can watch, through a real flat.
 *
 * A chore is paid for when the server saw it done: the player held the
 * chore's thing, settled, without a break, for as long as the chore takes on
 * the room's own clock. This proves that, and the thing the switch exists
 * for: one chore is paid by the device or by the server and never by both.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PURSE } from '@roomate/content';
import { HOLD_MESSAGE, choreDoneSchema, type PurseAnswer } from '@roomate/shared';
import { STARTER_PURSE_RULES, simMinutesFor } from '@roomate/sim';
import { HouseRoom } from './HouseRoom.js';
import { Purse } from '../purse/service.js';
import { MemoryPurseStore } from '../purse/store.js';
import {
  holdsSeenBy,
  openFlat,
  received,
  settle,
  startServer,
  until,
  walkIn,
  type Player,
  type TestServer,
} from './testFlat.js';

/** The room that pays what it watches, and the room that leaves pay to the device. */
const serverPays = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES, Date.now, {
  serverChores: true,
});
const devicePays = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES);

/** Real milliseconds the flats of this file are ahead of the wall clock. */
let ahead = 0;
let active = serverPays;

class TestHouse extends HouseRoom {
  protected override purse(): Purse {
    return active;
  }

  protected override nowMs(): number {
    return Date.now() + ahead;
  }
}

/** Real milliseconds in which the room's clock moves on by this many sim minutes, and a little. */
function realMsFor(simMinutes: number): number {
  let ms = 1000;
  while (simMinutesFor(ms / 1000) < simMinutes + 1) ms += 1000;
  return ms;
}

let test: TestServer;

beforeAll(async () => {
  test = await startServer(TestHouse);
});

afterAll(async () => {
  await test.stop();
});

/** The sink's standing point in Flat 3B. Washing up there is the `dishes` chore: 20 sim minutes. */
const AT_SINK = { x: 10.8, z: 1.2 };
const DISHES_MINUTES = 20;

let press = 0;

function claimSink(player: Player): void {
  press += 1;
  player.room.send(HOLD_MESSAGE.claim, {
    requestId: `sink-${String(press)}`,
    objectId: 'sink',
    verb: 'wash',
  });
}

async function atSink(purse: Purse, name: string): Promise<{ player: Player; playerId: string }> {
  active = purse;
  const guest = await purse.openGuest();
  const flat = await openFlat();
  const player = await walkIn(test.endpoint, flat, name, AT_SINK, { guest });
  return { player, playerId: guest.playerId };
}

function done(player: Player): ReturnType<typeof choreDoneSchema.parse>[] {
  return received(player, HOLD_MESSAGE.choreDone).map((payload) => choreDoneSchema.parse(payload));
}

const deviceAsk = (intentId: string) => ({
  intentId,
  kind: 'earn' as const,
  what: { type: 'chore', id: 'dishes' },
});

describe('a chore the room watches', () => {
  it('pays the wage once the thing has been held for as long as the chore takes', async () => {
    const { player, playerId } = await atSink(serverPays, 'Ada');
    claimSink(player);
    await until('the sink is hers', () => holdsSeenBy(player)['sink']?.phase === 'settled');

    // Part-way through: nothing yet.
    ahead += realMsFor(DISHES_MINUTES / 2 - 2);
    await settle(400);
    expect(done(player)).toEqual([]);
    expect((await serverPays.view(playerId)).balanceMinor).toBe(PURSE.start);

    // Held to the end: done, and paid.
    ahead += realMsFor(DISHES_MINUTES / 2 + 2);
    await until('the chore is done', () => done(player).length === 1);
    expect(done(player)[0]).toEqual({
      objectId: 'sink',
      choreId: 'dishes',
      paid: true,
      amountMinor: PURSE.choreWage,
    });
    const view = await serverPays.view(playerId);
    expect(view.balanceMinor).toBe(PURSE.start + PURSE.choreWage);
    // The ledger line says what it was for and where it was done.
    expect(view.entries[0]).toMatchObject({ kind: 'earn', type: 'chore', id: 'dishes' });
    expect(view.entries[0]?.label).toContain('sink');

    // Standing there longer pays nothing more.
    ahead += realMsFor(DISHES_MINUTES * 2);
    await settle(400);
    expect(done(player)).toHaveLength(1);

    // Letting go and doing it again in the same sim day of their purse's life: watched, not paid twice.
    player.room.send(HOLD_MESSAGE.release, {});
    await until('the sink is free', () => holdsSeenBy(player)['sink'] === undefined);
    await settle(300);
    claimSink(player);
    await until('the sink is hers again', () => holdsSeenBy(player)['sink']?.phase === 'settled');
    ahead += realMsFor(DISHES_MINUTES);
    await until('the second watch ends', () => done(player).length === 2);
    expect(done(player)[1]).toMatchObject({ paid: false, amountMinor: 0 });
    expect((await serverPays.view(playerId)).balanceMinor).toBe(PURSE.start + PURSE.choreWage);
    await player.room.leave();
  }, 30_000);

  it('pays nothing for a chore let go of before it was finished', async () => {
    const { player, playerId } = await atSink(serverPays, 'Bo');
    claimSink(player);
    await until('the sink is his', () => holdsSeenBy(player)['sink']?.phase === 'settled');
    ahead += realMsFor(DISHES_MINUTES / 2 - 2);
    await settle(300);
    player.room.send(HOLD_MESSAGE.release, {});
    await until('the sink is free', () => holdsSeenBy(player)['sink'] === undefined);
    ahead += realMsFor(DISHES_MINUTES);
    await settle(500);
    expect(done(player)).toEqual([]);
    expect((await serverPays.view(playerId)).balanceMinor).toBe(PURSE.start);
    await player.room.leave();
  }, 30_000);

  it('does not count holding a thing that is no chore', async () => {
    active = serverPays;
    const guest = await serverPays.openGuest();
    const flat = await openFlat();
    const player = await walkIn(test.endpoint, flat, 'Cy', { x: 6.4, z: 1.9 }, { guest });
    player.room.send(HOLD_MESSAGE.claim, { requestId: 'sit-1', objectId: 'chair-1', verb: 'sit' });
    await until('the chair is theirs', () => holdsSeenBy(player)['chair-1'] !== undefined);
    ahead += realMsFor(120);
    await settle(500);
    expect(done(player)).toEqual([]);
    expect((await serverPays.view(guest.playerId)).balanceMinor).toBe(PURSE.start);
    await player.room.leave();
  }, 30_000);
});

describe('one chore, one payer', () => {
  it('when the server pays, the device cannot ask for the wage as well', async () => {
    const { player, playerId } = await atSink(serverPays, 'Di');
    claimSink(player);
    await until('the sink is hers', () => holdsSeenBy(player)['sink']?.phase === 'settled');
    ahead += realMsFor(DISHES_MINUTES);
    await until('the chore is done', () => done(player).length === 1);
    expect(done(player)[0]?.paid).toBe(true);

    // A rewritten client reports the same chore, and others, by itself.
    const asks: PurseAnswer[] = [];
    for (let i = 0; i < 5; i += 1) {
      asks.push(await serverPays.intent(playerId, deviceAsk(`device-ask-000${String(i)}`)));
    }
    expect(asks.every((answer) => !answer.ok && answer.code === 'unknown')).toBe(true);
    expect((await serverPays.view(playerId)).balanceMinor).toBe(PURSE.start + PURSE.choreWage);
    await player.room.leave();
  }, 30_000);

  it('when the device pays, the room watches and pays nothing', async () => {
    const { player, playerId } = await atSink(devicePays, 'Ed');
    // The device's own ask is what pays, as it does today.
    const asked = await devicePays.intent(playerId, deviceAsk('device-ask-0001'));
    expect(asked).toMatchObject({ ok: true, balanceMinor: PURSE.start + PURSE.choreWage });

    claimSink(player);
    await until('the sink is his', () => holdsSeenBy(player)['sink']?.phase === 'settled');
    ahead += realMsFor(DISHES_MINUTES);
    await until('the chore is seen', () => done(player).length === 1);
    expect(done(player)[0]).toEqual({
      objectId: 'sink',
      choreId: 'dishes',
      paid: false,
      amountMinor: 0,
    });
    expect((await devicePays.view(playerId)).balanceMinor).toBe(PURSE.start + PURSE.choreWage);
    expect(devicePays.paysSeenChores).toBe(false);
    expect(serverPays.paysSeenChores).toBe(true);
    await player.room.leave();
  }, 30_000);
});
