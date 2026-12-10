/**
 * The cat's loop, run.
 *
 * Every test here is driven by actually stepping the cat through sim hours
 * rather than by asserting a constant back at itself. Each one names the
 * single change to the rules that would turn it red, in a comment, because
 * a test nobody can break is a test nobody should trust.
 */

import { describe, expect, it } from 'vitest';
import { CAT, LIFE } from '@roomate/content';
import { advanceMinutes, clockHour, createClock, type SimClock } from '../clock/clock.js';
import { createNeeds } from '../needs/needs.js';
import { illnessRisk } from '../life/risk.js';
import {
  catDoing,
  catFlatCleanliness,
  catSpotObjectId,
  catTrayPenalty,
  createCat,
  stepCat,
  type CatEvent,
  type CatState,
  type CatView,
} from './cat.js';
import { createCatLedger, openCatJobs, type CatLedger } from './jobs.js';

interface RunOptions {
  readonly hours: number;
  readonly stepHours?: number;
  readonly at?: SimClock;
  readonly occupantsHome?: number;
  readonly sleepersHome?: number;
  readonly larderPortions?: number;
  /**
   * A flat that empties the tray every time, and does nothing else about
   * the cat. Isolates a behaviour under test from the tray's own route into
   * the quiet state, which would otherwise stop the mischief being measured.
   */
  readonly traySeenTo?: boolean;
  readonly cat?: CatState;
}

/** One event, and the hour of the flat's day it landed on. */
interface RunEvent {
  readonly event: CatEvent;
  readonly hour: number;
}

interface RunResult {
  readonly cat: CatState;
  readonly ledger: CatLedger;
  readonly events: readonly CatEvent[];
  readonly timed: readonly RunEvent[];
  readonly behaviours: readonly string[];
  readonly moneyDelta: number;
  readonly cleanlinessDelta: number;
}

/** Steps the cat through sim time and collects everything it did. */
function run(options: RunOptions): RunResult {
  const step = options.stepHours ?? 0.25;
  let cat = options.cat ?? createCat(2026);
  let ledger = createCatLedger();
  let clock = options.at ?? createClock(1, 8);
  const events: CatEvent[] = [];
  const timed: RunEvent[] = [];
  const behaviours: string[] = [cat.doing];
  let moneyDelta = 0;
  let cleanlinessDelta = 0;

  for (let elapsed = 0; elapsed < options.hours - 1e-9; elapsed += step) {
    const view: CatView = {
      clock,
      occupantsHome: options.occupantsHome ?? 3,
      sleepersHome: options.sleepersHome ?? 0,
      larderPortions: options.larderPortions ?? 40,
    };
    const result = stepCat(cat, ledger, step, view);
    cat = result.cat;
    ledger = result.ledger;
    for (const event of result.events) {
      events.push(event);
      timed.push({ event, hour: clockHour(clock) });
      moneyDelta += event.moneyDelta;
      cleanlinessDelta += event.cleanlinessDelta;
    }
    if (options.traySeenTo === true) cat = { ...cat, trayUses: 0 };
    if (behaviours[behaviours.length - 1] !== cat.doing) behaviours.push(cat.doing);
    clock = advanceMinutes(clock, step * 60);
  }

  return { cat, ledger, events, timed, behaviours, moneyDelta, cleanlinessDelta };
}

describe('a cat nobody feeds', () => {
  it('is asking inside a day, before it takes anything', () => {
    /* Red if `askBelow` drops under a day's decay, or `asking` loses weight. */
    const half = run({ hours: 12 });
    expect(half.behaviours).toContain('asking');
    expect(half.events.filter((event) => event.behaviour === 'raiding')).toHaveLength(0);
  });

  it('raids the larder once asking has not worked', () => {
    /* Red if `raiding` loses its trigger, or `raidBelow` goes below zero. */
    const day = run({ hours: 30 });
    const raids = day.events.filter((event) => event.behaviour === 'raiding');
    expect(raids.length).toBeGreaterThan(0);
  });

  it('charges the flat for the food and leaves somebody a wipe-down', () => {
    /* Red if the raid's `moneyDelta` or its `job` is taken off the table. */
    const day = run({ hours: 30 });
    const raid = day.events.find((event) => event.behaviour === 'raiding');
    expect(raid?.moneyDelta).toBe(-CAT.price.raidedFood);
    expect(raid?.job).toBe('wipe');
    expect(raid?.ownerAnswersFor).toBe(true);
    expect(openCatJobs(day.ledger, 'wipe').length).toBeGreaterThan(0);
  });

  it('takes a dinner off everybody at home when it does', () => {
    /* Red if the raid stops costing the household hunger. */
    const day = run({ hours: 30 });
    const raid = day.events.find((event) => event.behaviour === 'raiding');
    expect(raid?.needDeltas.hunger).toBeLessThan(0);
  });

  it('counts every piece of it against the owner', () => {
    /* Red if `addCatGrievance` stops being wired to `ownerAnswersFor`. */
    const day = run({ hours: 30 });
    const answered = day.events.filter((event) => event.ownerAnswersFor).length;
    expect(day.ledger.grievances).toBe(answered);
    expect(answered).toBeGreaterThan(0);
  });
});

describe('a cat nobody plays with', () => {
  it('starts putting things on the floor once it is bored', () => {
    /* Red if `knocking`'s trigger stops reading `content`. */
    const bored = run({
      hours: 36,
      traySeenTo: true,
      cat: { ...createCat(7), content: CAT.boredBelow - 1 },
    });
    expect(bored.events.some((event) => event.behaviour === 'knocking')).toBe(true);
  });

  it('makes the flat dirtier, and never cleaner', () => {
    /* Red if any consequence's `cleanlinessDelta` turns positive. */
    const week = run({ hours: 24 * 7 });
    expect(week.cleanlinessDelta).toBeLessThan(0);
  });

  it('breaks something only some of the time', () => {
    /* Red if `breakChance` becomes 0 or 1, or the roll stops happening. */
    const week = run({ hours: 24 * 21, traySeenTo: true, cat: { ...createCat(11), content: 10 } });
    const knocks = week.events.filter((event) => event.behaviour === 'knocking');
    expect(knocks.length).toBeGreaterThan(6);
    const broke = knocks.filter((event) => event.moneyDelta !== 0);
    expect(broke.length).toBeGreaterThan(0);
    expect(broke.length).toBeLessThan(knocks.length);
  });
});

describe('a cat that wakes the flat', () => {
  const bored = (): CatState => ({ ...createCat(4), content: CAT.boredBelow - 5 });

  it('costs the sleepers their energy in the small hours', () => {
    /* Red if the yowl's `needRate` is dropped, or its hour range moves. */
    let cat = bored();
    const view: CatView = {
      clock: createClock(1, 2),
      occupantsHome: 3,
      sleepersHome: 3,
      larderPortions: 40,
    };
    /* Step once to let it choose, then read the drain of what it chose. */
    for (let i = 0; i < 40 && cat.doing !== 'night-yowl'; i += 1) {
      cat = stepCat(cat, createCatLedger(), 0.25, view).cat;
    }
    expect(cat.doing).toBe('night-yowl');
    const noisy = stepCat(cat, createCatLedger(), 1, view);
    expect(noisy.drain.energy).toBeLessThan(0);
    expect(noisy.drain.sanity).toBeLessThan(0);
  });

  it('wakes nobody when the flat is empty', () => {
    /* Red if the drain stops checking that anybody is in. */
    const away: CatView = {
      clock: createClock(1, 2),
      occupantsHome: 0,
      sleepersHome: 0,
      larderPortions: 40,
    };
    const cat: CatState = { ...bored(), doing: 'night-yowl', doingMinutes: 0 };
    const quiet = stepCat(cat, createCatLedger(), 1, away);
    expect(quiet.drain).toEqual({});
  });

  it('never chooses to yowl at three in the afternoon', () => {
    /* Red if `hourInRange` stops being applied to the trigger: three weeks
       of a bored cat in a flat full of sleepers gets woken several times,
       and every single one has to land between 01:00 and 05:00. */
    const week = run({
      hours: 24 * 21,
      at: createClock(1, 9),
      sleepersHome: 3,
      traySeenTo: true,
      cat: bored(),
    });
    const yowls = week.timed.filter((entry) => entry.event.behaviour === 'night-yowl');
    expect(yowls.length).toBeGreaterThan(2);
    for (const yowl of yowls) {
      expect(yowl.hour, 'a yowl landed outside the small hours').toBeGreaterThanOrEqual(1);
      expect(yowl.hour).toBeLessThan(5);
    }
  });
});

describe('the tray is how the cat reaches the illness rules', () => {
  it('is used, and fills, and then costs the flat', () => {
    /* Red if `trayUse` stops counting or the penalty stops being standing. */
    const days = run({ hours: 24 * 3 });
    expect(days.cat.trayUses).toBeGreaterThan(CAT.tray.fullAt);
    expect(catTrayPenalty(days.cat)).toBeGreaterThan(0);
    expect(openCatJobs(days.ledger, 'tray').length).toBe(1);
  });

  it('caps what it can take off, however long it is left', () => {
    /* Red if `penaltyMax` stops being applied. */
    const forever: CatState = { ...createCat(1), trayUses: 500 };
    expect(catTrayPenalty(forever)).toBe(CAT.tray.penaltyMax);
  });

  it('shows up in the reasons somebody fell ill, named as the flat', () => {
    /* This is the load-bearing one. Red if `catFlatCleanliness` stops
       subtracting, or the penalty no longer clears the notice line. */
    const needs = createNeeds({ hunger: 30, hygiene: 30 });
    const clean = LIFE.risk.flatNoticeBelow + CAT.tray.penaltyMax - 1;
    const neglected: CatState = { ...createCat(1), trayUses: CAT.poorly.trayUsesAt + 20 };

    const without = illnessRisk(needs, clean);
    const withCat = illnessRisk(needs, catFlatCleanliness(clean, neglected));

    expect(without.causes.map((cause) => cause.id)).not.toContain('flat');
    expect(withCat.causes.map((cause) => cause.id)).toContain('flat');
    expect(withCat.risk).toBeGreaterThan(without.risk);
  });

  it('never takes the flat below nothing', () => {
    /* Red if `catFlatCleanliness` loses its floor. */
    const neglected: CatState = { ...createCat(1), trayUses: 500 };
    expect(catFlatCleanliness(3, neglected)).toBe(0);
  });
});

describe('the cat suffers too, and only after a long warning', () => {
  it('goes quiet when it has been below the line for a day', () => {
    /* Red if the poorly gate's `afterHours` stops accumulating. */
    const starved = run({ hours: 48, larderPortions: 0, cat: { ...createCat(3), fed: 0 } });
    expect(starved.cat.poorly).toBe(true);
    expect(starved.cat.doing).toBe('hiding');
    expect(catSpotObjectId(starved.cat)).toBe('bed-a');
  });

  it('stops doing anything to anybody once it has', () => {
    /* This is the whole design of the quiet state. Red if `hiding` is ever
       given an `onFinish`, or the gate stops overriding the roll. */
    const hiding: CatState = {
      ...createCat(3),
      fed: 0,
      poorly: true,
      doing: 'hiding',
      doingMinutes: 0,
      starvedHours: CAT.poorly.afterHours,
    };
    const after = run({ hours: 48, larderPortions: 0, cat: hiding });
    expect(after.cat.doing).toBe('hiding');
    expect(after.events.filter((event) => event.job !== null)).toHaveLength(0);
    expect(after.moneyDelta).toBe(0);
  });

  it('is not reached by one bad afternoon', () => {
    /* Red if `afterHours` is cut to something a missed lunch can reach. */
    const short = run({ hours: 6, larderPortions: 0, cat: { ...createCat(3), fed: 0 } });
    expect(short.cat.poorly).toBe(false);
  });

  it('comes round on care alone, without anybody paying a vet', () => {
    /* Red if `starvedAfter` stops counting down, or the recovery gate
       stops reading the tray. */
    const poorly: CatState = {
      ...createCat(3),
      fed: CAT.max,
      trayUses: 0,
      poorly: true,
      doing: 'hiding',
      starvedHours: CAT.poorly.afterHours,
    };
    /* Fed to the brim every six hours, and the tray kept empty. */
    let cat = poorly;
    let ledger = createCatLedger();
    const view: CatView = {
      clock: createClock(1, 8),
      occupantsHome: 3,
      sleepersHome: 0,
      larderPortions: 40,
    };
    for (let hour = 0; hour < CAT.poorly.recoverHours + 2; hour += 0.5) {
      const result = stepCat({ ...cat, fed: CAT.max, trayUses: 0 }, ledger, 0.5, view);
      cat = result.cat;
      ledger = result.ledger;
    }
    expect(cat.poorly).toBe(false);
    expect(cat.doing).not.toBe('hiding');
  });

  it('does not come round while the tray is still overflowing', () => {
    /* Red if the recovery gate stops checking `trayUsesAt`. */
    let cat: CatState = {
      ...createCat(3),
      fed: CAT.max,
      trayUses: CAT.poorly.trayUsesAt,
      poorly: true,
      doing: 'hiding',
      starvedHours: 0,
    };
    const view: CatView = {
      clock: createClock(1, 8),
      occupantsHome: 3,
      sleepersHome: 0,
      larderPortions: 40,
    };
    for (let hour = 0; hour < 48; hour += 1) {
      cat = stepCat({ ...cat, fed: CAT.max }, createCatLedger(), 1, view).cat;
    }
    expect(cat.poorly).toBe(true);
  });
});

describe('it is a simulation, not a guess', () => {
  it('replays the same week from the same seed', () => {
    /* Red the moment anything here reads a wall clock or an unseeded roll. */
    const a = run({ hours: 24 * 7, cat: createCat(99) });
    const b = run({ hours: 24 * 7, cat: createCat(99) });
    expect(b.cat).toEqual(a.cat);
    expect(b.events).toEqual(a.events);
    expect(b.ledger).toEqual(a.ledger);
  });

  it('has a different week from a different seed', () => {
    /* Red if the seed stops reaching the roll — a cat that ignores its
       generator would pass the test above and fail this one. */
    const a = run({ hours: 24 * 7, cat: createCat(99) });
    const b = run({ hours: 24 * 7, cat: createCat(100) });
    expect(b.events).not.toEqual(a.events);
  });

  it('runs a whole week without drawing an unseeded number', () => {
    /* The ban on unseeded numbers in `packages/sim` is a lint rule, and a
       lint rule only sees the code that is written down. This proves it at
       run time: the global is replaced with something that throws, and the
       cat runs a week through it. Reached through an alias because the lint
       rule would otherwise stop the test that enforces it. */
    const maths: { random: () => number } = Math;
    const real = maths.random;
    try {
      maths.random = (): number => {
        throw new Error('the sim drew an unseeded number');
      };
      expect(() => run({ hours: 24 * 7 })).not.toThrow();
    } finally {
      maths.random = real;
    }
  });

  it('resolves a long step rather than skipping what happened in it', () => {
    /* Red if the step's loop bound stops being worked out from the step. */
    const view: CatView = {
      clock: createClock(1, 8),
      occupantsHome: 3,
      sleepersHome: 0,
      larderPortions: 40,
    };
    const big = stepCat({ ...createCat(5), fed: 10, content: 10 }, createCatLedger(), 12, view);
    expect(big.events.length).toBeGreaterThan(1);
    expect(big.cat.doingMinutes).toBeLessThan(catDoing(big.cat).minutes);
  });

  it('keeps both meters inside their range whatever happens', () => {
    /* Red if `clampMeter` is dropped from either the decay or a consequence. */
    const long = run({ hours: 24 * 14, cat: { ...createCat(8), fed: 0, content: 0 } });
    expect(long.cat.fed).toBeGreaterThanOrEqual(CAT.min);
    expect(long.cat.fed).toBeLessThanOrEqual(CAT.max);
    expect(long.cat.content).toBeGreaterThanOrEqual(CAT.min);
    expect(long.cat.content).toBeLessThanOrEqual(CAT.max);
  });

  it('does nothing at all on a step of no time', () => {
    const cat = createCat(1);
    const ledger = createCatLedger();
    const view: CatView = {
      clock: createClock(1, 8),
      occupantsHome: 3,
      sleepersHome: 0,
      larderPortions: 40,
    };
    const still = stepCat(cat, ledger, 0, view);
    expect(still.cat).toBe(cat);
    expect(still.events).toEqual([]);
  });
});
