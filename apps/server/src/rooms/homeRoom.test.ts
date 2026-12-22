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
  homeAnswerSchema,
  jarPaidSchema,
  rentDoneSchema,
  type HomeAnswer,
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
/** Enough, with two plain purses, for a missed rent but not for its late fee as well. */
const SMALL_WIN = coins(250);
const RULES: PurseRules = {
  ...STARTER_PURSE_RULES,
  earn: {
    ...STARTER_PURSE_RULES.earn,
    windfall: () => ({ ok: true, amountMinor: WINDFALL, label: 'A windfall' }),
    smallwin: () => ({ ok: true, amountMinor: SMALL_WIN, label: 'A small win' }),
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

let wins = 0;
async function windfall(purse: Purse, playerId: string, type = 'windfall'): Promise<void> {
  wins += 1;
  const answer = await purse.intent(playerId, {
    intentId: `win-${String(wins)}-${playerId}`.slice(0, 64),
    kind: 'earn',
    what: { type, id: 'test' },
  });
  expect(answer).toMatchObject({ ok: true });
}

interface MemberSeen {
  key: string;
  name: string;
  isOwner: boolean;
  sessionId: string;
}

function membersSeenBy(player: Player): MemberSeen[] {
  const list = (
    player.room.state as
      | { household?: { members?: { forEach: (cb: (member: MemberSeen) => void) => void } } }
      | undefined
  )?.household?.members;
  const out: MemberSeen[] = [];
  list?.forEach((member) => {
    out.push({
      key: member.key,
      name: member.name,
      isOwner: member.isOwner,
      sessionId: member.sessionId,
    });
  });
  return out;
}

async function home(
  player: Player,
  message: string,
  payload: Record<string, unknown> = {},
): Promise<HomeAnswer> {
  const before = received(player, HOUSEHOLD_MESSAGE.homeAnswer).length;
  player.room.send(message, payload);
  await until(`an answer to ${message}`, () => {
    return received(player, HOUSEHOLD_MESSAGE.homeAnswer).length > before;
  });
  return homeAnswerSchema.parse(received(player, HOUSEHOLD_MESSAGE.homeAnswer).at(-1));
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

describe('who lives in a home', () => {
  it('starts with the owner, takes a flatmate in while the owner is home, and shows everybody the list', async () => {
    active = serverKeeps;
    const owner = await serverKeeps.openGuest();
    const mate = await serverKeeps.openGuest();
    const flat = await openFlat();
    const ada = await comeHome(owner, 'Ada', flat);
    await until('the owner is on the list', () => membersSeenBy(ada).length === 1);
    expect(membersSeenBy(ada)[0]).toMatchObject({
      name: 'Ada',
      isOwner: true,
      sessionId: ada.room.sessionId,
    });
    // Nothing on the list is a purse id.
    expect(membersSeenBy(ada)[0]?.key).not.toContain(owner.playerId.slice(2, 10));

    const bo = await comeHome(mate, 'Bo', flat);
    expect(await home(bo, HOUSEHOLD_MESSAGE.homeJoin)).toEqual({
      ok: true,
      what: 'joined',
      members: 2,
    });
    expect(await home(bo, HOUSEHOLD_MESSAGE.homeJoin)).toEqual({ ok: false, code: 'already' });
    await until('both see two members', () => {
      return membersSeenBy(ada).length === 2 && membersSeenBy(bo).length === 2;
    });
    expect(membersSeenBy(ada)[1]).toMatchObject({ name: 'Bo', isOwner: false });

    // A visitor cannot live here, and nobody moves in while the owner is out.
    const visitor = await comeHome(null, 'Cy', flat);
    expect(await home(visitor, HOUSEHOLD_MESSAGE.homeJoin)).toEqual({ ok: false, code: 'visitor' });
    const late = await serverKeeps.openGuest();
    await ada.room.leave();
    const di = await comeHome(late, 'Di', flat);
    expect(await home(di, HOUSEHOLD_MESSAGE.homeJoin)).toEqual({ ok: false, code: 'owner-out' });
    await until('the owner shows as out', () => membersSeenBy(bo)[0]?.sessionId === '');

    await Promise.all([bo.room.leave(), visitor.room.leave(), di.room.leave()]);
    await shut(flat);

    // The list is the home's: it is there in the next room.
    const next = await openFlat();
    const back = await comeHome(owner, 'Ada', next);
    await until('the list is back', () => membersSeenBy(back).length === 2);
    expect(membersSeenBy(back).map((member) => member.name)).toEqual(['Ada', 'Bo']);
    await back.room.leave();
    await shut(next);
  }, 40_000);

  it('lets a member move out, only the owner move somebody out, and the owner do neither to themselves', async () => {
    active = serverKeeps;
    const owner = await serverKeeps.openGuest();
    const flat = await openFlat();
    const ada = await comeHome(owner, 'Ada', flat);
    const bo = await comeHome(await serverKeeps.openGuest(), 'Bo', flat);
    const cy = await comeHome(await serverKeeps.openGuest(), 'Cy', flat);
    expect(await home(bo, HOUSEHOLD_MESSAGE.homeLeave)).toEqual({ ok: false, code: 'not-member' });
    expect(await home(bo, HOUSEHOLD_MESSAGE.homeJoin)).toMatchObject({ ok: true, members: 2 });
    expect(await home(cy, HOUSEHOLD_MESSAGE.homeJoin)).toMatchObject({ ok: true, members: 3 });
    await until('three on the list', () => membersSeenBy(ada).length === 3);
    const [adaSeen, boSeen, cySeen] = membersSeenBy(ada);

    expect(await home(ada, HOUSEHOLD_MESSAGE.homeLeave)).toEqual({
      ok: false,
      code: 'owner-stays',
    });
    expect(await home(bo, HOUSEHOLD_MESSAGE.homeRemove, { member: cySeen?.key })).toEqual({
      ok: false,
      code: 'not-owner',
    });
    expect(await home(ada, HOUSEHOLD_MESSAGE.homeRemove, { member: adaSeen?.key })).toEqual({
      ok: false,
      code: 'owner-stays',
    });
    expect(await home(ada, HOUSEHOLD_MESSAGE.homeRemove, { member: cySeen?.key })).toEqual({
      ok: true,
      what: 'removed',
      members: 2,
    });
    expect(await home(bo, HOUSEHOLD_MESSAGE.homeLeave)).toEqual({
      ok: true,
      what: 'left',
      members: 1,
    });
    await until('only the owner is left', () => membersSeenBy(ada).length === 1);
    expect(boSeen?.name).toBe('Bo');
    await Promise.all([ada.room.leave(), bo.room.leave(), cy.room.leave()]);
    await shut(flat);
  }, 40_000);

  it('has no members where the device keeps the household', async () => {
    active = deviceKeeps;
    const flat = await openFlat();
    const there = await comeHome(await deviceKeeps.openGuest(), 'Eve', flat);
    expect(membersSeenBy(there)).toEqual([]);
    expect(await home(there, HOUSEHOLD_MESSAGE.homeJoin)).toEqual({ ok: false, code: 'not-saved' });
    await there.room.leave();
    await shut(flat);
  }, 30_000);
});

describe('rent day', () => {
  const RENT_DAY = ECONOMY.rentEveryDays;
  const SHORTFALL = ECONOMY.rentAmount - ECONOMY.startBalance;
  /** What a flatmate has by rent day with nothing but the first clean day's bonus. */
  const PLAIN = PURSE.start + PURSE.dayBonus;

  /** A flat whose owner is the first of `rich`, with the rest moved in as members. */
  async function flatOf(
    rich: readonly boolean[],
  ): Promise<{ flat: Flat; players: Player[]; ids: string[] }> {
    active = serverKeeps;
    const flat = await openFlat();
    const players: Player[] = [];
    const ids: string[] = [];
    for (const [index, isRich] of rich.entries()) {
      const guest = await serverKeeps.openGuest();
      if (isRich) await windfall(serverKeeps, guest.playerId);
      const player = await comeHome(guest, `Mate${String(index)}`, flat);
      if (index > 0) {
        expect(await home(player, HOUSEHOLD_MESSAGE.homeJoin)).toMatchObject({ ok: true });
      }
      players.push(player);
      ids.push(guest.playerId);
    }
    return { flat, players, ids };
  }

  async function leaveAll(flat: Flat, players: readonly Player[]): Promise<void> {
    await Promise.all(players.map((player) => player.room.leave()));
    await shut(flat);
  }

  it('takes the jar first and splits the rest evenly between the members', async () => {
    const { flat, players, ids } = await flatOf([true, true]);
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
      feesPaidMinor: 0,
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

  it('has the member who can pay cover for the one who is short, and says so on the line', async () => {
    const { flat, players, ids } = await flatOf([true, false]);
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

  it('asks a member who is out for their share all the same, and nothing of a friend who is only round', async () => {
    active = serverKeeps;
    const owner = await serverKeeps.openGuest();
    const member = await serverKeeps.openGuest();
    const friend = await serverKeeps.openGuest();
    for (const guest of [owner, member, friend]) await windfall(serverKeeps, guest.playerId);
    const flat = await openFlat();
    const ada = await comeHome(owner, 'Ada', flat);
    const bo = await comeHome(member, 'Bo', flat);
    expect(await home(bo, HOUSEHOLD_MESSAGE.homeJoin)).toMatchObject({ ok: true });
    // Bo goes out for the week. Cy comes round and does not move in.
    await bo.room.leave();
    const cy = await comeHome(friend, 'Cy', flat);

    await jumpToDay(ada, RENT_DAY);
    await until('those at home are told', () => rents(ada).length === 1 && rents(cy).length === 1);
    const fair = Math.ceil(SHORTFALL / 2);
    expect(rents(ada)[0]).toMatchObject({ paid: true, shareMinor: fair, fairMinor: fair });
    expect(rents(cy)[0]).toMatchObject({ paid: true, shareMinor: 0 });

    const away = await serverKeeps.view(member.playerId);
    expect(away.entries.find((entry) => entry.type === 'rent')).toMatchObject({
      amountMinor: -(SHORTFALL - fair),
      label: 'Rent, your share',
    });
    const round = await serverKeeps.view(friend.playerId);
    expect(round.entries.some((entry) => entry.type === 'rent')).toBe(false);
    await Promise.all([ada.room.leave(), cy.room.leave()]);
    await shut(flat);
  }, 40_000);

  it('will not let a member move out from under a rent that is owing', async () => {
    const { flat, players } = await flatOf([false, false]);
    const [a, b] = players;
    if (a === undefined || b === undefined) throw new Error('nobody home');
    await jumpToDay(a, RENT_DAY);
    await until('the rent is missed', () => rents(b).length === 1);
    expect(rents(b)[0]).toMatchObject({ paid: false });
    expect(await home(b, HOUSEHOLD_MESSAGE.homeLeave)).toEqual({ ok: false, code: 'rent-owing' });
    await leaveAll(flat, players);
  }, 40_000);

  it('charges nobody for a rent that cannot be paid, grows the notice daily, then takes rent and fees together', async () => {
    const { flat, players, ids } = await flatOf([false, false]);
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
      feesPaidMinor: 0,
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

    // Both come into money: the next day the rent and both fees are paid together.
    await windfall(serverKeeps, ids[0] ?? '');
    await windfall(serverKeeps, ids[1] ?? '');
    await jumpToDay(a, RENT_DAY + 2);
    await until('paid at last', () => rents(a).length === 3);
    const owed = ECONOMY.rentAmount + ECONOMY.lateFee * 2 - ECONOMY.startBalance;
    expect(rents(a)[2]).toEqual({
      day: RENT_DAY,
      paid: true,
      rentMinor: ECONOMY.rentAmount,
      fromJarMinor: ECONOMY.startBalance,
      shareMinor: Math.ceil(owed / 2),
      fairMinor: Math.ceil(owed / 2),
      feesPaidMinor: ECONOMY.lateFee * 2,
      lateFeesMinor: 0,
      jarMinor: 0,
    });
    expect(householdSeenBy(a)).toMatchObject({ rentPaidThroughDay: RENT_DAY, lateFeesMinor: 0 });
    await leaveAll(flat, players);
  }, 60_000);

  it('takes the rent alone when there is not enough for the fee as well, and the fee by itself later', async () => {
    const { flat, players, ids } = await flatOf([false, false]);
    const [a, b] = players;
    if (a === undefined || b === undefined) throw new Error('nobody home');
    await jumpToDay(a, RENT_DAY);
    await until('the rent is missed', () => rents(a).length === 1);

    // Enough between them for the rent, not for the rent and its two fees.
    await windfall(serverKeeps, ids[0] ?? '', 'smallwin');
    await jumpToDay(a, RENT_DAY + 1);
    await until('the rent is paid', () => rents(a).length === 2);
    expect(rents(a)[1]).toMatchObject({
      day: RENT_DAY,
      paid: true,
      feesPaidMinor: 0,
      lateFeesMinor: ECONOMY.lateFee,
    });
    const left = PLAIN * 2 + SMALL_WIN - SHORTFALL;
    expect(left).toBeLessThan(ECONOMY.lateFee);

    // The fee stands, and is asked for by itself: not enough yet, and it does not grow.
    await jumpToDay(a, RENT_DAY + 2);
    await until('the fee is asked for', () => rents(a).length === 3);
    expect(rents(a)[2]).toMatchObject({
      paid: false,
      rentMinor: 0,
      shareMinor: 0,
      lateFeesMinor: ECONOMY.lateFee,
    });

    await windfall(serverKeeps, ids[1] ?? '', 'smallwin');
    await jumpToDay(a, RENT_DAY + 3);
    await until('the fee is paid', () => rents(a).length === 4);
    expect(rents(a)[3]).toMatchObject({
      paid: true,
      rentMinor: 0,
      feesPaidMinor: ECONOMY.lateFee,
      lateFeesMinor: 0,
    });
    const shares = (rents(a)[3]?.shareMinor ?? 0) + (rents(b)[3]?.shareMinor ?? 0);
    expect(shares).toBe(ECONOMY.lateFee);
    await leaveAll(flat, players);
  }, 60_000);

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
