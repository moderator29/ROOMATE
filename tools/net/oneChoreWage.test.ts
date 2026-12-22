/**
 * One chore, one wage, and one day, one bonus, whichever switches are on.
 *
 * The device's own day watch beside a real flat's room, as a player has
 * them. The player holds the sink until the room has watched the washing-up
 * through; the device's own flat counts the same chore; the day ends in
 * both. Whoever pays, the browser's purse and the server's together must be
 * one wage and one bonus fuller.
 */

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PURSE, coins } from '../../packages/content/src/index.ts';
import { HOLD_MESSAGE, HOUSEHOLD_MESSAGE } from '../../packages/shared/src/index.ts';
import { STARTER_PURSE_RULES, simMinutesFor } from '../../packages/sim/src/index.ts';
import { useGameStore } from '../../apps/client/src/game/store.ts';
import { roomHousehold } from '../../apps/client/src/net/household.ts';
import { useDayRecap, watchDays } from '../../apps/client/src/state/dayRecap.ts';
import { useProfile } from '../../apps/client/src/state/profile.ts';
import { Purse } from '../../apps/server/src/purse/service.js';
import { MemoryPurseStore } from '../../apps/server/src/purse/store.js';
import { HouseRoom } from '../../apps/server/src/rooms/HouseRoom.js';
import {
  holdsSeenBy,
  openFlat,
  startServer,
  until,
  walkIn,
  type Player,
  type TestServer,
} from '../../apps/server/src/rooms/testFlat.js';

let active: Purse;
let ahead = 0;

class TestHouse extends HouseRoom {
  protected override purse(): Purse {
    return active;
  }

  protected override nowMs(): number {
    return Date.now() + ahead;
  }
}

let test: TestServer;
let stopWatching: () => void = () => undefined;
const DEVICE_START = coins(100);
const DISHES_MINUTES = 20;

beforeAll(async () => {
  test = await startServer(TestHouse);
});

afterAll(async () => {
  await test.stop();
});

beforeEach(() => {
  const { household } = useGameStore.getState();
  useGameStore.setState({
    clock: { day: 1, minuteOfDay: 600 },
    household: { ...household, cleanliness: 90, choresDone: 0 },
  });
  useProfile.setState({ coinsMinor: DEVICE_START });
  stopWatching = watchDays();
});

afterEach(() => {
  stopWatching();
  roomHousehold.bind(null);
  roomHousehold.takeDay();
});

const deviceGot = (): number => useProfile.getState().coinsMinor - DEVICE_START;

function deviceDoesAChore(): void {
  const { household } = useGameStore.getState();
  useGameStore.setState({ household: { ...household, choresDone: household.choresDone + 1 } });
}

function deviceDayEnds(): void {
  const { day } = useGameStore.getState().clock;
  useGameStore.setState({ clock: { day, minuteOfDay: 1430 } });
  useGameStore.setState({ clock: { day: day + 1, minuteOfDay: 5 } });
}

function skip(simMinutes: number): void {
  let ms = 1000;
  while (simMinutesFor(ms / 1000) < simMinutes + 1) ms += 1000;
  ahead += ms;
}

interface Home {
  readonly player: Player;
  /** How many of each message the room has sent: chores watched through, days ended. */
  readonly seen: { chores: number; days: number };
  readonly serverGot: () => Promise<number>;
}

async function walkHome(options: {
  serverChores: boolean;
  serverHousehold: boolean;
}): Promise<Home> {
  const purse = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES, Date.now, options);
  active = purse;
  const guest = await purse.openGuest();
  const at = { x: 10.8, z: 1.2 };
  const player = await walkIn(test.endpoint, await openFlat(), 'Ada', at, { guest });
  roomHousehold.bind(player.room);
  const seen = { chores: 0, days: 0 };
  player.room.onMessage(HOLD_MESSAGE.choreDone, () => (seen.chores += 1));
  player.room.onMessage(HOUSEHOLD_MESSAGE.dayDone, () => (seen.days += 1));
  await until('the household is read', () => {
    const state = player.room.state as { household?: { jarMinor: number } } | undefined;
    return (state?.household?.jarMinor ?? 0) > 0;
  });
  return {
    player,
    seen,
    serverGot: async () => (await purse.view(guest.playerId)).balanceMinor - PURSE.start,
  };
}

/** Washes up at the sink, seen through by the room and counted by the device. */
async function washUp({ player, seen }: Home): Promise<void> {
  const before = seen.chores;
  player.room.send(HOLD_MESSAGE.claim, {
    requestId: `sink-${String(ahead)}`,
    objectId: 'sink',
    verb: 'wash',
  });
  await until('the sink is hers', () => holdsSeenBy(player)['sink']?.phase === 'settled');
  skip(DISHES_MINUTES);
  await until('the room has watched it through', () => seen.chores > before);
  player.room.send(HOLD_MESSAGE.release, {});
  deviceDoesAChore();
}

async function roomDayEnds({ seen }: Home): Promise<void> {
  const before = seen.days;
  skip(1440);
  await until('the room says the day is done', () => seen.days > before);
}

const lastReported = () => useDayRecap.getState().history.at(-1)?.purseEarned;

describe.each([
  { serverChores: false, serverHousehold: false },
  { serverChores: true, serverHousehold: false },
  { serverChores: false, serverHousehold: true },
  { serverChores: true, serverHousehold: true },
])('chores by the server: $serverChores, the day by the server: $serverHousehold', (options) => {
  const server =
    (options.serverChores ? PURSE.choreWage : 0) + (options.serverHousehold ? PURSE.dayBonus : 0);
  const device = PURSE.choreWage + PURSE.dayBonus - server;

  it('pays one wage and one bonus, and the recap shows both', async () => {
    const home = await walkHome(options);
    await washUp(home);
    await roomDayEnds(home);
    deviceDayEnds();
    expect({ server: await home.serverGot(), device: deviceGot() }).toEqual({ server, device });
    expect(lastReported()).toBe(PURSE.choreWage + PURSE.dayBonus);
    await home.player.room.leave();
  }, 30_000);

  it('and the same when the player goes home before the day ends on the device', async () => {
    const home = await walkHome(options);
    await washUp(home);
    await roomDayEnds(home);
    roomHousehold.bind(null);
    await home.player.room.leave();
    // One more, at home, that no room saw: the device's to pay whatever the switches say.
    deviceDoesAChore();
    deviceDayEnds();
    expect({ server: await home.serverGot(), device: deviceGot() }).toEqual({
      server,
      device: device + PURSE.choreWage,
    });
  }, 30_000);
});

describe('a chore the server has already paid for today', () => {
  it('is not paid by the device instead', async () => {
    const home = await walkHome({ serverChores: true, serverHousehold: false });
    await washUp(home);
    await until('the sink is free', () => holdsSeenBy(home.player)['sink'] === undefined);
    await washUp(home);
    roomHousehold.bind(null);
    await home.player.room.leave();
    deviceDayEnds();
    expect(await home.serverGot()).toBe(PURSE.choreWage);
    // The device's own bonus, and no wage for a chore the server said no to.
    expect(deviceGot()).toBe(PURSE.dayBonus);
  }, 30_000);
});
