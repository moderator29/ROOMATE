/**
 * Two guests and their Coin: what must hold before `PURSE_SEND_COIN` goes on.
 *
 * Two guest purses, a real flat, and both ways Coin moves between players: a
 * send and a priced gift. Each is pressed, pressed again, pressed again in a
 * room that has forgotten the first press, cut off between the two writes by
 * a process that dies, and pressed at somebody who is walking out. Whatever
 * happens, the two purses together hold what they started with, the coins
 * move once or not at all, and nobody is told about money that did not move.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GIFTS, PURSE } from '@roomate/content';
import {
  CLIENT_MESSAGE,
  PRESENCE_MESSAGE,
  SERVER_MESSAGE,
  coinResultSchema,
  simEventSchema,
  socialRefusedSchema,
  type PurseGuest,
} from '@roomate/shared';
import { STARTER_PURSE_RULES } from '@roomate/sim';
import { HouseRoom } from './HouseRoom.js';
import { Purse } from '../purse/service.js';
import { MemoryPurseStore, type PurseStore } from '../purse/store.js';
import {
  openFlat,
  playersSeenBy,
  received,
  settle,
  startServer,
  until,
  walkIn,
  type Player,
  type TestServer,
} from './testFlat.js';

const BREW = GIFTS.find((gift) => gift.id === 'brew');
if (BREW === undefined) throw new Error('no brew to give');
const AMOUNT = BREW.amountMinor;

/** A store that can stop writing one player's record, as a dead process does, or be slow to. */
class TestStore implements PurseStore {
  readonly #kept = new MemoryPurseStore();
  refuses: string | null = null;
  /** Writes wait for this before they land. */
  gate: Promise<void> = Promise.resolve();
  writing = 0;
  readonly read: PurseStore['read'] = (id) => this.#kept.read(id);
  readonly write: PurseStore['write'] = async (next, expected) => {
    this.writing += 1;
    await this.gate;
    return next.playerId === this.refuses ? false : this.#kept.write(next, expected);
  };
}

let store = new TestStore();
let purse = new Purse(store, STARTER_PURSE_RULES);
let switchedOn = true;

class TestHouse extends HouseRoom {
  protected override purse(): Purse {
    return purse;
  }

  protected override sendsCoin(): boolean {
    return switchedOn;
  }
}

let test: TestServer;

beforeAll(async () => {
  test = await startServer(TestHouse);
});

afterAll(async () => {
  await test.stop();
});

let ada: PurseGuest;
let bo: PurseGuest;

beforeEach(async () => {
  switchedOn = true;
  store = new TestStore();
  purse = new Purse(store, STARTER_PURSE_RULES);
  ada = await purse.openGuest();
  bo = await purse.openGuest();
});

interface Pair {
  readonly a: Player;
  readonly b: Player;
}

/** Both of them into a flat nobody has been in: a room with no memory of anything. */
async function together(): Promise<Pair> {
  const flat = await openFlat();
  const at = { x: 6.4, z: 1.9 };
  const a = await walkIn(test.endpoint, flat, 'Ada', at, { guest: ada });
  const b = await walkIn(test.endpoint, flat, 'Bo', at, { guest: bo });
  await until('both are in', () => Object.keys(playersSeenBy(a)).length === 2);
  return { a, b };
}

const apart = ({ a, b }: Pair) => Promise.all([a.room.leave(), b.room.leave()]);

/** What each purse has gained, read from the records: a view would settle debts. */
async function gained(): Promise<{ ada: number; bo: number }> {
  const [a, b] = [await purse.read(ada.playerId), await purse.read(bo.playerId)];
  return {
    ada: a.till.holdings.wallet.balanceMinor - PURSE.start,
    bo: b.till.holdings.wallet.balanceMinor - PURSE.start,
  };
}

const NOTHING = { ada: 0, bo: 0 };
const ONCE = { ada: -AMOUNT, bo: AMOUNT };

/** One way of moving Coin: how it is pressed, and what each side is told. */
interface Way {
  readonly name: string;
  readonly press: (pair: Pair, requestId: string) => void;
  /** The yeses and noes the presser has been given. */
  readonly answers: (pair: Pair) => string[];
  /** How often the receiver has been told coins arrived. */
  readonly toldArrived: (pair: Pair) => number;
}

const giftsSeen = (player: Player): number =>
  received(player, SERVER_MESSAGE.simEvents)
    .flatMap((batch) => batch as unknown[])
    .map((event) => simEventSchema.parse(event))
    .filter((event) => event.kind === 'gift').length;

const SEND: Way = {
  name: 'a send',
  press: ({ a, b }, requestId) => {
    a.room.send(PRESENCE_MESSAGE.coinSend, {
      requestId,
      to: b.room.sessionId,
      amountMinor: AMOUNT,
    });
  },
  answers: ({ a }) =>
    received(a, PRESENCE_MESSAGE.coinResult).map((payload) => {
      const result = coinResultSchema.parse(payload);
      return result.ok ? 'moved' : result.code;
    }),
  toldArrived: ({ b }) => received(b, PRESENCE_MESSAGE.coinReceived).length,
};

const GIFT: Way = {
  name: 'a gift',
  press: ({ a, b }, requestId) => {
    a.room.send(CLIENT_MESSAGE.gift, { requestId, to: b.room.sessionId, giftId: 'brew' });
  },
  answers: ({ a }) => [
    ...Array.from({ length: giftsSeen(a) }, () => 'moved'),
    ...received(a, SERVER_MESSAGE.socialRefused).map(
      (payload) => socialRefusedSchema.parse(payload).code,
    ),
  ],
  toldArrived: ({ b }) => giftsSeen(b),
};

describe.each([SEND, GIFT])('$name between two guests', (way) => {
  const answered = (pair: Pair, count: number) =>
    until(`answer ${String(count)}`, () => way.answers(pair).length === count, 8000);

  it('moves the coins once, however often the press is repeated and wherever', async () => {
    const pair = await together();
    way.press(pair, 'press-0001');
    await answered(pair, 1);
    expect(way.answers(pair)).toEqual(['moved']);
    await until('Bo is told', () => way.toldArrived(pair) === 1);
    expect(await gained()).toEqual(ONCE);
    // Each side sees both new balances.
    await until('both balances show', () => {
      const seen = playersSeenBy(pair.b);
      return (
        seen[pair.a.room.sessionId]?.coinsMinor === PURSE.start - AMOUNT &&
        seen[pair.b.room.sessionId]?.coinsMinor === PURSE.start + AMOUNT
      );
    });

    way.press(pair, 'press-0001');
    await answered(pair, 2);
    expect(way.answers(pair)).toEqual(['moved', 'moved']);
    await apart(pair);

    // A room that has never heard of the press, and is told it again.
    const later = await together();
    way.press(later, 'press-0001');
    await answered(later, 1);
    expect(way.answers(later)).toEqual(['moved']);
    await settle(200);
    // The presser learns it went through. The receiver is told of no new coins: there are none.
    expect(way.toldArrived(pair)).toBe(1);
    expect(way.toldArrived(later)).toBe(0);
    expect(await gained()).toEqual(ONCE);
    await apart(later);
  }, 30_000);

  it('cut off before the first write: nothing moved, and the presser is told so', async () => {
    const pair = await together();
    store.refuses = ada.playerId;
    way.press(pair, 'press-0001');
    await answered(pair, 1);
    expect(way.answers(pair)).toEqual(['failed']);
    expect(way.toldArrived(pair)).toBe(0);
    store.refuses = null;
    expect(await gained()).toEqual(NOTHING);
    await apart(pair);
  }, 30_000);

  it('cut off between the two writes: owed, not lost, and paid once by the next process', async () => {
    const pair = await together();
    store.refuses = bo.playerId;
    way.press(pair, 'press-0001');
    await answered(pair, 1);
    // The coins have left and will arrive. "Nothing moved" would be a lie, and be pressed again.
    expect(way.answers(pair)).toEqual(['moved']);
    expect(await gained()).toEqual({ ada: -AMOUNT, bo: 0 });
    expect((await purse.read(ada.playerId)).owed).toHaveLength(1);
    await apart(pair);

    // The process is gone. A new one, over the same store: Ada walking in is what settles it.
    purse = new Purse(store, STARTER_PURSE_RULES);
    store.refuses = null;
    const later = await together();
    await until('Bo is paid', () => {
      return playersSeenBy(later.a)[later.b.room.sessionId]?.coinsMinor === PURSE.start + AMOUNT;
    });
    // And the press again, in case the first answer never reached her.
    way.press(later, 'press-0001');
    await answered(later, 1);
    expect(way.answers(later)).toEqual(['moved']);
    expect(await gained()).toEqual(ONCE);
    expect((await purse.read(ada.playerId)).owed).toEqual([]);
    await apart(later);
  }, 30_000);

  it('the taker walks out while it is being written: it is in their purse when they are back', async () => {
    const pair = await together();
    let open: () => void = () => undefined;
    const before = store.writing;
    store.gate = new Promise((resolve) => {
      open = resolve;
    });
    way.press(pair, 'press-0001');
    await until('the write is on its way', () => store.writing > before);
    await pair.b.room.leave();
    await until('Bo has gone', () => Object.keys(playersSeenBy(pair.a)).length === 1);
    open();
    await answered(pair, 1);
    expect(way.answers(pair)).toEqual(['moved']);
    expect(await gained()).toEqual(ONCE);
    expect((await purse.read(ada.playerId)).owed).toEqual([]);
    await pair.a.room.leave();
  }, 30_000);

  it('the taker has already gone: refused, and nothing moved', async () => {
    const pair = await together();
    await pair.b.room.leave();
    await until('Bo has gone', () => Object.keys(playersSeenBy(pair.a)).length === 1);
    way.press(pair, 'press-0001');
    await answered(pair, 1);
    expect(way.answers(pair)).toEqual(['gone']);
    expect(await gained()).toEqual(NOTHING);
    await pair.a.room.leave();
  }, 30_000);

  it('with the switch off is refused before a purse is read, and moves nothing', async () => {
    const pair = await together();
    switchedOn = false;
    const reads: string[] = [];
    const watched = purse;
    const read = watched.read.bind(watched);
    watched.read = (id) => {
      reads.push(id);
      return read(id);
    };
    way.press(pair, 'press-0001');
    await answered(pair, 1);
    expect(way.answers(pair)).toEqual(['unavailable']);
    expect(reads).toEqual([]);
    expect(way.toldArrived(pair)).toBe(0);
    expect(await gained()).toEqual(NOTHING);
    await apart(pair);
  }, 30_000);
});

describe('a gift from a client that names no press', () => {
  it('is refused with the switch on as well: its retry would be a second gift', async () => {
    const pair = await together();
    pair.a.room.send(CLIENT_MESSAGE.gift, { to: pair.b.room.sessionId, giftId: 'brew' });
    await until('it is answered', () => GIFT.answers(pair).length === 1);
    expect(GIFT.answers(pair)).toEqual(['unavailable']);
    expect(await gained()).toEqual(NOTHING);
    await apart(pair);
  }, 30_000);
});

describe('one press used for two different things', () => {
  it('is refused for a gift to somebody else: it was for Bo, not for Cy', async () => {
    const pair = await together();
    GIFT.press(pair, 'press-0001');
    await until('the gift is answered', () => GIFT.answers(pair).length === 1);
    await apart(pair);
    const cy = await purse.openGuest();
    const flat = await openFlat();
    const at = { x: 6.4, z: 1.9 };
    const a = await walkIn(test.endpoint, flat, 'Ada', at, { guest: ada });
    const b = await walkIn(test.endpoint, flat, 'Cy', at, { guest: cy });
    const withCy = { a, b };
    await until('both are in', () => Object.keys(playersSeenBy(a)).length === 2);
    GIFT.press(withCy, 'press-0001');
    await until('it is answered', () => GIFT.answers(withCy).length === 1);
    expect(GIFT.answers(withCy)).toEqual(['failed']);
    expect((await purse.view(cy.playerId)).balanceMinor).toBe(PURSE.start);
    expect(await gained()).toEqual(ONCE);
    await apart(withCy);
  }, 30_000);

  it('is refused: the first send stands and the second moves nothing', async () => {
    const pair = await together();
    SEND.press(pair, 'press-0001');
    await until('the send is answered', () => SEND.answers(pair).length === 1);
    await apart(pair);
    const later = await together();
    later.a.room.send(PRESENCE_MESSAGE.coinSend, {
      requestId: 'press-0001',
      to: later.b.room.sessionId,
      amountMinor: AMOUNT + 100,
    });
    await until('the second is answered', () => SEND.answers(later).length === 1);
    expect(SEND.answers(later)).toEqual(['failed']);
    expect(await gained()).toEqual(ONCE);
    await apart(later);
  }, 30_000);
});
