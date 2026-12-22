/**
 * One day, one bonus.
 *
 * The device's own day watch and a real flat's room, side by side, as a
 * player has them: the device writes its bonus into the browser's purse, the
 * room writes its bonus into the server's. Whoever pays, the two purses
 * together must be exactly one bonus fuller.
 */

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PURSE, coins } from '../../packages/content/src/index.ts';
import { HOUSEHOLD_MESSAGE, dayDoneSchema, type DayDone } from '../../packages/shared/src/index.ts';
import { STARTER_PURSE_RULES, simMinutesFor } from '../../packages/sim/src/index.ts';
import { useGameStore } from '../../apps/client/src/game/store.ts';
import { roomHousehold } from '../../apps/client/src/net/household.ts';
import { useDayRecap, watchDays } from '../../apps/client/src/state/dayRecap.ts';
import { useProfile } from '../../apps/client/src/state/profile.ts';
import { Purse } from '../../apps/server/src/purse/service.js';
import { MemoryPurseStore } from '../../apps/server/src/purse/store.js';
import { HouseRoom } from '../../apps/server/src/rooms/HouseRoom.js';
import {
  openFlat,
  startServer,
  until,
  walkIn,
  type Player,
  type TestServer,
} from '../../apps/server/src/rooms/testFlat.js';

const serverPays = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES, Date.now, {
  serverHousehold: true,
});
const devicePays = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES);

let active = serverPays;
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
    household: { ...household, cleanliness: 90 },
  });
  useProfile.setState({ coinsMinor: DEVICE_START });
  stopWatching = watchDays();
});

afterEach(() => {
  stopWatching();
  roomHousehold.bind(null);
  roomHousehold.takeBonusPaidMinor();
});

/** The device's own clock runs over midnight, with the flat clean. */
function deviceDayEnds(): void {
  const { day } = useGameStore.getState().clock;
  useGameStore.setState({ clock: { day, minuteOfDay: 1430 } });
  useGameStore.setState({ clock: { day: day + 1, minuteOfDay: 5 } });
}

const deviceGot = (): number => useProfile.getState().coinsMinor - DEVICE_START;

interface Home {
  readonly player: Player;
  /** Every `dayDone` the room sent, in order. */
  readonly days: DayDone[];
  readonly serverGot: () => Promise<number>;
}

async function walkHome(purse: Purse): Promise<Home> {
  active = purse;
  const guest = await purse.openGuest();
  const player = await walkIn(
    test.endpoint,
    await openFlat(),
    'Ada',
    { x: 10.8, z: 1.2 },
    { guest },
  );
  roomHousehold.bind(player.room);
  const days: DayDone[] = [];
  player.room.onMessage(HOUSEHOLD_MESSAGE.dayDone, (payload: unknown) => {
    days.push(dayDoneSchema.parse(payload));
  });
  await until('the household is read', () => {
    const state = player.room.state as { household?: { jarMinor: number } } | undefined;
    return (state?.household?.jarMinor ?? 0) > 0;
  });
  return {
    player,
    days,
    serverGot: async () => (await purse.view(guest.playerId)).balanceMinor - PURSE.start,
  };
}

/** The room's clock runs over midnight. Answers what the player was told. */
async function roomDayEnds({ days }: Home): Promise<DayDone> {
  const before = days.length;
  let ms = 1000;
  while (simMinutesFor(ms / 1000) < 1445) ms += 1000;
  ahead += ms;
  await until('the room says the day is done', () => days.length > before);
  const done = days[before];
  if (done === undefined) throw new Error('unreachable: the wait above saw it');
  return done;
}

describe('a clean day ends for a player who has a purse on the server', () => {
  it('the server pays: the device adds nothing, and the recap shows what the server paid', async () => {
    const home = await walkHome(serverPays);
    expect(await roomDayEnds(home)).toMatchObject({ paid: true, amountMinor: PURSE.dayBonus });
    deviceDayEnds();
    expect({ server: await home.serverGot(), device: deviceGot() }).toEqual({
      server: PURSE.dayBonus,
      device: 0,
    });
    expect(useDayRecap.getState().history.at(-1)?.purseEarned).toBe(PURSE.dayBonus);
    await home.player.room.leave();
  }, 30_000);

  it('the device’s midnight comes first: it still leaves the bonus to the server', async () => {
    const home = await walkHome(serverPays);
    deviceDayEnds();
    expect(deviceGot()).toBe(0);
    await roomDayEnds(home);
    expect(await home.serverGot()).toBe(PURSE.dayBonus);
    await home.player.room.leave();
  }, 30_000);

  it('paid by the room and then gone home: the same day is not paid again by the device', async () => {
    const home = await walkHome(serverPays);
    await roomDayEnds(home);
    roomHousehold.bind(null);
    await home.player.room.leave();
    deviceDayEnds();
    expect({ server: await home.serverGot(), device: deviceGot() }).toEqual({
      server: PURSE.dayBonus,
      device: 0,
    });
    // The next day is the device's own again, with nobody else to pay it.
    deviceDayEnds();
    expect(deviceGot()).toBe(PURSE.dayBonus);
  }, 30_000);

  it('and not after walking out of the flat screen and back in on the same day', async () => {
    const home = await walkHome(serverPays);
    await roomDayEnds(home);
    roomHousehold.bind(null);
    await home.player.room.leave();
    stopWatching();
    stopWatching = watchDays();
    deviceDayEnds();
    expect(deviceGot()).toBe(0);
  }, 30_000);

  it('the server’s switch is off, as today: the device pays, once', async () => {
    const home = await walkHome(devicePays);
    expect(await roomDayEnds(home)).toMatchObject({ paid: false, amountMinor: 0 });
    deviceDayEnds();
    expect({ server: await home.serverGot(), device: deviceGot() }).toEqual({
      server: 0,
      device: PURSE.dayBonus,
    });
    await home.player.room.leave();
  }, 30_000);
});

describe('a clean day ends with no room at all', () => {
  it('the device pays, once', () => {
    deviceDayEnds();
    expect(deviceGot()).toBe(PURSE.dayBonus);
  });
});
