/**
 * The purse inside a room, with real clients.
 *
 * What it proves: a room spends the same purse the HTTP routes do; a player
 * who leaves and walks back in has what they had, not a fresh 320; pocket
 * money for a visit can never reach a purse that lasts; a thing bought and
 * put on shows on that raccoon for everybody else; and the owner is sent
 * their own purse and nobody else's.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GIFTS, PURSE, buyable } from '@roomate/content';
import {
  CLIENT_MESSAGE,
  PURSE_MESSAGE,
  SERVER_MESSAGE,
  SPIN_MESSAGE,
  spinBeginAnswerSchema,
  spinRevealAnswerSchema,
  purseAnswerSchema,
  purseViewSchema,
  purseWornAnswerSchema,
  socialRefusedSchema,
  type PurseAnswer,
  type PurseGuest,
  type PurseView,
} from '@roomate/shared';
import { STARTER_PURSE_RULES } from '@roomate/sim';
import { HouseRoom } from './HouseRoom.js';
import { Purse } from '../purse/service.js';
import { MemoryPurseStore } from '../purse/store.js';
import {
  openFlat,
  playersSeenBy,
  received,
  settle,
  startServer,
  until,
  walkIn,
  wornSeenBy,
  type Flat,
  type Player,
  type TestServer,
} from './testFlat.js';

/** One purse for the routes and the rooms of this file, as on a real server. */
const purse = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES, Date.now, { claimOpen: true });

class TestHouse extends HouseRoom {
  protected override purse(): Purse {
    return purse;
  }

  protected override sendsCoin(): boolean {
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

const HERE = { x: 6.4, z: 1.9 };

function asGuest(flat: Flat, name: string, guest: PurseGuest): Promise<Player> {
  return walkIn(test.endpoint, flat, name, HERE, { guest });
}

function coinsOf(watcher: Player, sessionId: string): number | undefined {
  return playersSeenBy(watcher)[sessionId]?.coinsMinor;
}

function brew(): number {
  const gift = GIFTS.find((candidate) => candidate.id === 'brew');
  if (gift === undefined) throw new Error('no such gift');
  return gift.amountMinor;
}

let press = 0;

/** Send a purse request over the room and wait for the answer to that press. */
async function ask(player: Player, name: string, body: Record<string, unknown>): Promise<unknown> {
  press += 1;
  const intentId = `room-press-${String(1000 + press)}`;
  player.room.send(name, { intentId, ...body });
  const answers = name === PURSE_MESSAGE.intent || name === PURSE_MESSAGE.claimLocal;
  const reply = answers ? PURSE_MESSAGE.answer : PURSE_MESSAGE.wornAnswer;
  let found: { intentId: string; answer: unknown } | undefined;
  await until(`an answer to ${intentId}`, () => {
    found = (received(player, reply) as { intentId: string; answer: unknown }[]).find(
      (payload) => payload.intentId === intentId,
    );
    return found !== undefined;
  });
  return found?.answer;
}

describe('walking out and back in', () => {
  it('does not hand a guest a fresh 320: their purse is what they left with', async () => {
    const ada = await purse.openGuest();
    const bo = await purse.openGuest();
    const flat = await openFlat();
    const a = await asGuest(flat, 'Ada', ada);
    const b = await asGuest(flat, 'Bo', bo);
    await until('both purses show', () => coinsOf(b, a.room.sessionId) === PURSE.start);

    a.room.send(CLIENT_MESSAGE.gift, {
      requestId: 'gift-press-1',
      to: b.room.sessionId,
      giftId: 'brew',
    });
    await until('the gift lands', () => coinsOf(b, b.room.sessionId) === PURSE.start + brew());
    expect(coinsOf(b, a.room.sessionId)).toBe(PURSE.start - brew());

    // Ada leaves and comes back as a new connection. Her purse did not reset.
    await a.room.leave();
    const again = await asGuest(flat, 'Ada', ada);
    await until('she is back', () => coinsOf(b, again.room.sessionId) !== undefined);
    expect(coinsOf(b, again.room.sessionId)).toBe(PURSE.start - brew());
    // And the purse the routes read is the same one.
    expect((await purse.view(ada.playerId)).balanceMinor).toBe(PURSE.start - brew());
    expect((await purse.view(bo.playerId)).balanceMinor).toBe(PURSE.start + brew());
    const line = (await purse.view(bo.playerId)).entries[0];
    expect(line).toMatchObject({ kind: 'transfer-in', type: 'gift', amountMinor: brew() });

    await Promise.all([again.room.leave(), b.room.leave()]);
  });

  it('refuses a wrong secret a purse, and gives it pocket money instead', async () => {
    const ada = await purse.openGuest();
    const flat = await openFlat();
    const thief = await asGuest(flat, 'Mal', { playerId: ada.playerId, secret: 'x'.repeat(43) });
    await purse.intent(ada.playerId, {
      intentId: 'press-http-0001',
      kind: 'earn',
      what: { type: 'chore', id: 'dishes' },
    });
    await settle(300);
    // Ada's purse moved; the thief's number did not, because it is not hers.
    expect(coinsOf(thief, thief.room.sessionId)).toBe(PURSE.start);
    expect(
      await ask(thief, PURSE_MESSAGE.intent, {
        kind: 'spend',
        what: { type: 'item', id: 'instant-noodles' },
      }),
    ).toBeNull();
    expect((await purse.view(ada.playerId)).owned).toEqual({});
    await thief.room.leave();
  });
});

describe('pocket money for a visit', () => {
  it('can be given to another visit, and never to a purse that lasts', async () => {
    const bo = await purse.openGuest();
    const flat = await openFlat();
    const visitor = await walkIn(test.endpoint, flat, 'Vi', HERE);
    const other = await walkIn(test.endpoint, flat, 'Val', HERE);
    const b = await asGuest(flat, 'Bo', bo);
    await until('everybody is in', () => Object.keys(playersSeenBy(b)).length === 3);

    visitor.room.send(CLIENT_MESSAGE.gift, {
      requestId: 'gift-press-2',
      to: b.room.sessionId,
      giftId: 'brew',
    });
    await until(
      'the gift is refused',
      () => received(visitor, SERVER_MESSAGE.socialRefused).length === 1,
    );
    expect(socialRefusedSchema.parse(received(visitor, SERVER_MESSAGE.socialRefused)[0])).toEqual({
      of: 'gift',
      code: 'closed',
    });
    expect((await purse.view(bo.playerId)).balanceMinor).toBe(PURSE.start);
    expect(coinsOf(b, visitor.room.sessionId)).toBe(PURSE.start);

    // Between two visits it still works, as it always did.
    other.room.send(CLIENT_MESSAGE.gift, {
      requestId: 'gift-press-3',
      to: visitor.room.sessionId,
      giftId: 'brew',
    });
    await until(
      'the visit gift lands',
      () => coinsOf(b, visitor.room.sessionId) === PURSE.start + brew(),
    );
    expect(coinsOf(b, other.room.sessionId)).toBe(PURSE.start - brew());

    await Promise.all([visitor.room.leave(), other.room.leave(), b.room.leave()]);
  });
});

describe('buying and wearing in a room', () => {
  it('spends the one purse, shows the clothes to everybody, and tells only the owner', async () => {
    const ada = await purse.openGuest();
    const bo = await purse.openGuest();
    const flat = await openFlat();
    const a = await asGuest(flat, 'Ada', ada);
    const b = await asGuest(flat, 'Bo', bo);
    await until('both are in', () => Object.keys(playersSeenBy(b)).length === 2);

    // Asking for the purse once the client is listening.
    a.room.send(PURSE_MESSAGE.ask);
    await until('her purse arrives', () => received(a, PURSE_MESSAGE.purse).length === 1);
    const first: PurseView = purseViewSchema.parse(received(a, PURSE_MESSAGE.purse)[0]);
    expect(first).toMatchObject({ playerId: ada.playerId, balanceMinor: PURSE.start });

    // Buying in a room spends the one purse, and the room shows the new balance.
    const noodles = buyable('instant-noodles');
    if (noodles === undefined) throw new Error('the catalogue has no noodles');
    const bought: PurseAnswer = purseAnswerSchema.parse(
      await ask(a, PURSE_MESSAGE.intent, {
        kind: 'spend',
        what: { type: 'item', id: 'instant-noodles' },
      }),
    );
    expect(bought).toMatchObject({ ok: true, replayed: false, owned: { 'instant-noodles': 1 } });
    await until(
      'the room shows the new balance',
      () => coinsOf(b, a.room.sessionId) === PURSE.start - noodles.priceMinor,
    );
    // A cap is not on sale yet: it arrives with her old save, over the room.
    await ask(a, PURSE_MESSAGE.claimLocal, {
      statedMinor: PURSE.start,
      owned: [{ itemId: 'flat-cap', count: 1 }],
    });

    // Owned is not worn: nothing shows until she puts it on.
    expect(wornSeenBy(b)[a.room.sessionId]).toEqual([]);
    const worn = purseWornAnswerSchema.parse(
      await ask(a, PURSE_MESSAGE.wear, { itemId: 'flat-cap' }),
    );
    expect(worn).toEqual({ ok: true, worn: { head: 'flat-cap' } });
    await until('Bo sees the cap', () => wornSeenBy(b)[a.room.sessionId]?.[0] === 'flat-cap');

    // Bo cannot wear what Bo does not own, and it shows on nobody.
    const cheeky = purseWornAnswerSchema.parse(
      await ask(b, PURSE_MESSAGE.wear, { itemId: 'flat-cap' }),
    );
    expect(cheeky).toMatchObject({ ok: false, code: 'not-owned' });
    expect(wornSeenBy(a)[b.room.sessionId]).toEqual([]);

    // Somebody who walks in afterwards sees the cap without asking.
    const late = await walkIn(test.endpoint, flat, 'Cy', HERE);
    await until(
      'the late joiner sees it',
      () => wornSeenBy(late)[a.room.sessionId]?.[0] === 'flat-cap',
    );

    // Every change was sent to Ada, and none of Ada's purse was sent to Bo.
    expect(received(a, PURSE_MESSAGE.purse).length).toBeGreaterThan(1);
    const latest = purseViewSchema.parse(received(a, PURSE_MESSAGE.purse).at(-1));
    expect(latest.worn).toEqual({ head: 'flat-cap' });
    expect(received(b, PURSE_MESSAGE.purse)).toEqual([]);

    // A press over HTTP shows in the room without the room being asked.
    await purse.takeOff(ada.playerId, 'head');
    await until(
      'the cap comes off for everybody',
      () => wornSeenBy(b)[a.room.sessionId]?.length === 0,
    );

    await Promise.all([a.room.leave(), b.room.leave(), late.room.leave()]);
  });
});

describe('the spin in a room', () => {
  it('deals on the server, and everybody sees the raccoon that was dealt', async () => {
    const ada = await purse.openGuest();
    const flat = await openFlat();
    const a = await asGuest(flat, 'Ada', ada);
    const visitor = await walkIn(test.endpoint, flat, 'Vi', HERE);
    const characterOf = (watcher: Player, id: string): string | undefined => {
      let found: string | undefined;
      (
        watcher.room.state as {
          players?: { forEach: (cb: (p: { characterId: string }, key: string) => void) => void };
        }
      ).players?.forEach((player, key) => {
        if (key === id) found = player.characterId;
      });
      return found;
    };
    await until('both are in', () => characterOf(visitor, a.room.sessionId) === 'boss');

    a.room.send(SPIN_MESSAGE.begin);
    await until('a promise', () => received(a, SPIN_MESSAGE.beginAnswer).length === 1);
    const promise = spinBeginAnswerSchema.parse(received(a, SPIN_MESSAGE.beginAnswer)[0]);
    expect(promise.ok).toBe(true);
    a.room.send(SPIN_MESSAGE.reveal, { clientSeed: '00112233445566778899aabbccddeeff' });
    await until('a proof', () => received(a, SPIN_MESSAGE.revealAnswer).length === 1);
    const answer = spinRevealAnswerSchema.parse(received(a, SPIN_MESSAGE.revealAnswer)[0]);
    if (!answer.ok) throw new Error('expected a proof');
    await until(
      'the room shows who was dealt',
      () => characterOf(visitor, a.room.sessionId) === answer.proof.characterId,
    );

    // She cannot pick: joining again as somebody else changes nothing.
    await a.room.leave();
    const again = await asGuest(flat, 'Ada', ada);
    await until('she is back', () => characterOf(visitor, again.room.sessionId) !== undefined);
    expect(characterOf(visitor, again.room.sessionId)).toBe(answer.proof.characterId);

    // A visit has no account to deal to.
    visitor.room.send(SPIN_MESSAGE.begin);
    await until(
      'an answer for the visit',
      () => received(visitor, SPIN_MESSAGE.beginAnswer).length === 1,
    );
    expect(received(visitor, SPIN_MESSAGE.beginAnswer)[0]).toBeNull();
    await Promise.all([again.room.leave(), visitor.room.leave()]);
  });
});
