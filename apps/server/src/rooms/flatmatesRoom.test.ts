/**
 * The flatmates a room runs, through a real flat with real clients.
 *
 * What it proves: two clients read the same raccoon on the same seat of the
 * same sofa, begun at the same moment; a player is refused the thing a
 * flatmate is using and is told who has it; a late joiner reads what
 * everybody else reads; a player who arrives as one of the flatmates is not
 * simulated as well; and with the switch off a flat is as it always was.
 *
 * The flats here run forty times faster than the wall clock, clock and
 * flatmates together, so an afternoon on the sofa comes in seconds.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FLAT_3B, ROOMMATES } from '@roomate/content';
import { HOLD_MESSAGE, claimResultSchema } from '@roomate/shared';
import { interactSpot } from '@roomate/sim';
import { HouseRoom } from './HouseRoom.js';
import {
  holdsSeenBy,
  openFlat,
  received,
  settle,
  startServer,
  until,
  walkIn,
  type Flat,
  type Player,
  type TestServer,
} from './testFlat.js';

const FAST = 40;
let live = true;
const bases = new WeakMap<object, number>();

class TestHouse extends HouseRoom {
  readonly #live = live;

  protected override runsFlatmates(): boolean {
    return this.#live;
  }

  protected override flatmateSeed(): number {
    return 7;
  }

  protected override flatmateStepsPerBeat(): number {
    return FAST;
  }

  /** The wall clock, run fast from the moment this flat opened. */
  protected override nowMs(): number {
    const real = Date.now();
    let base = bases.get(this);
    if (base === undefined) {
      base = real;
      bases.set(this, base);
    }
    return base + (real - base) * FAST;
  }

  /* No scripted bits: this file is about the flatmates' own lives. */
  protected override comedyBits(): readonly [] {
    return [];
  }
}

let test: TestServer;

beforeAll(async () => {
  test = await startServer(TestHouse);
});

afterAll(async () => {
  await test.stop();
});

interface Seen {
  id: string;
  activity: string;
  atX: number;
  atZ: number;
  walking: boolean;
  toX: number;
  toZ: number;
  objectId: string;
  verb: string;
  seat: number;
  since: number;
}

function flatmatesSeenBy(player: Player): Record<string, Seen> {
  const state = player.room.state as
    { flatmates?: { forEach: (cb: (mate: Seen, id: string) => void) => void } } | undefined;
  const out: Record<string, Seen> = {};
  state?.flatmates?.forEach((mate, id) => {
    out[id] = {
      id: mate.id,
      activity: mate.activity,
      atX: mate.atX,
      atZ: mate.atZ,
      walking: mate.walking,
      toX: mate.toX,
      toZ: mate.toZ,
      objectId: mate.objectId,
      verb: mate.verb,
      seat: mate.seat,
      since: mate.since,
    };
  });
  return out;
}

function liveSeenBy(player: Player): boolean | undefined {
  return (player.room.state as { flatmatesLive?: boolean } | undefined)?.flatmatesLive;
}

/** Out of everybody's way: by the front door. */
const BY_THE_DOOR = { x: 1.4, z: 2.7 };

async function flatWith(names: readonly string[]): Promise<{ flat: Flat; players: Player[] }> {
  const flat = await openFlat();
  const players: Player[] = [];
  for (const name of names) players.push(await walkIn(test.endpoint, flat, name, BY_THE_DOOR));
  return { flat, players };
}

describe('two clients in one flat', () => {
  it('read the same raccoon on the same seat of the same sofa, begun at the same moment', async () => {
    live = true;
    const { players } = await flatWith(['Ada', 'Bo']);
    const [ada, bo] = players;
    if (ada === undefined || bo === undefined) throw new Error('nobody home');
    await until('both know the room runs the flatmates', () => {
      return liveSeenBy(ada) === true && liveSeenBy(bo) === true;
    });
    // The room simulates everybody neither of them is playing.
    await until('both read the cast', () => {
      return (
        Object.keys(flatmatesSeenBy(ada)).length > 0 &&
        Object.keys(flatmatesSeenBy(ada)).sort().join() ===
          Object.keys(flatmatesSeenBy(bo)).sort().join()
      );
    });
    for (const id of Object.keys(flatmatesSeenBy(ada))) {
      expect(ROOMMATES.some((def) => def.id === id)).toBe(true);
    }

    let matched: Seen | undefined;
    await until(
      'a flatmate is on the sofa on both screens',
      () => {
        const hers = Object.values(flatmatesSeenBy(ada)).find(
          (mate) => mate.activity === 'using' && mate.objectId === 'sofa',
        );
        if (hers === undefined) return false;
        const his = flatmatesSeenBy(bo)[hers.id];
        if (his === undefined || JSON.stringify(his) !== JSON.stringify(hers)) return false;
        matched = hers;
        return true;
      },
      100_000,
    );
    expect(matched).toMatchObject({ activity: 'using', objectId: 'sofa', walking: false });
    expect(['sit', 'nap', 'sleep', 'watch']).toContain(matched?.verb);
    // The same raccoon, the same cushion, begun at the same sim minute: one decision, read twice.
    expect(matched?.since).toBeGreaterThan(0);
    // Not a hold: the room's holds are the players'.
    expect(holdsSeenBy(ada)).toEqual({});
    await Promise.all([ada.room.leave(), bo.room.leave()]);
  }, 120_000);

  it('gives a late joiner what everybody else is reading', async () => {
    live = true;
    const { flat, players } = await flatWith(['Ada']);
    const [ada] = players;
    if (ada === undefined) throw new Error('nobody home');
    await until('the flatmates are up and about', () => {
      return Object.values(flatmatesSeenBy(ada)).some((mate) => mate.activity !== 'idle');
    });
    await settle(1500);
    const late = await walkIn(test.endpoint, flat, 'Cy', BY_THE_DOOR);
    await until('the late joiner reads the same flatmates', () => {
      const first = JSON.stringify(flatmatesSeenBy(ada));
      return first !== '{}' && first === JSON.stringify(flatmatesSeenBy(late));
    });
    await Promise.all([ada.room.leave(), late.room.leave()]);
  }, 60_000);
});

describe('a thing a flatmate is using', () => {
  it('is refused to a player, who is told which flatmate has it', async () => {
    live = true;
    const { flat, players } = await flatWith(['Ada']);
    const [ada] = players;
    if (ada === undefined) throw new Error('nobody home');

    for (let attempt = 0; attempt < 12; attempt += 1) {
      // Somebody settled on a thing that takes one: a bed, a desk, a chair.
      let target: Seen | undefined;
      await until(
        'a flatmate is using a thing for one',
        () => {
          target = Object.values(flatmatesSeenBy(ada)).find(
            (mate) => mate.activity === 'using' && mate.objectId !== 'sofa',
          );
          return target !== undefined;
        },
        60_000,
      );
      const using = target;
      const object = FLAT_3B.objects.find((candidate) => candidate.id === using?.objectId);
      if (using === undefined || object === undefined) throw new Error('no such thing in the flat');

      const bo = await walkIn(test.endpoint, flat, `Bo${String(attempt)}`, interactSpot(object));
      bo.room.send(HOLD_MESSAGE.claim, {
        requestId: `take-${String(attempt)}`,
        objectId: using.objectId,
        verb: using.verb,
      });
      await until('the claim is answered', () => {
        return received(bo, HOLD_MESSAGE.claimResult).length > 0;
      });
      const answer = claimResultSchema.parse(received(bo, HOLD_MESSAGE.claimResult)[0]);
      const still = flatmatesSeenBy(ada)[using.id];
      const stillThere = still?.activity === 'using' && still.objectId === using.objectId;
      await bo.room.leave();
      // The flatmate may have got up between the look and the claim: then look again.
      if (answer.ok || !stillThere) {
        await settle(300);
        continue;
      }
      expect(answer).toMatchObject({ ok: false, code: 'taken', by: using.id });
      expect(holdsSeenBy(ada)).toEqual({});
      await ada.room.leave();
      return;
    }
    throw new Error('no flatmate ever stayed on a thing long enough to be asked for it');
  }, 120_000);
});

describe('a player who is one of the flatmates', () => {
  it('is not simulated as well, and their flatmate is back when they go', async () => {
    live = true;
    const flat = await openFlat();
    const watcher = await walkIn(test.endpoint, flat, 'Ada', BY_THE_DOOR);
    await until('the cast is read', () => Object.keys(flatmatesSeenBy(watcher)).length > 0);
    const played = Object.keys(flatmatesSeenBy(watcher))[0];
    if (played === undefined) throw new Error('no flatmates');

    const asThem = await walkIn(test.endpoint, flat, 'Bo', BY_THE_DOOR, { characterId: played });
    await until('their flatmate is gone from the room’s cast', () => {
      return flatmatesSeenBy(watcher)[played] === undefined;
    });
    await asThem.room.leave();
    await until('and is back when the player goes', () => {
      return flatmatesSeenBy(watcher)[played] !== undefined;
    });
    await watcher.room.leave();
  }, 60_000);
});

describe('with the switch off', () => {
  it('a flat is as it always was: no flatmates in the state, and holds are the players’ alone', async () => {
    live = false;
    const { players } = await flatWith(['Ada', 'Bo']);
    live = true;
    const [ada, bo] = players;
    if (ada === undefined || bo === undefined) throw new Error('nobody home');
    await settle(1200);
    expect(liveSeenBy(ada)).toBe(false);
    expect(flatmatesSeenBy(ada)).toEqual({});
    expect(flatmatesSeenBy(bo)).toEqual({});
    await Promise.all([ada.room.leave(), bo.room.leave()]);
  }, 30_000);
});
