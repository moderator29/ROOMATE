/**
 * The Mileposts read numbers; these are the numbers.
 *
 * The bug this catches is the quiet one: a counter that is never filled in
 * leaves its Mileposts at nought for ever, and the screen looks finished
 * while a fifth of it can never move.
 */

import { describe, expect, it } from 'vitest';
import { MILEPOSTS, MILEPOST_METRICS } from '@roomate/content';
import { road } from '@roomate/sim';
import { milepostCounters, type CounterSource } from './counters.ts';

const FRESH: CounterSource = {
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  counters: {},
  owned: {},
  xp: 0,
};

describe('the counters behind the Mileposts', () => {
  it('answers every metric a Milepost may read', () => {
    const counters = milepostCounters(FRESH);
    for (const metric of MILEPOST_METRICS) {
      expect(typeof counters[metric], metric).toBe('number');
    }
  });

  it('reads the level off the experience, not off a stored level', () => {
    expect(milepostCounters({ ...FRESH, xp: 0 }).level).toBe(1);
    expect(milepostCounters({ ...FRESH, xp: 2000 }).level).toBeGreaterThan(1);
  });

  it('counts things owned, not lines owned', () => {
    const counters = milepostCounters({ ...FRESH, owned: { noodles: 3, mug: 1 } });
    expect(counters.itemsOwned).toBe(4);
  });

  it('moves a Milepost when its own counter moves', () => {
    const before = road(MILEPOSTS, milepostCounters(FRESH));
    const after = road(
      MILEPOSTS,
      milepostCounters({
        ...FRESH,
        stats: { daysSurvived: 1, choresDone: 1, rentPaid: 0, snacksStolen: 0 },
      }),
    );
    expect(before.filter((stop) => stop.done)).toHaveLength(0);
    expect(after.filter((stop) => stop.done).map((stop) => stop.milestone.id)).toEqual(
      expect.arrayContaining(['first-day', 'first-chore']),
    );
  });
});
