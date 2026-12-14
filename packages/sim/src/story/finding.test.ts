import { describe, expect, it } from 'vitest';
import { findingAt } from './finding.js';

describe('finding people, told as beats', () => {
  it('walks the beats one after another while the room has not answered', () => {
    expect(findingAt(0, 'looking', 3, 1)).toEqual({
      index: 0,
      progress: 0,
      state: 'walking',
      total: 4,
    });
    const mid = findingAt(1.5, 'looking', 3, 1);
    expect(mid.index).toBe(1);
    expect(mid.progress).toBeCloseTo(0.5);
    expect(mid.state).toBe('walking');
  });

  it('holds full on the last walk beat, and never ticks the find on its own', () => {
    for (const seconds of [3, 4, 60, 3600]) {
      const mark = findingAt(seconds, 'looking', 3, 1);
      expect(mark).toEqual({ index: 2, progress: 1, state: 'holding', total: 4 });
    }
  });

  it('ticks the find the moment the room answers, even mid-walk', () => {
    expect(findingAt(0.2, 'found', 3, 1)).toEqual({
      index: 3,
      progress: 1,
      state: 'found',
      total: 4,
    });
  });

  it('puts a failure on the beat the search had reached, never on the find', () => {
    const early = findingAt(1.2, 'failed', 3, 1);
    expect(early.index).toBe(1);
    expect(early.state).toBe('failed');
    const late = findingAt(99, 'failed', 3, 1);
    expect(late.index).toBe(2);
    expect(late.state).toBe('failed');
  });

  it('survives nonsense input without throwing or going backwards', () => {
    expect(findingAt(-5, 'looking', 0, 0).index).toBe(0);
    expect(findingAt(Number.POSITIVE_INFINITY, 'looking', 3, 1).index).toBe(2);
  });
});
