/**
 * The client's hold adapter against the real server: two SDK clients in one
 * flat, each with its own `HoldClient`, and no hand-written messages.
 *
 * What it proves end to end: one chair goes to the first asker and the
 * second is told who has it; both adapters' stores show the same hold; the
 * adapter's own asking turns an approach into a settled hold once the
 * raccoon is there; and a release frees the chair for the other player.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HoldClient } from '../../apps/client/src/net/holds.ts';
import { HouseRoom } from '../../apps/server/src/rooms/HouseRoom.js';
import {
  openFlat,
  startServer,
  until,
  walkIn,
  type TestServer,
} from '../../apps/server/src/rooms/testFlat.js';

let test: TestServer;

beforeAll(async () => {
  test = await startServer(HouseRoom);
});

afterAll(async () => {
  await test.stop();
});

/** Beside chair-1, and a few steps from it: near enough to claim, too far to be there. */
const AT_CHAIR = { x: 6.4, z: 1.9 };
const NEAR_CHAIR = { x: 6.4, z: 5.4 };

describe('two hold clients in one real flat', () => {
  it('shares one chair between them the way the server decides', async () => {
    const flat = await openFlat();
    const ada = await walkIn(test.endpoint, flat, 'Ada', AT_CHAIR);
    const bo = await walkIn(test.endpoint, flat, 'Bo', AT_CHAIR);
    const adaHolds = new HoldClient();
    const boHolds = new HoldClient();
    adaHolds.bind(ada.room);
    boHolds.bind(bo.room);

    const first = await adaHolds.claim('chair-1', 'sit');
    expect(first).toMatchObject({ ok: true, objectId: 'chair-1', phase: 'settled' });

    const second = await boHolds.claim('chair-1', 'sit');
    expect(second).toMatchObject({ ok: false, code: 'taken', by: ada.room.sessionId });

    await until('both stores show the chair as hers', () =>
      [adaHolds, boHolds].every(
        (client) => client.holdersOf('chair-1')[0]?.by === ada.room.sessionId,
      ),
    );
    expect(adaHolds.myHold('chair-1')?.phase).toBe('settled');
    expect(boHolds.myHold('chair-1')).toBeNull();

    adaHolds.release('chair-1');
    await until('the chair is free in his store', () => boHolds.holdersOf('chair-1').length === 0);
    const third = await boHolds.claim('chair-1', 'sit');
    expect(third).toMatchObject({ ok: true, phase: 'settled' });

    adaHolds.bind(null);
    boHolds.bind(null);
    await Promise.all([ada.room.leave(), bo.room.leave()]);
  });

  it('settles by itself when the raccoon arrives', async () => {
    const flat = await openFlat();
    const ada = await walkIn(test.endpoint, flat, 'Ada', NEAR_CHAIR);
    const holds = new HoldClient();
    holds.bind(ada.room);

    const asked = await holds.claim('chair-1', 'sit');
    expect(asked).toMatchObject({ ok: true, phase: 'approach' });

    let seq = 0;
    const walk = setInterval(() => {
      seq += 1;
      const z = Math.max(AT_CHAIR.z, NEAR_CHAIR.z - seq * 0.25);
      ada.room.send('pose', { seq, x: AT_CHAIR.x, z, facing: 0, speed: z > AT_CHAIR.z ? 2 : 0 });
    }, 100);
    try {
      await until('the hold settles without another call', () => {
        return holds.myHold('chair-1')?.phase === 'settled';
      });
    } finally {
      clearInterval(walk);
    }

    holds.bind(null);
    await ada.room.leave();
  });
});
