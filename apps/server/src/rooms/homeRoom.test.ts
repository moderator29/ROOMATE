/**
 * A household that outlives its room, Coin into its jar, and rent day,
 * through real flats.
 *
 * What it proves: the owner's household is there the next time a flat is
 * opened, with its own clock where it stopped; one home is kept by one room
 * at a time; Coin goes from a purse into a saved jar once per press and
 * never into a jar that would be lost; and on rent day the jar pays first,
 * the flatmates who are home split the rest from their purses, somebody
 * covers for the one who is short, and nobody is charged for a rent that
 * cannot be paid.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { matchMaker } from '@colyseus/core';
import { ECONOMY, PURSE, coins } from '@roomate/content';
import {
  HOUSEHOLD_MESSAGE,
  jarPaidSchema,
  rentDoneSchema,
  type JarPaid,
  type RentDone,
} from '@roomate/shared';
import { STARTER_PURSE_RULES, simMinutesFor, type PurseRules } from '@roomate/sim';
import { HouseRoom } from './HouseRoom.js';
import { Homes } from '../home/homes.js';
import { homeIdOf } from '../home/record.js';
import { MemoryHomeStore } from '../home/store.js';
import { Purse } from '../purse/service.js';
import { MemoryPurseStore } from '../purse/store.js';
import {
  openFlat,
  received,
  startServer,
  until,
  walkIn,
  type Flat,
  type Player,
  type TestServer,
} from './testFlat.js';

/** A windfall for the tests that need a flatmate who can pay rent. */
const WINDFALL = coins(600);
const RULES: PurseRules = {
  ...STARTER_PURSE_RULES,
  earn: {
    ...STARTER_PURSE_RULES.earn,
    windfall: () => ({ ok: true, amountMinor: WINDFALL, label: 'A windfall' }),
  },
};

const homeStore = new MemoryHomeStore();
const homes = new Homes(homeStore);
const serverKeeps = new Purse(new MemoryPurseStore(), RULES, Date.now, { serverHousehold: true });
const deviceKeeps = new Purse(new MemoryPurseStore(), RULES);

/** Real milliseconds the flats of this file are ahead of the wall clock. */
let ahead = 0;
let active = serverKeeps;

const opened = new WeakMap<object, number>();

class TestHouse extends HouseRoom {
  protected override purse(): Purse {
    return active;
  }

  protected override homes(): Homes {
    return homes;
  }

  /** Each flat starts on its own day one, however far earlier tests moved the clock. */
  protected override nowMs(): number {
    let base = opened.get(this);
    if (base === undefined) {
      base = ahead;
      opened.set(this, base);
    }
    return Date.now() + ahead - base;
  }
}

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

const IN_THE_KITCHEN = { x: 10.8, z: 1.2 };

interface Seen {
  live: boolean;
  saved: boolean;
  jarMinor: number;
  cleanliness: number;
  rentPaidThroughDay: number;
  lateFeesMinor: number;
}
interface Calendar {
  day: number;
  minuteOfDay: number;
}

function householdSeenBy(player: Player): Seen | undefined {
  const seen = (player.room.state as { household?: Seen } | undefined)?.household;
  return seen === undefined
    ? undefined
    : {
        live: seen.live,
        saved: seen.saved,
        jarMinor: seen.jarMinor,
        cleanliness: seen.cleanliness,
        rentPaidThroughDay: seen.rentPaidThroughDay,
        lateFeesMinor: seen.lateFeesMinor,
      };
}

function clockSeenBy(player: Player): Calendar {
  const seen = (player.room.state as { calendar?: Calendar } | undefined)?.calendar;
  return { day: seen?.day ?? 0, minuteOfDay: seen?.minuteOfDay ?? 0 };
}

interface Guest {
  readonly playerId: string;
  readonly secret: string;
}

async function comeHome(guest: Guest | null, name: string, flat: Flat): Promise<Player> {
  const player = await walkIn(
    test.endpoint,
    flat,
    name,
    IN_THE_KITCHEN,
    guest === null ? {} : { guest },
  );
  await until('the household is read', () => (householdSeenBy(player)?.jarMinor ?? 0) > 0);
  return player;
}

async function shut(flat: Flat): Promise<void> {
  await matchMaker.getLocalRoomById(flat.roomId).disconnect();
}

let press = 0;
async function payIn(player: Player, amountMinor: number, intentId?: string): Promise<JarPaid> {
  press += 1;
  const id = intentId ?? `jar-press-${String(press)}`;
  const before = received(player, HOUSEHOLD_MESSAGE.jarPaid).length;
  player.room.send(HOUSEHOLD_MESSAGE.jarPay, { intentId: id, amountMinor });
  await until(`an answer to ${id}`, () => {
    return received(player, HOUSEHOLD_MESSAGE.jarPaid).length > before;
  });
  return jarPaidSchema.parse(received(player, HOUSEHOLD_MESSAGE.jarPaid).at(-1));
}

function rents(player: Player): RentDone[] {
  return received(player, HOUSEHOLD_MESSAGE.rentDone).map((payload) =>
    rentDoneSchema.parse(payload),
  );
}

async function windfall(purse: Purse, playerId: string): Promise<void> {
  const answer = await purse.intent(playerId, {
    intentId: `windfall-${playerId}`,
    kind: 'earn',
    what: { type: 'windfall', id: 'test' },
  });
  expect(answer).toMatchObject({ ok: true });
}

/** Jump the flats' clocks to three sim minutes into `day`. */
async function jumpToDay(player: Player, day: number): Promise<void> {
  const now = clockSeenBy(player);
  ahead += realMsFor((day - now.day) * 1440 - now.minuteOfDay + 3);
  await until(`day ${String(day)} is seen`, () => clockSeenBy(player).day === day);
}

describe('a household that outlives its room', () => {
  it('is there the next time the owner opens a flat, with its clock where it stopped', async () => {
    active = serverKeeps;
    const owner = await serverKeeps.openGuest();
    const first = await openFlat();
    const there = await comeHome(owner, 'Ada', first);
    expect(householdSeenBy(there)).toMatchObject({
      live: true,
      saved: true,
      jarMinor: ECONOMY.startBalance,
    });
    expect(await payIn(there, coins(50))).toMatchObject({ ok: true, replayed: false });

    // An evening passes: the flat gets dirtier and the clock moves on.
    ahead += realMsFor(360);
    await until('the evening is seen', () => clockSeenBy(there).minuteOfDay >= 7 * 60 + 360);
    await until('the flat is seen to be dirtier', () => {
      return (householdSeenBy(there)?.cleanliness ?? 100) <= ECONOMY.startCleanliness - 3;
    });
    const left = householdSeenBy(there);
    const leftAt = clockSeenBy(there);
    await there.room.leave();
    await shut(first);

    // A long while later, a new flat with a new code.
    ahead += realMsFor(1440 * 3);
    const second = await openFlat();
    const back = await comeHome(owner, 'Ada', second);
    const found = householdSeenBy(back);
    expect(found).toMatchObject({ saved: true, jarMinor: ECONOMY.startBalance + coins(50) });
    expect(Math.abs((found?.cleanliness ?? 0) - (left?.cleanliness ?? 100))).toBeLessThanOrEqual(1);
    // The flat's own time stood still while nobody was home.
    const now = clockSeenBy(back);
    expect(now.day).toBe(leftAt.day);
    expect(now.minuteOfDay - leftAt.minuteOfDay).toBeGreaterThanOrEqual(0);
    expect(now.minuteOfDay - leftAt.minuteOfDay).toBeLessThan(30);
    await back.room.leave();
    await shut(second);
  }, 30_000);

  it('is kept by one room at a time: a second flat for the same owner keeps notes of its own', async () => {
    active = serverKeeps;
    const owner = await serverKeeps.openGuest();
    const first = await openFlat();
    const there = await comeHome(owner, 'Bo', first);
    expect(await payIn(there, coins(20))).toMatchObject({ ok: true });

    const second = await openFlat();
    const twin = await comeHome(owner, 'Bo', second);
    expect(householdSeenBy(twin)).toMatchObject({ saved: false, jarMinor: ECONOMY.startBalance });
    // Coin put in a jar that is not kept would be lost, so it is not taken.
    const balance = (await serverKeeps.view(owner.playerId)).balanceMinor;
    expect(await payIn(twin, coins(20))).toMatchObject({ ok: false, code: 'not-open' });
    expect((await serverKeeps.view(owner.playerId)).balanceMinor).toBe(balance);
    await Promise.all([there.room.leave(), twin.room.leave()]);
    await shut(first);
    await shut(second);
  }, 30_000);

  it('is the owner’s: a flatmate who opens a flat first gets a household of their own', async () => {
    active = serverKeeps;
    const owner = await serverKeeps.openGuest();
    const mate = await serverKeeps.openGuest();
    const first = await openFlat();
    const there = await comeHome(owner, 'Cy', first);
    const along = await comeHome(mate, 'Di', first);
    expect(await payIn(along, coins(30))).toMatchObject({ ok: true });
    await until('the owner sees the jar', () => {
      return householdSeenBy(there)?.jarMinor === ECONOMY.startBalance + coins(30);
    });
    await Promise.all([there.room.leave(), along.room.leave()]);
    await shut(first);

    const second = await openFlat();
    const alone = await comeHome(mate, 'Di', second);
    expect(householdSeenBy(alone)).toMatchObject({ saved: true, jarMinor: ECONOMY.startBalance });
    await alone.room.leave();
    await shut(second);
  }, 30_000);
});

describe('Coin into the jar', () => {
  it('moves from the purse to the jar once for one press, with a ledger line', async () => {
    active = serverKeeps;
    const owner = await serverKeeps.openGuest();
    const flat = await openFlat();
    const there = await comeHome(owner, 'Eve', flat);

    const paid = await payIn(there, coins(40), 'jar-once-0001');
    expect(paid).toEqual({
      ok: true,
      intentId: 'jar-once-0001',
      replayed: false,
      amountMinor: coins(40),
      jarMinor: ECONOMY.startBalance + coins(40),
      balanceMinor: PURSE.start - coins(40),
    });
    const again = await payIn(there, coins(40), 'jar-once-0001');
    expect(again).toMatchObject({
      ok: true,
      replayed: true,
      jarMinor: paid.ok ? paid.jarMinor : 0,
    });
    await until('everybody sees the jar', () => {
      return householdSeenBy(there)?.jarMinor === ECONOMY.startBalance + coins(40);
    });

    const view = await serverKeeps.view(owner.playerId);
    expect(view.balanceMinor).toBe(PURSE.start - coins(40));
    expect(view.entries[0]).toMatchObject({
      type: 'jar',
      id: homeIdOf(owner.playerId),
      amountMinor: -coins(40),
    });
    // The same id for a different amount is not the same press.
    expect(await payIn(there, coins(41), 'jar-once-0001')).toMatchObject({
      ok: false,
      code: 'mismatch',
    });
    await there.room.leave();
    await shut(flat);
  }, 30_000);

  it('refuses more than the purse holds and amounts outside what one payment may be', async () => {
    active = serverKeeps;
    const owner = await serverKeeps.openGuest();
    const flat = await openFlat();
    const there = await comeHome(owner, 'Fay', flat);
    expect(await payIn(there, PURSE.start + 1)).toMatchObject({ ok: false, code: 'short' });
    expect(await payIn(there, 1)).toMatchObject({ ok: false, code: 'invalid' });
    expect(householdSeenBy(there)?.jarMinor).toBe(ECONOMY.startBalance);
    expect((await serverKeeps.view(owner.playerId)).balanceMinor).toBe(PURSE.start);
    await there.room.leave();
    await shut(flat);
  }, 30_000);

  it('takes nothing from a visitor’s pocket money, or while the device keeps the household', async () => {
    active = serverKeeps;
    const owner = await serverKeeps.openGuest();
    const flat = await openFlat();
    const there = await comeHome(owner, 'Gus', flat);
    const visitor = await comeHome(null, 'Hal', flat);
    expect(await payIn(visitor, coins(5))).toMatchObject({ ok: false, code: 'not-open' });
    await Promise.all([there.room.leave(), visitor.room.leave()]);
    await shut(flat);

    active = deviceKeeps;
    const other = await deviceKeeps.openGuest();
    const theirs = await openFlat();
    const home = await comeHome(other, 'Ida', theirs);
    expect(householdSeenBy(home)).toMatchObject({ live: false, saved: false });
    expect(await payIn(home, coins(5))).toMatchObject({ ok: false, code: 'not-open' });
    expect((await deviceKeeps.view(other.playerId)).balanceMinor).toBe(PURSE.start);
    await home.room.leave();
    await shut(theirs);
  }, 30_000);

  it('counts in Coin that left a purse for a room that died before counting it', async () => {
    active = serverKeeps;
    const owner = await serverKeeps.openGuest();
    // The purse's side of a payment, with no room left to finish it.
    const stranded = await serverKeeps.jarPay(owner.playerId, {
      intentId: 'jar-stranded-0001',
      homeId: homeIdOf(owner.playerId),
      amountMinor: coins(70),
      type: 'jar',
      label: 'Into the rent jar',
    });
    expect(stranded).toMatchObject({ ok: true });

    const flat = await openFlat();
    const there = await comeHome(owner, 'Jo', flat);
    await until('the stranded Coin is in the jar', () => {
      return householdSeenBy(there)?.jarMinor === ECONOMY.startBalance + coins(70);
    });
    await there.room.leave();
    await shut(flat);

    // And only once: the next room does not count it again.
    const next = await openFlat();
    const back = await comeHome(owner, 'Jo', next);
    expect(householdSeenBy(back)?.jarMinor).toBe(ECONOMY.startBalance + coins(70));
    await back.room.leave();
    await shut(next);
  }, 30_000);
});

describe('rent day', () => {
  const RENT_DAY = ECONOMY.rentEveryDays;
  const SHORTFALL = ECONOMY.rentAmount - ECONOMY.startBalance;
  /** What a flatmate has by rent day with nothing but the first clean day's bonus. */
  const PLAIN = PURSE.start + PURSE.dayBonus;

  async function flatOfTwo(
    rich: readonly boolean[],
  ): Promise<{ flat: Flat; players: Player[]; ids: string[] }> {
    active = serverKeeps;
    const flat = await openFlat();
    const players: Player[] = [];
    const ids: string[] = [];
    for (const [index, isRich] of rich.entries()) {
      const guest = await serverKeeps.openGuest();
      if (isRich) await windfall(serverKeeps, guest.playerId);
      players.push(await comeHome(guest, `Mate${String(index)}`, flat));
      ids.push(guest.playerId);
    }
    return { flat, players, ids };
  }

  async function leaveAll(flat: Flat, players: readonly Player[]): Promise<void> {
    await Promise.all(players.map((player) => player.room.leave()));
    await shut(flat);
  }

  it('takes the jar first and splits the rest evenly between the flatmates at home', async () => {
    const { flat, players, ids } = await flatOfTwo([true, true]);
    const [a, b] = players;
    if (a === undefined || b === undefined) throw new Error('nobody home');
    await jumpToDay(a, RENT_DAY);
    await until('both are told', () => rents(a).length === 1 && rents(b).length === 1);
    const fair = Math.ceil(SHORTFALL / 2);
    expect(rents(a)[0]).toEqual({
      day: RENT_DAY,
      paid: true,
      rentMinor: ECONOMY.rentAmount,
      fromJarMinor: ECONOMY.startBalance,
      shareMinor: fair,
      fairMinor: fair,
      lateFeesMinor: 0,
      jarMinor: 0,
    });
    expect(rents(b)[0]).toMatchObject({ paid: true, shareMinor: SHORTFALL - fair });
    expect(householdSeenBy(a)).toMatchObject({ jarMinor: 0, rentPaidThroughDay: RENT_DAY });

    for (const id of ids) {
      const view = await serverKeeps.view(id);
      const line = view.entries.find((entry) => entry.type === 'rent');
      expect(line).toMatchObject({ id: homeIdOf(ids[0] ?? ''), label: 'Rent, your share' });
      expect(view.balanceMinor).toBe(PLAIN + WINDFALL + (line?.amountMinor ?? 0));
    }
    // The same rent day is not asked for again.
    await jumpToDay(a, RENT_DAY + 1);
    await until('the next day is under way', () => clockSeenBy(a).minuteOfDay >= 5);
    expect(rents(a)).toHaveLength(1);
    await leaveAll(flat, players);
  }, 40_000);

  it('has the flatmate who can pay cover for the one who is short, and says so on the line', async () => {
    const { flat, players, ids } = await flatOfTwo([true, false]);
    const [rich, poor] = players;
    if (rich === undefined || poor === undefined) throw new Error('nobody home');
    await jumpToDay(rich, RENT_DAY);
    await until('both are told', () => rents(rich).length === 1 && rents(poor).length === 1);
    expect(rents(poor)[0]).toMatchObject({ paid: true, shareMinor: PLAIN });
    expect(rents(rich)[0]).toMatchObject({
      paid: true,
      shareMinor: SHORTFALL - PLAIN,
      fairMinor: Math.ceil(SHORTFALL / 2),
    });
    expect((await serverKeeps.view(ids[1] ?? '')).balanceMinor).toBe(0);
    const line = (await serverKeeps.view(ids[0] ?? '')).entries.find(
      (entry) => entry.type === 'rent',
    );
    expect(line?.amountMinor).toBe(-(SHORTFALL - PLAIN));
    expect(line?.label).toContain('somebody else');
    await leaveAll(flat, players);
  }, 40_000);

  it('charges nobody for a rent that cannot be paid, puts the fee on the notice and asks again next day', async () => {
    const { flat, players, ids } = await flatOfTwo([false, false]);
    const [a, b] = players;
    if (a === undefined || b === undefined) throw new Error('nobody home');
    await jumpToDay(a, RENT_DAY);
    await until('both are told', () => rents(a).length === 1 && rents(b).length === 1);
    expect(rents(a)[0]).toEqual({
      day: RENT_DAY,
      paid: false,
      rentMinor: ECONOMY.rentAmount,
      fromJarMinor: 0,
      shareMinor: 0,
      fairMinor: 0,
      lateFeesMinor: ECONOMY.lateFee,
      jarMinor: ECONOMY.startBalance,
    });
    for (const id of ids) {
      const view = await serverKeeps.view(id);
      expect(view.balanceMinor).toBe(PLAIN);
      expect(view.entries.some((entry) => entry.type === 'rent')).toBe(false);
    }

    // Still owing the next day: asked once more, and the notice grows.
    await jumpToDay(a, RENT_DAY + 1);
    await until('asked again', () => rents(a).length === 2);
    expect(rents(a)[1]).toMatchObject({
      day: RENT_DAY,
      paid: false,
      lateFeesMinor: ECONOMY.lateFee * 2,
    });

    // One of them comes into money: the next day the arrears are paid.
    await windfall(serverKeeps, ids[0] ?? '');
    await windfall(serverKeeps, ids[1] ?? '');
    await jumpToDay(a, RENT_DAY + 2);
    await until('paid at last', () => rents(a).length === 3);
    expect(rents(a)[2]).toMatchObject({ day: RENT_DAY, paid: true });
    expect(householdSeenBy(a)?.rentPaidThroughDay).toBe(RENT_DAY);
    await leaveAll(flat, players);
  }, 60_000);

  it('leaves a visitor’s pocket money out of the split', async () => {
    active = serverKeeps;
    const owner = await serverKeeps.openGuest();
    await windfall(serverKeeps, owner.playerId);
    await serverKeeps.intent(owner.playerId, {
      intentId: `windfall-2-${owner.playerId}`,
      kind: 'earn',
      what: { type: 'windfall', id: 'test' },
    });
    const flat = await openFlat();
    const there = await comeHome(owner, 'Kit', flat);
    const visitor = await comeHome(null, 'Lu', flat);
    await jumpToDay(there, RENT_DAY);
    await until('both are told', () => rents(there).length === 1 && rents(visitor).length === 1);
    expect(rents(there)[0]).toMatchObject({
      paid: true,
      shareMinor: SHORTFALL,
      fairMinor: SHORTFALL,
    });
    expect(rents(visitor)[0]).toMatchObject({ paid: true, shareMinor: 0 });
    await Promise.all([there.room.leave(), visitor.room.leave()]);
    await shut(flat);
  }, 40_000);

  it('takes rent from the jar alone, and tells everybody, when the device keeps the household', async () => {
    active = deviceKeeps;
    const owner = await deviceKeeps.openGuest();
    await windfall(deviceKeeps, owner.playerId);
    const flat = await openFlat();
    const there = await comeHome(owner, 'Mo', flat);
    await jumpToDay(there, RENT_DAY);
    await until('told', () => rents(there).length === 1);
    expect(rents(there)[0]).toMatchObject({ day: RENT_DAY, paid: false, shareMinor: 0 });
    const view = await deviceKeeps.view(owner.playerId);
    expect(view.entries.some((entry) => entry.type === 'rent')).toBe(false);
    await there.room.leave();
    await shut(flat);
  }, 40_000);
});
