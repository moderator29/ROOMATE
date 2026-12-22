/**
 * The client's device adapter against the real server: two SDK clients in
 * one flat, each with its own `DeviceClient`, and no hand-written messages.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DeviceClient } from '../../apps/client/src/net/devices.ts';
import { HouseRoom } from '../../apps/server/src/rooms/HouseRoom.js';
import {
  openFlat,
  startServer,
  until,
  walkIn,
  type TestServer,
} from '../../apps/server/src/rooms/testFlat.js';

class TestHouse extends HouseRoom {
  protected override keepsDevices(): boolean {
    return true;
  }
}

let test: TestServer;

beforeAll(async () => {
  test = await startServer(TestHouse);
});

afterAll(async () => {
  await test.stop();
});

describe('two device clients in one real flat', () => {
  it('agree on what one of them set, and a refusal reaches the one who asked', async () => {
    const flat = await openFlat();
    const ada = await walkIn(test.endpoint, flat, 'Ada', { x: 4.2, z: 3.1 });
    const bo = await walkIn(test.endpoint, flat, 'Bo', { x: 10.8, z: 1.2 });
    const hers = new DeviceClient();
    const his = new DeviceClient();
    hers.bind(ada.room);
    his.bind(bo.room);
    await until('both are live', () => hers.live && his.live);

    expect(await hers.set('fan-living', 2)).toEqual({
      ok: true,
      objectId: 'fan-living',
      setting: 2,
      targetC: hers.all['fan-living']?.targetC,
    });
    await until('both read the fan on 2', () => {
      return hers.all['fan-living']?.setting === 2 && his.all['fan-living']?.setting === 2;
    });
    expect(JSON.stringify(his.all)).toBe(JSON.stringify(hers.all));

    // He is in the kitchen: the living room's fan is not his to set from there.
    expect(await his.set('fan-living', 0)).toMatchObject({ ok: false, code: 'too-far' });
    expect(hers.all['fan-living']?.setting).toBe(2);
    hers.bind(null);
    his.bind(null);
    await Promise.all([ada.room.leave(), bo.room.leave()]);
  }, 30_000);
});
