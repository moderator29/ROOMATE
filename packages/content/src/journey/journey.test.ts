import { describe, expect, it } from 'vitest';
import { MILEPOSTS, type MilepostMetric } from '../profile/mileposts.js';
import { ASPIRATIONS, DEFAULT_ASPIRATION_ID, aspiration } from './aspirations.js';
import { JOURNEY_ACHIEVEMENT_COUNT, JOURNEY_ACHIEVEMENT_IDS } from './achievements.js';
import { CONFRONTATIONS, EVICTION_NOTICE, confrontation } from './confrontations.js';
import { LEASE } from './lease.js';
import { EVICTION } from './eviction.js';
import { JOURNEY_COPY, j } from './copy.js';

/**
 * Counters nothing in the game moves yet. Kept in step with `UNCOUNTED` in
 * `apps/client/src/screens/den/counters.ts`: a step or an achievement that
 * reads one of these is a bar that can never fill.
 */
const UNCOUNTED: readonly MilepostMetric[] = ['friendsMade', 'placesVisited'];

/**
 * Real currency symbols, built from their code points.
 *
 * Written this way on purpose: `packages/world/src/neutrality.test.ts`
 * scans every file in content for one, and a guard that trips another guard
 * is a guard somebody switches off.
 */
const CURRENCY_SYMBOL = new RegExp(
  `[${[0x24, 0xa3, 0x20ac, 0xa5, 0x20a6, 0x20b9].map((code) => String.fromCodePoint(code)).join('')}]`,
);

describe('the achievements the card counts', () => {
  it('is ten, as the board says', () => {
    expect(JOURNEY_ACHIEVEMENT_COUNT).toBe(10);
  });

  it('names only Mileposts that exist', () => {
    const known = new Set(MILEPOSTS.map((stop) => stop.id));
    expect(JOURNEY_ACHIEVEMENT_IDS.filter((id) => !known.has(id))).toEqual([]);
  });

  it('names each one once', () => {
    expect(new Set(JOURNEY_ACHIEVEMENT_IDS).size).toBe(JOURNEY_ACHIEVEMENT_IDS.length);
  });

  it('counts nothing the game cannot count', () => {
    const uncounted = JOURNEY_ACHIEVEMENT_IDS.filter((id) => {
      const stop = MILEPOSTS.find((m) => m.id === id);
      return stop !== undefined && UNCOUNTED.includes(stop.metric);
    });
    expect(uncounted).toEqual([]);
  });

  it('is reachable inside one lease', () => {
    const tooFar = JOURNEY_ACHIEVEMENT_IDS.filter((id) => {
      const stop = MILEPOSTS.find((m) => m.id === id);
      return stop?.metric === 'daysSurvived' && stop.at > LEASE.days;
    });
    expect(tooFar).toEqual([]);
  });
});

describe('aspirations', () => {
  it('has the one the board names, and it is the default', () => {
    const def = aspiration(DEFAULT_ASPIRATION_ID);
    expect(def?.label).toBe('Become a Successful Raccoon');
  });

  it('reads only counters the game moves', () => {
    const bad = ASPIRATIONS.flatMap((def) =>
      def.steps.filter((step) => UNCOUNTED.includes(step.metric)).map((step) => step.id),
    );
    expect(bad).toEqual([]);
  });

  it('gives every step a rising target per metric', () => {
    for (const def of ASPIRATIONS) {
      const seen = new Map<MilepostMetric, number>();
      for (const step of def.steps) {
        const last = seen.get(step.metric);
        if (last !== undefined) expect(step.at).toBeGreaterThan(last);
        seen.set(step.metric, step.at);
      }
    }
  });

  it('gives every aspiration at least three rungs', () => {
    for (const def of ASPIRATIONS) expect(def.steps.length).toBeGreaterThanOrEqual(3);
  });
});

describe('confrontations', () => {
  it('finds one by id', () => {
    expect(confrontation('landlord-eviction')).toBe(EVICTION_NOTICE);
    expect(confrontation('nobody-at-all')).toBeUndefined();
  });

  it('gives every choice a label of twelve words or fewer', () => {
    for (const def of CONFRONTATIONS) {
      for (const choice of def.choices) {
        expect(choice.label.split(/\s+/).length).toBeLessThanOrEqual(12);
      }
    }
  });

  it('gives every chancy choice somewhere to fall', () => {
    for (const def of CONFRONTATIONS) {
      for (const choice of def.choices) {
        if (choice.chance !== undefined) expect(choice.failure).toBeDefined();
      }
    }
  });

  it('never writes a money figure into a line', () => {
    for (const def of CONFRONTATIONS) {
      const lines = [def.line, ...def.choices.flatMap((c) => [c.label, c.outcome])];
      for (const line of lines) expect(line).not.toMatch(/\d/);
    }
  });

  it('puts the landlord two board choices in the stack', () => {
    const ids = EVICTION_NOTICE.choices.map((choice) => choice.id);
    expect(ids).toContain('negotiate');
    expect(ids).toContain('hide');
  });
});

describe('the eviction ladder', () => {
  it('falls from clear, through the notice, to final', () => {
    expect(EVICTION.startPatience).toBe(EVICTION.patienceMax);
    expect(EVICTION.noticeAt).toBeGreaterThan(EVICTION.finalAt);
    expect(EVICTION.finalAt).toBeGreaterThan(EVICTION.patienceMin);
  });

  it('warns on the first missed rent day and serves the notice on the second', () => {
    const once = EVICTION.startPatience - EVICTION.patiencePerMissedDay;
    expect(once).toBeGreaterThan(EVICTION.noticeAt);
    expect(once - EVICTION.patiencePerMissedDay).toBeLessThanOrEqual(EVICTION.noticeAt);
  });
});

describe('the journey copy table', () => {
  it('fills its placeholders', () => {
    expect(j('journey.day', { day: 7, total: 30 })).toBe('Day 7 / 30');
  });

  it('leaves a placeholder it was given nothing for', () => {
    expect(j('journey.day', { day: 7 })).toContain('{total}');
  });

  it('has no emoji and no currency symbol in any line', () => {
    for (const line of Object.values(JOURNEY_COPY)) {
      expect(line).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
      /* Built from code points so this file is not itself a currency
         symbol in the neutrality guard's eyes. */
      expect(line).not.toMatch(CURRENCY_SYMBOL);
    }
  });
});
