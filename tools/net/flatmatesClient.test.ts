/**
 * The client's reading of the room's flatmates against the real server: two
 * SDK clients in one flat, each with its own `RoomFlatmates`, and a flat on
 * a server with the switch off.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { RoomFlatmates, flatmatesSource } from '../../apps/client/src/net/flatmates.ts';
import { HouseRoom } from '../../apps/server/src/rooms/HouseRoom.js';
import {
  openFlat,
  startServer,
  until,
  walkIn,
  type TestServer,
} from '../../apps/server/src/rooms/testFlat.js';

let live = true;

class TestHouse extends HouseRoom {
  readonly #live = live;

  protected override runsFlatmates(): boolean {
    return this.#live;
  }
}

let test: TestServer;

beforeAll(async () => {
  test = await startServer(TestHouse);
});

afterAll(async () => {
  await test.stop();
});

const BY_THE_DOOR = { x: 1.4, z: 2.7 };
const NONE: readonly never[] = [];
const nobody = { flatmates: () => NONE, subscribe: () => () => undefined };

describe('two readers of one real flat', () => {
  it('read the same flatmates, each of them one the content knows, and see them set off', async () => {
    live = true;
    const flat = await openFlat();
    const ada = await walkIn(test.endpoint, flat, 'Ada', BY_THE_DOOR, { characterId: 'gymbro' });
    const bo = await walkIn(test.endpoint, flat, 'Bo', BY_THE_DOOR, { characterId: 'gymbro' });
    const hers = new RoomFlatmates();
    const his = new RoomFlatmates();
    hers.bind(ada.room);
    his.bind(bo.room);
    await until('both are live', () => hers.live && his.live);
    await until('somebody has set off somewhere', () => {
      return hers.flatmates().some((view) => view.activity !== 'idle');
    });
    await until('both read the same', () => {
      return JSON.stringify(hers.flatmates()) === JSON.stringify(his.flatmates());
    });
    // Two players from outside take two of the four beds: the other two are the room's to run.
    expect(hers.flatmates()).toHaveLength(2);
    for (const view of hers.flatmates()) expect(view.id).not.toBe('gymbro');
    expect(flatmatesSource(nobody, hers).flatmates()).toBe(hers.flatmates());
    hers.bind(null);
    his.bind(null);
    await Promise.all([ada.room.leave(), bo.room.leave()]);
  }, 30_000);

  it('are not live in a flat whose server has the switch off, so the device’s own are drawn', async () => {
    live = false;
    const flat = await openFlat();
    live = true;
    const ada = await walkIn(test.endpoint, flat, 'Ada', BY_THE_DOOR);
    const hers = new RoomFlatmates();
    hers.bind(ada.room);
    await until('the room is read', () => {
      return (ada.room.state as { household?: { jarMinor: number } }).household !== undefined;
    });
    expect(hers.live).toBe(false);
    expect(flatmatesSource(nobody, hers).flatmates()).toBe(NONE);
    hers.bind(null);
    await ada.room.leave();
  }, 30_000);
});
