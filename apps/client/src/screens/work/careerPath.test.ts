/**
 * The ladder has to be a ladder: every rung above the last, the same answer
 * twice running, and an honest end rather than a blank.
 */

import { describe, expect, it } from 'vitest';
import { SHIFTS } from '@roomate/content';
import { nextRung } from './careerPath.ts';

describe('where a job leads', () => {
  it('points at the next rung up and never at itself', () => {
    for (const shift of SHIFTS) {
      const next = nextRung(shift);
      if (next === null) continue;
      expect(next.id).not.toBe(shift.id);
      expect(next.payMinor).toBeGreaterThan(shift.payMinor);
    }
  });

  it('takes the smallest step up, not the biggest', () => {
    const lowest = [...SHIFTS].sort((a, b) => a.payMinor - b.payMinor)[0];
    expect(lowest).toBeDefined();
    if (lowest === undefined) return;
    const next = nextRung(lowest);
    const others = SHIFTS.filter((s) => s.payMinor > lowest.payMinor).map((s) => s.payMinor);
    expect(next?.payMinor).toBe(Math.min(...others));
  });

  it('says nothing is above the best paid one', () => {
    const best = [...SHIFTS].sort((a, b) => b.payMinor - a.payMinor)[0];
    expect(best).toBeDefined();
    if (best === undefined) return;
    expect(nextRung(best)).toBeNull();
  });

  it('gives the same answer twice, so the ladder does not move', () => {
    const [first] = SHIFTS;
    expect(first).toBeDefined();
    if (first === undefined) return;
    expect(nextRung(first)?.id).toBe(nextRung(first)?.id);
  });

  it('breaks a tie on pay by id rather than by luck', () => {
    const tied = [
      { ...SHIFTS[0], id: 'a-one', payMinor: 100 },
      { ...SHIFTS[0], id: 'b-two', payMinor: 200 },
      { ...SHIFTS[0], id: 'a-two', payMinor: 200 },
    ] as ShiftList;
    expect(nextRung(tied[0], tied)?.id).toBe('a-two');
  });
});

type ShiftList = readonly (typeof SHIFTS)[number][] & { 0: (typeof SHIFTS)[number] };
