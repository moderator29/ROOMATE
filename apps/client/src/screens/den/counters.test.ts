/**
 * The Mileposts read numbers; these are the numbers.
 *
 * The bug this catches is the quiet one: a counter that is never filled in
 * leaves its Mileposts at nought for ever, and the screen looks finished
 * while a fifth of it can never move. That is exactly what had happened —
 * five metrics were read and none of them was ever written — so three of
 * them are now derived from the jar that already holds them, and the two
 * nothing can count yet are named and left off the road.
 */

import { describe, expect, it } from 'vitest';
import { MILEPOSTS, MILEPOST_METRICS } from '@roomate/content';
import { road } from '@roomate/sim';
import type { Txn } from '@roomate/sim';
import {
  UNCOUNTED,
  counted,
  milepostCounters,
  type CounterSource,
  type JarSource,
} from './counters.ts';

const FRESH: CounterSource = {
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0, coinsEarnedMinor: 0 },
  counters: {},
  owned: {},
  xp: 0,
};

const EMPTY_JAR: JarSource = { potMinor: 0, papers: [], ledger: [] };

/** One ledger entry, with only the fields a counter reads varying. */
function txn(id: number, kind: Txn['kind'], amountMinor: number): Txn {
  return {
    id,
    kind,
    amountMinor,
    balanceAfter: 0,
    day: 3,
    minuteOfDay: 600,
    counterparty: '',
    note: '',
  };
}

describe('the counters behind the Mileposts', () => {
  it('answers every metric a Milepost may read', () => {
    const counters = milepostCounters(FRESH, EMPTY_JAR);
    for (const metric of MILEPOST_METRICS) {
      expect(typeof counters[metric], metric).toBe('number');
    }
  });

  it('reads the level off the experience, not off a stored level', () => {
    expect(milepostCounters({ ...FRESH, xp: 0 }, EMPTY_JAR).level).toBe(1);
    expect(milepostCounters({ ...FRESH, xp: 2000 }, EMPTY_JAR).level).toBeGreaterThan(1);
  });

  it('counts things owned, not lines owned', () => {
    const counters = milepostCounters({ ...FRESH, owned: { noodles: 3, mug: 1 } }, EMPTY_JAR);
    expect(counters.itemsOwned).toBe(4);
  });

  it('moves a Milepost when its own counter moves', () => {
    const before = road(MILEPOSTS, milepostCounters(FRESH, EMPTY_JAR));
    const after = road(
      MILEPOSTS,
      milepostCounters(
        {
          ...FRESH,
          stats: {
            daysSurvived: 1,
            choresDone: 1,
            rentPaid: 0,
            snacksStolen: 0,
            coinsEarnedMinor: 0,
          },
        },
        EMPTY_JAR,
      ),
    );
    expect(before.filter((stop) => stop.done)).toHaveLength(0);
    expect(after.filter((stop) => stop.done).map((stop) => stop.milestone.id)).toEqual(
      expect.arrayContaining(['first-day', 'first-chore']),
    );
  });
});

describe('the three the jar already knows', () => {
  it('READS WHAT IS PUT BY OFF THE POT, NOT OFF A COUNTER', () => {
    // The player could be holding 60 in the Stash while the Milepost said
    // nought of a hundred, because nothing ever incremented the counter.
    const counters = milepostCounters(FRESH, { ...EMPTY_JAR, potMinor: 6_000 });
    expect(counters.stashMinor).toBe(6_000);
  });

  it('COUNTS THE PAPERS ACTUALLY ON FILE', () => {
    const papers = [
      { id: 'resident-card', issuedDay: 1 },
      { id: 'work-permit', issuedDay: 2 },
    ];
    const counters = milepostCounters(FRESH, { ...EMPTY_JAR, papers });
    expect(counters.papersHeld).toBe(2);
  });

  it('ADDS UP EVERY TRANSFER OUT, AND NOTHING ELSE', () => {
    // Rent and the week's shopping are not coins sent to a player. Counting
    // them would pass "Sent coins to somebody" for paying the landlord.
    const ledger = [
      txn(1, 'transfer-out', 2_500),
      txn(2, 'transfer-out', 1_000),
      txn(3, 'rent', 120_000),
      txn(4, 'spend', 900),
      txn(5, 'earn', 4_000),
    ];
    const counters = milepostCounters(FRESH, { ...EMPTY_JAR, ledger });
    expect(counters.coinsSent).toBe(3_500);
  });
});

describe('the Mileposts nothing can count yet', () => {
  it('NAMES ONLY METRICS A MILEPOST REALLY READS', () => {
    // A stale entry here would quietly hide a Milepost that works.
    const read = new Set(MILEPOSTS.map((stop) => stop.metric));
    for (const metric of UNCOUNTED) {
      expect(read.has(metric), `${metric} is on no Milepost`).toBe(true);
    }
  });

  it('LEAVES THEM OFF THE ROAD RATHER THAN DRAWING A BAR THAT CANNOT MOVE', () => {
    const shown = counted(MILEPOSTS);
    expect(shown.length).toBeLessThan(MILEPOSTS.length);
    for (const stop of shown) {
      expect(UNCOUNTED).not.toContain(stop.metric);
    }
  });

  it('still shows most of the road, so the screen is worth opening', () => {
    expect(counted(MILEPOSTS).length).toBeGreaterThan(MILEPOSTS.length / 2);
  });
});
