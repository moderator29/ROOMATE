import { describe, expect, it } from 'vitest';
import { AI } from '@roomate/content';
import { blockObject, isBlocked } from './blocked.js';

const NOW = 2 * 1440 + 600;

describe('an object a roommate could not reach', () => {
  it('is blocked for a short wait, then tried again', () => {
    const blocked = blockObject([], 'bed-a', NOW);
    expect(isBlocked(blocked, 'bed-a', NOW + 1)).toBe(true);
    expect(isBlocked(blocked, 'bed-a', NOW + AI.blockedRetryMinutes - 1)).toBe(true);
    expect(isBlocked(blocked, 'bed-a', NOW + AI.blockedRetryMinutes)).toBe(false);
  });

  it('never blocks for the whole day', () => {
    expect(AI.blockedRetryMinutes).toBeLessThan(120);
  });

  it('keeps one entry per object, the latest wait winning', () => {
    const once = blockObject([], 'sofa', NOW);
    const twice = blockObject(once, 'sofa', NOW + 30);
    expect(twice).toHaveLength(1);
    expect(isBlocked(twice, 'sofa', NOW + AI.blockedRetryMinutes + 10)).toBe(true);
  });

  it('remembers only a few objects', () => {
    let blocked = blockObject([], 'o0', NOW);
    for (let i = 1; i < AI.blockedObjects + 3; i += 1) {
      blocked = blockObject(blocked, `o${String(i)}`, NOW);
    }
    expect(blocked).toHaveLength(AI.blockedObjects);
    expect(isBlocked(blocked, 'o0', NOW + 1)).toBe(false);
  });
});
