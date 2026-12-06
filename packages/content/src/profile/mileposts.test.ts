import { describe, expect, it } from 'vitest';
import { MILEPOSTS, MILEPOST_METRICS, milepost } from './mileposts.js';

describe('the mileposts', () => {
  it('gives every one a unique id', () => {
    expect(new Set(MILEPOSTS.map((m) => m.id)).size).toBe(MILEPOSTS.length);
  });

  it('READS ONLY COUNTERS THAT EXIST', () => {
    // A typo'd counter reads nought for ever: the Milepost sits unpassed
    // with nothing on the screen to explain why.
    for (const stop of MILEPOSTS) {
      expect(MILEPOST_METRICS, `${stop.id} reads "${stop.metric}"`).toContain(stop.metric);
    }
  });

  it('uses every counter it declares, so none is dead', () => {
    const used = new Set(MILEPOSTS.map((m) => m.metric));
    for (const metric of MILEPOST_METRICS) {
      expect(used, `nothing reads ${metric}`).toContain(metric);
    }
  });

  it('is passed at a real number, above nothing', () => {
    for (const stop of MILEPOSTS) {
      expect(Number.isInteger(stop.at), stop.id).toBe(true);
      expect(stop.at, stop.id).toBeGreaterThan(0);
    }
  });

  it('writes every one as something that happened', () => {
    for (const stop of MILEPOSTS) {
      expect(stop.label.split(/\s+/).length, `${stop.id} too long`).toBeLessThanOrEqual(6);
      // Past tense, not a task: no imperative opener.
      expect(stop.label, stop.id).not.toMatch(/^(pay|do|get|buy|make|go|reach|collect|earn)\b/i);
    }
  });

  it('starts with something a new player passes in their first minutes', () => {
    const firsts = MILEPOSTS.filter((m) => m.at === 1);
    expect(firsts.length).toBeGreaterThanOrEqual(3);
  });

  it('has a hard one for every easy one, so the road keeps going', () => {
    expect(MILEPOSTS.filter((m) => m.at >= 50).length).toBeGreaterThanOrEqual(4);
  });

  // Country-neutrality and currency symbols are covered for the whole of
  // `packages/content` by `packages/world/src/neutrality.test.ts`.

  it('looks one up by id', () => {
    expect(milepost('first-rent')?.label).toBe('Paid rent on time');
    expect(milepost('nothing-like-it')).toBeUndefined();
  });
});
