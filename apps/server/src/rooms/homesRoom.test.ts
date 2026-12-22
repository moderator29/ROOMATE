/**
 * A flat's room is the home it was opened as, and everybody in it is told.
 *
 * Two homes on one server: the present flat, and one whose every spot lies
 * outside it. In each a real client walks from thing to thing, sits down,
 * opens the fridge and shares the place with the room's flatmates, all by
 * that home's own data. Then the rule for a home this server cannot serve,
 * and for flatmates whose clients do not agree which home it is.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FLAT_3B, type ApartmentDef } from '@roomate/content';
import {
  CLIENT_MESSAGE,
  DEVICE_MESSAGE,
  HOLD_MESSAGE,
  HOME_MESSAGE,
  PRESENCE_MESSAGE,
  homeInsteadSchema,
} from '@roomate/shared';
import { STARTER_PURSE_RULES, buildObstacles, interactSpot, isWalkable } from '@roomate/sim';
import { HouseRoom } from './HouseRoom.js';
import { Homes } from '../home/homes.js';
import { MemoryHomeStore } from '../home/store.js';
import { Purse } from '../purse/service.js';
import { MemoryPurseStore } from '../purse/store.js';
import {
  holdsSeenBy,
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
import { ANNEXE } from './testHomes.js';
import { pathBetween, wallsOf } from './testWalk.js';

const purse = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES, Date.now, {
  serverHousehold: true,
});
const homes = new Homes(new MemoryHomeStore());

class TestHouse extends HouseRoom {
  protected override servedHome(id: string): ApartmentDef | null {
    return id === ANNEXE.id ? ANNEXE : super.servedHome(id);
  }

  protected override runsFlatmates(): boolean {
    return true;
  }

  protected override keepsDevices(): boolean {
    return true;
  }

  protected override purse(): Purse {
    return purse;
  }

  protected override homes(): Homes {
    return homes;
  }

  /** A bot crosses a room in a few poses. Walls and bounds are the real room's. */
  protected override poseMaxSpeed(): number {
    return 10_000;
  }
}

let test: TestServer;

beforeAll(async () => {
  test = await startServer(TestHouse);
});

afterAll(async () => {
  await test.stop();
});

interface Spot {
  readonly x: number;
  readonly z: number;
}

const homeSeenBy = (player: Player): string | undefined =>
  (player.room.state as { home?: string } | undefined)?.home;

const at = (player: Player): Spot | undefined => playersSeenBy(player)[player.room.sessionId];

const near = (a: Spot | undefined, b: Spot): boolean =>
  a !== undefined && Math.hypot(a.x - b.x, a.z - b.z) < 0.02;

/** Where a home stands somebody who has just come in. */
const atItsDoor = (player: Player, home: ApartmentDef): boolean =>
  home.spawnPoints.some((spot) => near(at(player), spot));

function thing(home: ApartmentDef, id: string): ApartmentDef['objects'][number] {
  const found = home.objects.find((object) => object.id === id);
  if (found === undefined) throw new Error(`${home.id} has no ${id}`);
  return found;
}

/** In by the door: a client that names the home it draws, and nowhere it stands. */
async function comeIn(flat: Flat, name: string, home?: string, pose?: Spot): Promise<Player> {
  const player = await walkIn(test.endpoint, flat, name, pose, home === undefined ? {} : { home });
  await until('they are in', () => at(player) !== undefined);
  return player;
}

const instead = (player: Player) =>
  received(player, HOME_MESSAGE.instead).map((payload) => homeInsteadSchema.parse(payload));

describe.each([FLAT_3B, ANNEXE])('a flat opened as $id', (home) => {
  it('stands a joiner on its own floor, and walks them to every thing it has', async () => {
    const player = await comeIn(await openFlat(home.id), 'Ada', home.id);
    expect(homeSeenBy(player)).toBe(home.id);
    const start = at(player);
    expect(atItsDoor(player, home)).toBe(true);
    expect(instead(player)).toEqual([]);

    const walls = wallsOf(home);
    let here: Spot = start ?? { x: 0, z: 0 };
    let seq = 0;
    for (const object of home.objects.filter((one) => one.interactAt !== undefined)) {
      const spot = interactSpot(object);
      for (const leg of pathBetween(home, walls, here, spot)) {
        seq += 1;
        player.room.send(PRESENCE_MESSAGE.pose, { seq, ...leg, facing: 0, speed: 2 });
        await settle(30);
      }
      await until(`${object.id} is reached`, () => near(at(player), spot));
      here = spot;
    }
    await player.room.leave();
  }, 60_000);

  it('holds its seats and opens its fridge where they stand, not where another home’s do', async () => {
    const chair = interactSpot(thing(home, 'chair-1'));
    const player = await comeIn(await openFlat(home.id), 'Ada', home.id, chair);
    player.room.send(HOLD_MESSAGE.claim, { requestId: 'c1', objectId: 'chair-1', verb: 'sit' });
    await until('the chair is hers', () => holdsSeenBy(player)['chair-1']?.phase === 'settled');
    await player.room.leave();

    const fridge = interactSpot(thing(home, 'fridge'));
    const hungry = await comeIn(await openFlat(home.id), 'Bo', home.id, fridge);
    hungry.room.send(CLIENT_MESSAGE.interact, { objectId: 'fridge', verb: 'open' });
    await until('the fridge opens', () => {
      return (hungry.room.state as { fridge?: { open: boolean } }).fridge?.open === true;
    });
    await hungry.room.leave();
  }, 30_000);

  it('keeps its flatmates on its own floor', async () => {
    const player = await comeIn(await openFlat(home.id), 'Ada', home.id);
    const mates = () =>
      Object.values(
        (
          player.room.state as {
            flatmates?: { toJSON: () => Record<string, { atX: number; atZ: number }> };
          }
        ).flatmates?.toJSON() ?? {},
      );
    await until('the flatmates are in', () => mates().length > 0);
    await settle(1500);
    const floor = buildObstacles(home);
    for (const mate of mates()) {
      expect(isWalkable(mate.atX, mate.atZ, 0, { ...floor, boxes: [] })).toBe(true);
      expect(mate.atX).toBeGreaterThanOrEqual(Math.min(...home.rooms.map((room) => room.x[0])));
      expect(mate.atX).toBeLessThanOrEqual(Math.max(...home.rooms.map((room) => room.x[1])));
    }
    await player.room.leave();
  }, 30_000);

  it('is as big as its own floor and no bigger', async () => {
    const player = await comeIn(await openFlat(home.id), 'Ada', home.id);
    const beyond = { x: home.width + 6, z: 2 };
    player.room.send(PRESENCE_MESSAGE.pose, { seq: 1, ...beyond, facing: 0, speed: 1 });
    await settle(400);
    expect(at(player)?.x).toBeLessThanOrEqual(home.width + 1);
    await player.room.leave();
  }, 30_000);
});

describe('a home this server cannot serve', () => {
  it('opens as the present flat for everybody, and says so to the one who asked', async () => {
    const flat = await openFlat('loft-not-built');
    const ada = await comeIn(flat, 'Ada', 'loft-not-built', { x: 12, z: 3 });
    const bo = await comeIn(flat, 'Bo', FLAT_3B.id);
    for (const player of [ada, bo]) expect(homeSeenBy(player)).toBe(FLAT_3B.id);
    await until('Ada is told', () => instead(ada).length === 1);
    expect(instead(ada)).toEqual([
      { asked: 'loft-not-built', home: FLAT_3B.id, why: 'not-served' },
    ]);
    expect(instead(bo)).toEqual([]);
    // Where she stood was a spot on the floor she was drawing. In this one she comes in by the door.
    expect(atItsDoor(ada, FLAT_3B)).toBe(true);
    // And they see each other in the one flat.
    await until('they see each other', () => Object.keys(playersSeenBy(ada)).length === 2);
    await Promise.all([ada.room.leave(), bo.room.leave()]);
  }, 30_000);
});

describe('flatmates whose clients do not agree which home it is', () => {
  it('are all in the one it was opened as', async () => {
    const flat = await openFlat(ANNEXE.id);
    const ada = await comeIn(flat, 'Ada', ANNEXE.id);
    const bo = await comeIn(flat, 'Bo', FLAT_3B.id, { x: 6.4, z: 1.9 });
    for (const player of [ada, bo]) expect(homeSeenBy(player)).toBe(ANNEXE.id);
    await until('Bo is told', () => instead(bo).length === 1);
    expect(instead(bo)).toEqual([{ asked: FLAT_3B.id, home: ANNEXE.id, why: 'already-open' }]);
    expect(instead(ada)).toEqual([]);
    expect(atItsDoor(bo, ANNEXE)).toBe(true);
    await Promise.all([ada.room.leave(), bo.room.leave()]);
  }, 30_000);

  it('a client from before homes had names is let into the present flat and no other', async () => {
    const old = await comeIn(await openFlat(), 'Vi', undefined, { x: 6.4, z: 1.9 });
    expect(near(at(old), { x: 6.4, z: 1.9 })).toBe(true);
    await old.room.leave();
    const annexe = await openFlat(ANNEXE.id);
    await expect(walkIn(test.endpoint, annexe, 'Vi', { x: 6.4, z: 1.9 })).rejects.toThrow(
      /newer version/,
    );
  }, 30_000);
});

describe('a household that moves between homes', () => {
  it('keeps its jar, and leaves each home’s devices to that home', async () => {
    const owner = await purse.openGuest();
    const visit = async (home: ApartmentDef): Promise<Player> => {
      const fan = interactSpot(thing(home, 'sofa'));
      const player = await walkIn(test.endpoint, await openFlat(home.id), 'Ada', fan, {
        guest: owner,
        home: home.id,
      });
      await until('the home is kept', () => {
        return (player.room.state as { household?: { saved: boolean } }).household?.saved === true;
      });
      return player;
    };
    const fanOf = (player: Player): number | undefined =>
      (
        player.room.state as {
          devices?: { get: (id: string) => { setting: number } | undefined };
        }
      ).devices?.get('fan-living')?.setting;

    const first = await visit(FLAT_3B);
    const asFound = fanOf(first);
    const turned = asFound === 3 ? 1 : 3;
    first.room.send(DEVICE_MESSAGE.set, { objectId: 'fan-living', setting: turned });
    await until('the fan is turned', () => fanOf(first) === turned);
    await leaveAndClose(first);

    const away = await visit(ANNEXE);
    expect(fanOf(away)).toBe(asFound);
    await leaveAndClose(away);
  }, 30_000);
});

/** Out, and the room closed behind them, so the household is handed back. */
async function leaveAndClose(player: Player): Promise<void> {
  const { roomId } = player.room;
  await player.room.leave();
  await settle(100);
  const { matchMaker } = await import('@colyseus/core');
  await matchMaker.getLocalRoomById(roomId)?.disconnect();
  await settle(200);
}
