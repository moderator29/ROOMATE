/**
 * The devices a flat's room keeps, through a real flat with real clients.
 *
 * What it proves: one player sets the fan and everybody reads the same
 * setting, a late joiner too; the sim's own rule refuses what it should;
 * a device is set from its own room of the flat and no other; a saved home
 * has its devices as they were left; and with the switch off nothing is
 * kept and the ask says so; and a room of another place keeps that place's
 * own devices, not this flat's.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { matchMaker } from '@colyseus/core';
import { DEVICE_MESSAGE, deviceAnswerSchema, type DeviceAnswer } from '@roomate/shared';
import { DEVICE_OF_KIND, FLAT_3B, type InteriorDef } from '@roomate/content';
import { STARTER_PURSE_RULES } from '@roomate/sim';
import { HouseRoom } from './HouseRoom.js';
import { Homes } from '../home/homes.js';
import { MemoryHomeStore } from '../home/store.js';
import { Purse } from '../purse/service.js';
import { MemoryPurseStore } from '../purse/store.js';
import {
  openFlat,
  received,
  settle,
  startServer,
  until,
  walkIn,
  type Flat,
  type Player,
  type TestServer,
} from './testFlat.js';

let live = true;
let place: InteriorDef = FLAT_3B;

/**
 * Another home: the same floor under another id, with one device of its own
 * (the living room's fan, under a name this flat does not use) and nothing else plugged in.
 */
const THE_DEN: InteriorDef = {
  ...FLAT_3B,
  id: 'the-den',
  objects: FLAT_3B.objects
    .filter((object) => object.id === 'fan-living' || DEVICE_OF_KIND[object.kind] === undefined)
    .map((object) => (object.id === 'fan-living' ? { ...object, id: 'fan-den' } : object)),
};
const homes = new Homes(new MemoryHomeStore());
const purse = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES, Date.now, {
  serverHousehold: true,
});

class TestHouse extends HouseRoom {
  readonly #live = live;
  readonly #place = place;

  protected override interior(): InteriorDef | null {
    return this.#place;
  }

  protected override keepsDevices(): boolean {
    return this.#live;
  }

  protected override purse(): Purse {
    return purse;
  }

  protected override homes(): Homes {
    return homes;
  }
}

let test: TestServer;

beforeAll(async () => {
  test = await startServer(TestHouse);
});

afterAll(async () => {
  await test.stop();
});

/** By the sofa: the living room, where the ceiling fan and the AC are. */
const IN_THE_LIVING_ROOM = { x: 4.2, z: 3.1 };
/** At the sink: the kitchen. */
const IN_THE_KITCHEN = { x: 10.8, z: 1.2 };

interface Seen {
  kind: string;
  setting: number;
  targetC: number;
}

function devicesSeenBy(player: Player): Record<string, Seen> {
  const state = player.room.state as
    { devices?: { forEach: (cb: (device: Seen, id: string) => void) => void } } | undefined;
  const out: Record<string, Seen> = {};
  state?.devices?.forEach((device, id) => {
    out[id] = { kind: device.kind, setting: device.setting, targetC: device.targetC };
  });
  return out;
}

function liveSeenBy(player: Player): boolean | undefined {
  return (player.room.state as { devicesLive?: boolean } | undefined)?.devicesLive;
}

async function ask(
  player: Player,
  objectId: string,
  setting: number,
  targetC?: number,
): Promise<DeviceAnswer> {
  const before = received(player, DEVICE_MESSAGE.answer).length;
  player.room.send(DEVICE_MESSAGE.set, {
    objectId,
    setting,
    ...(targetC === undefined ? {} : { targetC }),
  });
  await until(`an answer about ${objectId}`, () => {
    return received(player, DEVICE_MESSAGE.answer).length > before;
  });
  return deviceAnswerSchema.parse(received(player, DEVICE_MESSAGE.answer).at(-1));
}

async function shut(flat: Flat): Promise<void> {
  await matchMaker.getLocalRoomById(flat.roomId).disconnect();
}

describe('one flat, one set of switches', () => {
  it('shows everybody the fan one of them set, and a late joiner too', async () => {
    live = true;
    const flat = await openFlat();
    const ada = await walkIn(test.endpoint, flat, 'Ada', IN_THE_LIVING_ROOM);
    const bo = await walkIn(test.endpoint, flat, 'Bo', IN_THE_KITCHEN);
    await until('both know the room keeps the devices', () => {
      return liveSeenBy(ada) === true && liveSeenBy(bo) === true;
    });
    await until('both read the fan, off', () => {
      return (
        devicesSeenBy(ada)['fan-living']?.setting === 0 &&
        devicesSeenBy(bo)['fan-living'] !== undefined
      );
    });
    // Every device content lists for the flat, and nothing that is not one.
    expect(Object.keys(devicesSeenBy(ada)).sort()).toEqual([
      'aircon-bedroom-a',
      'aircon-bedroom-b',
      'aircon-living',
      'fan-living',
      'fan-standing',
      'socket-tv',
    ]);

    expect(await ask(ada, 'fan-living', 3)).toMatchObject({ ok: true, setting: 3 });
    await until('both read the fan on 3', () => {
      return (
        devicesSeenBy(ada)['fan-living']?.setting === 3 &&
        devicesSeenBy(bo)['fan-living']?.setting === 3
      );
    });
    expect(await ask(ada, 'aircon-living', 1, 19)).toEqual({
      ok: true,
      objectId: 'aircon-living',
      setting: 1,
      targetC: 19,
    });

    const late = await walkIn(test.endpoint, flat, 'Cy', IN_THE_KITCHEN);
    await until('the late joiner reads the same', () => {
      return JSON.stringify(devicesSeenBy(late)) === JSON.stringify(devicesSeenBy(ada));
    });
    expect(devicesSeenBy(late)['aircon-living']).toMatchObject({ setting: 1, targetC: 19 });
    await Promise.all([ada.room.leave(), bo.room.leave(), late.room.leave()]);
  }, 30_000);

  it('is set from the device’s own room of the flat, and from nowhere else', async () => {
    live = true;
    const flat = await openFlat();
    const cook = await walkIn(test.endpoint, flat, 'Ada', IN_THE_KITCHEN);
    const lounger = await walkIn(test.endpoint, flat, 'Bo', IN_THE_LIVING_ROOM);
    await until('the devices are read', () => devicesSeenBy(cook)['fan-living'] !== undefined);
    expect(await ask(cook, 'fan-living', 2)).toEqual({
      ok: false,
      objectId: 'fan-living',
      code: 'too-far',
    });
    expect(await ask(lounger, 'aircon-bedroom-a', 1)).toMatchObject({ ok: false, code: 'too-far' });
    await settle(300);
    expect(devicesSeenBy(lounger)['fan-living']?.setting).toBe(0);
    expect(devicesSeenBy(lounger)['aircon-bedroom-a']?.setting).toBe(0);
    await Promise.all([cook.room.leave(), lounger.room.leave()]);
  }, 30_000);

  it('refuses what the sim’s rule refuses, and changes nothing', async () => {
    live = true;
    const flat = await openFlat();
    const ada = await walkIn(test.endpoint, flat, 'Ada', IN_THE_LIVING_ROOM);
    await until('the devices are read', () => devicesSeenBy(ada)['fan-living'] !== undefined);
    const before = JSON.stringify(devicesSeenBy(ada));
    expect(await ask(ada, 'fan-living', 9)).toMatchObject({ ok: false, code: 'no-such-setting' });
    expect(await ask(ada, 'fan-living', 1, 20)).toMatchObject({ ok: false, code: 'out-of-range' });
    expect(await ask(ada, 'aircon-living', 1, 5)).toMatchObject({
      ok: false,
      code: 'out-of-range',
    });
    expect(await ask(ada, 'sofa', 1)).toMatchObject({ ok: false, code: 'no-such-device' });
    await settle(300);
    expect(JSON.stringify(devicesSeenBy(ada))).toBe(before);
    await ada.room.leave();
  }, 30_000);
});

describe('a saved home', () => {
  it('has its devices as they were left, the next time the flat opens', async () => {
    live = true;
    const owner = await purse.openGuest();
    const first = await openFlat();
    const there = await walkIn(test.endpoint, first, 'Ada', IN_THE_LIVING_ROOM, { guest: owner });
    await until('the devices are read', () => devicesSeenBy(there)['fan-living'] !== undefined);
    expect(await ask(there, 'fan-standing', 2)).toMatchObject({ ok: true });
    expect(await ask(there, 'aircon-living', 1, 27)).toMatchObject({ ok: true });
    await there.room.leave();
    await shut(first);

    const second = await openFlat();
    const back = await walkIn(test.endpoint, second, 'Ada', IN_THE_LIVING_ROOM, { guest: owner });
    await until('the devices are as they were left', () => {
      const seen = devicesSeenBy(back);
      return seen['fan-standing']?.setting === 2 && seen['aircon-living']?.targetC === 27;
    });
    expect(devicesSeenBy(back)['aircon-living']).toMatchObject({ setting: 1, targetC: 27 });
    expect(devicesSeenBy(back)['fan-living']?.setting).toBe(0);
    await back.room.leave();
    await shut(second);
  }, 30_000);
  it('are not forgotten by a room that does not keep devices and saves the home all the same', async () => {
    live = true;
    const owner = await purse.openGuest();
    const first = await openFlat();
    const there = await walkIn(test.endpoint, first, 'Ada', IN_THE_LIVING_ROOM, { guest: owner });
    await until('the devices are read', () => devicesSeenBy(there)['fan-living'] !== undefined);
    expect(await ask(there, 'fan-living', 3)).toMatchObject({ ok: true });
    await there.room.leave();
    await shut(first);

    // The same home, opened by a server with the devices switched off. It saves the household.
    live = false;
    const between = await openFlat();
    live = true;
    const visit = await walkIn(test.endpoint, between, 'Ada', IN_THE_LIVING_ROOM, { guest: owner });
    await settle(400);
    expect(devicesSeenBy(visit)).toEqual({});
    await visit.room.leave();
    await shut(between);

    const again = await openFlat();
    const back = await walkIn(test.endpoint, again, 'Ada', IN_THE_LIVING_ROOM, { guest: owner });
    await until('the fan is still on 3', () => devicesSeenBy(back)['fan-living']?.setting === 3);
    await back.room.leave();
    await shut(again);
  }, 30_000);
});

describe('with the switch off', () => {
  it('keeps nothing, and says so to anybody who asks', async () => {
    live = false;
    const flat = await openFlat();
    live = true;
    const ada = await walkIn(test.endpoint, flat, 'Ada', IN_THE_LIVING_ROOM);
    await settle(600);
    expect(liveSeenBy(ada)).toBe(false);
    expect(devicesSeenBy(ada)).toEqual({});
    expect(await ask(ada, 'fan-living', 3)).toEqual({
      ok: false,
      objectId: 'fan-living',
      code: 'not-live',
    });
    await ada.room.leave();
  }, 30_000);
});

describe('a room of another place', () => {
  it('keeps that place’s own devices, and knows none of this flat’s', async () => {
    live = true;
    place = THE_DEN;
    const den = await openFlat();
    place = FLAT_3B;
    const ada = await walkIn(test.endpoint, den, 'Ada', IN_THE_LIVING_ROOM);
    const bo = await walkIn(test.endpoint, den, 'Bo', IN_THE_KITCHEN);
    await until('the den’s fan is read', () => devicesSeenBy(bo)['fan-den'] !== undefined);
    expect(Object.keys(devicesSeenBy(ada))).toEqual(['fan-den']);
    expect(await ask(ada, 'fan-living', 1)).toMatchObject({ ok: false, code: 'no-such-device' });
    expect(await ask(bo, 'fan-den', 1)).toMatchObject({ ok: false, code: 'too-far' });
    expect(await ask(ada, 'fan-den', 2)).toMatchObject({ ok: true, setting: 2 });
    await until('both read the den’s fan on 2', () => devicesSeenBy(bo)['fan-den']?.setting === 2);
    await Promise.all([ada.room.leave(), bo.room.leave()]);
  }, 30_000);
});
