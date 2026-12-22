/**
 * The household the room keeps, through a real flat.
 *
 * What it proves: everybody in a flat reads one jar and one cleanliness from
 * the room's state; a chore the room watched fills the jar; a sim day that
 * ends clean pays its bonus to whoever was there for it, once; and a day is
 * paid by the device or by the server and never by both.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CHORES, ECONOMY, PURSE, PURSE_SERVER } from '@roomate/content';
import { HOLD_MESSAGE, HOUSEHOLD_MESSAGE, dayDoneSchema, type DayDone } from '@roomate/shared';
import { STARTER_PURSE_RULES, simMinutesFor } from '@roomate/sim';
import { HouseRoom } from './HouseRoom.js';
import { Purse } from '../purse/service.js';
import { MemoryPurseStore } from '../purse/store.js';
import {
  holdsSeenBy,
  openFlat,
  received,
  startServer,
  until,
  walkIn,
  type Flat,
  type Player,
  type TestServer,
} from './testFlat.js';

const serverKeeps = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES, Date.now, {
  serverHousehold: true,
});
const deviceKeeps = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES);

/** Real milliseconds the flats of this file are ahead of the wall clock. */
let ahead = 0;
let active = serverKeeps;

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

const AT_SINK = { x: 10.8, z: 1.2 };

interface Seen {
  live: boolean;
  jarMinor: number;
  cleanliness: number;
  choresDone: number;
}

function householdSeenBy(player: Player): Seen | undefined {
  const state = player.room.state as { household?: Seen; calendar?: unknown } | undefined;
  const seen = state?.household;
  return seen === undefined
    ? undefined
    : {
        live: seen.live,
        jarMinor: seen.jarMinor,
        cleanliness: seen.cleanliness,
        choresDone: seen.choresDone,
      };
}

interface Calendar {
  day: number;
  minuteOfDay: number;
}

function clockSeenBy(player: Player): Calendar {
  const state = player.room.state as { calendar?: Calendar } | undefined;
  return { day: state?.calendar?.day ?? 0, minuteOfDay: state?.calendar?.minuteOfDay ?? 0 };
}

function days(player: Player): DayDone[] {
  return received(player, HOUSEHOLD_MESSAGE.dayDone).map((payload) => dayDoneSchema.parse(payload));
}

async function moveIn(
  purse: Purse,
  name: string,
  flat?: Flat,
): Promise<{ player: Player; playerId: string; flat: Flat }> {
  active = purse;
  const guest = await purse.openGuest();
  const home = flat ?? (await openFlat());
  const player = await walkIn(test.endpoint, home, name, AT_SINK, { guest });
  await until('the household is read', () => (householdSeenBy(player)?.jarMinor ?? 0) > 0);
  return { player, playerId: guest.playerId, flat: home };
}

/** Jump the flats' clocks to a few sim minutes past the coming midnight. Answers the day that ended. */
async function pastMidnight(player: Player): Promise<number> {
  const before = clockSeenBy(player);
  ahead += realMsFor(1440 - before.minuteOfDay + 3);
  await until('the new day is seen', () => clockSeenBy(player).day === before.day + 1);
  return before.day;
}

const dayBonusAsk = (intentId: string) => ({
  intentId,
  kind: 'earn' as const,
  what: { type: 'day-bonus', id: 'day-1' },
});

describe('one household for the flat', () => {
  it('shows every flatmate the same jar and the same flat, and says whose numbers they are', async () => {
    const a = await moveIn(serverKeeps, 'Ada');
    const b = await moveIn(serverKeeps, 'Bo', a.flat);
    const first = householdSeenBy(a.player);
    expect(first).toMatchObject({ live: true, jarMinor: ECONOMY.startBalance, choresDone: 0 });
    expect(first?.cleanliness).toBeLessThanOrEqual(ECONOMY.startCleanliness);
    expect(householdSeenBy(b.player)).toEqual(householdSeenBy(a.player));

    // Two raccoons for five sim hours: the flat is dirtier, for both of them alike.
    ahead += realMsFor(300);
    const expected = ECONOMY.startCleanliness - ECONOMY.cleanlinessDropPerOccupantHour * 2 * 5;
    await until('the flat gets dirtier', () => {
      const seen = householdSeenBy(a.player)?.cleanliness ?? 100;
      return Math.abs(seen - expected) <= 2;
    });
    await until('both read the same', () => {
      return householdSeenBy(b.player)?.cleanliness === householdSeenBy(a.player)?.cleanliness;
    });
    await Promise.all([a.player.room.leave(), b.player.room.leave()]);
  }, 30_000);

  it('puts a watched chore’s reward in the jar and cleans the flat', async () => {
    const dishes = CHORES.find((chore) => chore.id === 'dishes');
    if (dishes === undefined) throw new Error('no dishes chore');
    const { player } = await moveIn(serverKeeps, 'Cy');
    const before = householdSeenBy(player);
    player.room.send(HOLD_MESSAGE.claim, { requestId: 'jar-1', objectId: 'sink', verb: 'wash' });
    await until('the sink is theirs', () => holdsSeenBy(player)['sink']?.phase === 'settled');
    ahead += realMsFor(22);
    await until('the jar is fuller', () => {
      return householdSeenBy(player)?.jarMinor === ECONOMY.startBalance + dishes.reward;
    });
    const after = householdSeenBy(player);
    expect(after?.choresDone).toBe(1);
    expect(after?.cleanliness).toBeGreaterThan(before?.cleanliness ?? 100);
    await player.room.leave();
  }, 30_000);

  it('marks the numbers as notes only when the device still keeps the household', async () => {
    const { player } = await moveIn(deviceKeeps, 'Di');
    expect(householdSeenBy(player)).toMatchObject({ live: false, jarMinor: ECONOMY.startBalance });
    await player.room.leave();
  }, 30_000);
});

describe('a day that ends clean', () => {
  it('pays the bonus to who was there for it, once, and not to a walk-in at midnight', async () => {
    const early = await moveIn(serverKeeps, 'Eve');
    // Late enough that the newcomer is there for less of the day than the bonus asks.
    const lateBy = Math.floor(PURSE_SERVER.dayBonusPresentMinutes / 2);
    const morning = clockSeenBy(early.player);
    const jump = Math.max(0, 1440 - morning.minuteOfDay - lateBy);
    ahead += realMsFor(jump);
    await until('the evening is seen', () => {
      return clockSeenBy(early.player).minuteOfDay >= morning.minuteOfDay + jump;
    });
    const late = await moveIn(serverKeeps, 'Fay', early.flat);

    const day = await pastMidnight(early.player);
    await until('both are told the day ended', () => {
      return days(early.player).length === 1 && days(late.player).length === 1;
    });
    expect(days(early.player)[0]).toEqual({
      day,
      clean: true,
      paid: true,
      amountMinor: PURSE.dayBonus,
    });
    expect(days(late.player)[0]).toEqual({ day, clean: true, paid: false, amountMinor: 0 });
    const view = await serverKeeps.view(early.playerId);
    expect(view.balanceMinor).toBe(PURSE.start + PURSE.dayBonus);
    expect(view.entries[0]).toMatchObject({ kind: 'earn', type: 'day-bonus' });
    expect((await serverKeeps.view(late.playerId)).balanceMinor).toBe(PURSE.start);

    // The flat's next day ends minutes of real time later: the same sim day of her purse's life.
    await pastMidnight(early.player);
    await until('the second day ends', () => days(early.player).length === 2);
    expect(days(early.player)[1]).toMatchObject({ day: day + 1, paid: false, amountMinor: 0 });
    expect((await serverKeeps.view(early.playerId)).balanceMinor).toBe(
      PURSE.start + PURSE.dayBonus,
    );
    await Promise.all([early.player.room.leave(), late.player.room.leave()]);
  }, 30_000);

  it('pays nothing for a day the flat ended grimy, and says so', async () => {
    const flat = await openFlat();
    const crowd = [];
    for (const name of ['Gus', 'Hal', 'Ida', 'Jo'])
      crowd.push(await moveIn(serverKeeps, name, flat));
    const first = crowd[0];
    if (first === undefined) throw new Error('nobody moved in');
    // Four raccoons and no chores: grimy by the third night.
    for (let night = 1; night <= 3; night += 1) {
      await pastMidnight(first.player);
      await until(`night ${String(night)} ends`, () => days(first.player).length === night);
    }
    const third = days(first.player)[2];
    expect(third).toMatchObject({ clean: false, paid: false, amountMinor: 0 });
    await Promise.all(crowd.map((one) => one.player.room.leave()));
  }, 40_000);
});

describe('one day, one payer', () => {
  it('when the server pays the day, the device cannot ask for the bonus as well', async () => {
    const { player, playerId } = await moveIn(serverKeeps, 'Kit');
    const asked = await serverKeeps.intent(playerId, dayBonusAsk('device-day-bonus-1'));
    expect(asked).toMatchObject({ ok: false, code: 'unknown' });
    expect((await serverKeeps.view(playerId)).balanceMinor).toBe(PURSE.start);
    await player.room.leave();
  }, 30_000);

  it('when the device pays the day, the room tells the day and pays nothing', async () => {
    const { player, playerId } = await moveIn(deviceKeeps, 'Lu');
    const day = await pastMidnight(player);
    await until('the day ends', () => days(player).length === 1);
    expect(days(player)[0]).toEqual({ day, clean: true, paid: false, amountMinor: 0 });
    expect((await deviceKeeps.view(playerId)).balanceMinor).toBe(PURSE.start);

    const asked = await deviceKeeps.intent(playerId, dayBonusAsk('device-day-bonus-2'));
    expect(asked).toMatchObject({ ok: true });
    expect((await deviceKeeps.view(playerId)).balanceMinor).toBe(PURSE.start + PURSE.dayBonus);
    await player.room.leave();
  }, 30_000);
});
