import { describe, expect, it } from 'vitest';
import { messObjects } from '@roomate/content';
import { sameList } from './useSteadyList.ts';

describe('what stands in the flat stays put while nothing changes', () => {
  it('is the same mess when the flat is only a hair dirtier', () => {
    const before = messObjects({ cleanliness: 41.2 });
    const after = messObjects({ cleanliness: 41.19 });
    expect(before.length).toBeGreaterThan(0);
    expect(before).not.toBe(after);
    expect(sameList(before, after)).toBe(true);
  });

  it('is a new list when something appears, goes or moves', () => {
    const some = messObjects({ cleanliness: 41 });
    expect(sameList(some, messObjects({ cleanliness: 0 }))).toBe(false);
    expect(sameList(some, some.slice(1))).toBe(false);
    expect(
      sameList(
        some,
        some.map((one, i) => (i === 0 ? { ...one, x: one.x + 1 } : one)),
      ),
    ).toBe(false);
  });
});
