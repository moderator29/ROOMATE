import { describe, expect, it } from 'vitest';
import { keepSame, keepUnchanged } from './keepSame.ts';
import { useGameStore } from './store.ts';

describe('keeping what did not change', () => {
  it('hands back the old object when the new one says the same', () => {
    const before = [
      { id: 'sofa', at: { x: 1, z: 2 } },
      { id: 'tap', at: null },
    ];
    expect(keepSame(before, structuredClone(before))).toBe(before);
  });

  it('keeps the parts that did not move beside one that did', () => {
    const before = { rest: { x: 1, z: 2 }, progress: 0.1 };
    const next = keepSame(before, { rest: { x: 1, z: 2 }, progress: 0.2 });
    expect(next).toEqual({ rest: { x: 1, z: 2 }, progress: 0.2 });
    expect(next.rest).toBe(before.rest);
  });

  it('takes a list that grew, shrank or emptied, and anything to or from null', () => {
    expect(keepSame([1, 2], [1, 2, 3])).toEqual([1, 2, 3]);
    expect(keepSame([1, 2], [1])).toEqual([1]);
    expect(keepSame([1, 2], [])).toEqual([]);
    expect(keepSame<object | null>({ a: 1 }, null)).toBeNull();
    expect(keepSame<object | null>(null, { a: 1 })).toEqual({ a: 1 });
  });

  it('tells a missing key from one that is undefined', () => {
    const before: { a?: number | undefined; b?: number | undefined } = { a: undefined };
    expect(Object.keys(keepSame(before, { b: undefined }))).toEqual(['b']);
  });

  it('settles what the game works out each time, and lets an event through as news', () => {
    const opening = useGameStore.getInitialState();
    const gesture = { kind: 'scratch', startedMinute: 20, seconds: 1.8 } as const;
    const bubbles: typeof opening.bubbles = [];
    const before = { ...opening, gesture };
    const kept = keepUnchanged(before, { gesture: { ...gesture }, bubbles });
    expect(kept.gesture).toBe(gesture);
    expect(kept.bubbles).toBe(bubbles);
    expect('nearby' in kept).toBe(false);
  });
});
