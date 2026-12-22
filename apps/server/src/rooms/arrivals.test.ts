/**
 * Comedy's arrival gate for a room, rule by rule, with the clock passed in;
 * the sheet's reading hold; and the seed of one room's show.
 * `comedyRoom.test.ts` proves a real flat uses them.
 */

import { describe, expect, it } from 'vitest';
import { COMEDY_BITS, COMEDY_ROOM, COMEDY_TUNING } from '@roomate/content';
import {
  createNeeds,
  openComedyDesk,
  simMinutesFor,
  tickComedyDesk,
  type ComedyScene,
} from '@roomate/sim';
import {
  arriveAt,
  comedyGate,
  comedySeedFor,
  gated,
  stepArrival,
  stepSheetHold,
  type Arrival,
  type SheetHold,
} from './arrivals.js';

const QUIET = COMEDY_TUNING.arrival.quietSeconds * 1000;
const WAIT = COMEDY_ROOM.householdWaitSeconds * 1000;
const T0 = 1_000_000;

function walked(arrival: Arrival): Arrival {
  return stepArrival(arrival, arrival.from.x + COMEDY_TUNING.arrival.walkedMetres, arrival.from.z);
}

describe('one player arriving', () => {
  it('is gated for the first twenty seconds, walked or not', () => {
    const here = walked(arriveAt(T0, 3, 3));
    expect(here.walked).toBe(true);
    expect(gated(here, T0)).toBe(true);
    expect(gated(here, T0 + QUIET - 1)).toBe(true);
    expect(gated(here, T0 + QUIET)).toBe(false);
  });

  it('is gated until they have walked a metre, however long they stand', () => {
    const still = stepArrival(arriveAt(T0, 3, 3), 3.5, 3.5);
    expect(still.walked).toBe(false);
    expect(gated(still, T0 + QUIET * 100)).toBe(true);
    expect(gated(walked(still), T0 + QUIET * 100)).toBe(false);
  });

  it('stays walked once walked, wherever they stand afterwards', () => {
    const back = stepArrival(walked(arriveAt(T0, 3, 3)), 3, 3);
    expect(back.walked).toBe(true);
  });

  it('alone, gets no scene and cannot be cast while gated', () => {
    const alone = new Map([['a', arriveAt(T0, 3, 3)]]);
    expect(comedyGate(alone, T0 + 5000)).toEqual({ arriving: true, castable: [] });
    const through = new Map([['a', walked(arriveAt(T0, 3, 3))]]);
    expect(comedyGate(through, T0 + QUIET)).toEqual({ arriving: false, castable: ['a'] });
  });
});

describe('a household and its newest arrival', () => {
  const settled = walked(arriveAt(T0 - 600_000, 1, 1));

  it('waits for a late joiner: no scene for anybody until the joiner’s own gate passes', () => {
    const joined = T0;
    const flat = (late: Arrival): Map<string, Arrival> =>
      new Map([
        ['old', settled],
        ['new', late],
      ]);
    const justIn = walked(arriveAt(joined, 5, 5));
    expect(comedyGate(flat(justIn), joined + 1000)).toEqual({ arriving: true, castable: ['old'] });
    expect(comedyGate(flat(justIn), joined + QUIET)).toEqual({
      arriving: false,
      castable: ['old', 'new'],
    });
  });

  it('is let go by an idle joiner after ninety seconds, who still cannot be cast', () => {
    const idle = arriveAt(T0, 5, 5);
    const flat = new Map([
      ['old', settled],
      ['idle', idle],
    ]);
    expect(comedyGate(flat, T0 + WAIT - 1)).toEqual({ arriving: true, castable: ['old'] });
    expect(comedyGate(flat, T0 + WAIT)).toEqual({ arriving: false, castable: ['old'] });
    expect(comedyGate(flat, T0 + WAIT * 50).castable).toEqual(['old']);
  });

  it('never offers a gated player to be cast, whatever the rest of the flat is doing', () => {
    for (let seconds = 0; seconds <= 200; seconds += 5) {
      const flat = new Map([
        ['old', settled],
        ['idle', arriveAt(T0, 5, 5)],
        ['new', walked(arriveAt(T0 + 30_000, 6, 6))],
      ]);
      const now = T0 + seconds * 1000;
      const gate = comedyGate(flat, now);
      expect(gate.castable).not.toContain('idle');
      expect(gate.castable.includes('new')).toBe(now >= T0 + 30_000 + QUIET);
    }
  });

  it('has nothing to wait for in an empty flat', () => {
    expect(comedyGate(new Map(), T0)).toEqual({ arriving: false, castable: [] });
  });
});

describe('the director under the gate', () => {
  const scene = (minute: number, arriving: boolean): ComedyScene => ({
    day: 2,
    minute,
    actors: [
      {
        id: 'a',
        character: 'gymbro',
        isPlayer: true,
        awake: true,
        home: true,
        needs: createNeeds({ hunger: 5, energy: 5 }),
      },
    ],
    facts: [],
    cleanliness: 60,
    critical: false,
    ...(arriving ? { arriving: true } : {}),
  });

  it('starts nothing and spends no dice while the flat is arriving', () => {
    const opened = openComedyDesk(comedySeedFor('abcd', 'room-1'));
    let desk = opened;
    for (let minute = 0; minute < 180; minute += 1) {
      const turn = tickComedyDesk(desk, scene(minute, true), COMEDY_BITS);
      expect(turn.stages).toEqual([]);
      desk = turn.desk;
    }
    expect(desk.director.rng).toEqual(opened.director.rng);
  });
});

describe('one room’s own show', () => {
  it('is seeded by the room as well as the code: two sessions of one code differ', () => {
    const first = comedySeedFor('abcd', 'room-one-id');
    const second = comedySeedFor('abcd', 'room-two-id');
    expect(first).not.toBe(second);
    expect(comedySeedFor('abcd', 'room-one-id')).toBe(first);
    // And so do their dice: the two desks do not roll the same numbers.
    expect(openComedyDesk(first).director.rng).not.toEqual(openComedyDesk(second).director.rng);
  });

  it('gives a spread of seeds across many sessions of one code', () => {
    const seeds = new Set(
      Array.from({ length: 200 }, (_, i) => comedySeedFor('abcd', `room-${String(i)}`)),
    );
    expect(seeds.size).toBeGreaterThan(195);
  });
});

describe('the reading hold', () => {
  const READ = COMEDY_TUNING.choiceReadSeconds * 1000;
  const open: SheetHold = {
    runId: 'r1',
    sessionId: 'a',
    openedMs: T0,
    closedMs: null,
    spentMs: 0,
  };

  it('puts the bit’s clock back by exactly the time the sheet has been up', () => {
    const first = stepSheetHold(open, T0 + 3000);
    expect(first.minutes).toBeCloseTo(simMinutesFor(3));
    const second = stepSheetHold(first.hold, T0 + 5000);
    expect(second.minutes).toBeCloseTo(simMinutesFor(2));
    expect(stepSheetHold(second.hold, T0 + 5000).minutes).toBe(0);
  });

  it('is capped at the reading time, however long the sheet stays up', () => {
    let hold = open;
    let total = 0;
    for (let ms = 0; ms <= READ * 5; ms += 700) {
      const step = stepSheetHold(hold, T0 + ms);
      hold = step.hold;
      total += step.minutes;
    }
    expect(total).toBeCloseTo(simMinutesFor(READ / 1000));
    expect(hold.spentMs).toBe(READ);
  });

  it('stops when the sheet comes down', () => {
    const closed: SheetHold = { ...open, closedMs: T0 + 4000 };
    const step = stepSheetHold(closed, T0 + 60_000);
    expect(step.minutes).toBeCloseTo(simMinutesFor(4));
    expect(stepSheetHold(step.hold, T0 + 120_000).minutes).toBe(0);
  });

  it('gives nothing for a clock that has not moved, or has gone back', () => {
    expect(stepSheetHold(open, T0).minutes).toBe(0);
    expect(stepSheetHold(open, T0 - 5000).minutes).toBe(0);
  });
});
