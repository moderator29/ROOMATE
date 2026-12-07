import { describe, expect, it } from 'vitest';
import { DEAL_REACH_M, apart, nearestWithin } from './nearby.ts';

const ME = { x: 0, z: 0 };

describe('who you are standing next to', () => {
  it('is nobody in an empty flat', () => {
    expect(nearestWithin(ME, [])).toBeNull();
  });

  it('is nobody when everyone is across the room', () => {
    expect(nearestWithin(ME, [{ sessionId: 'a', x: 9, z: 0 }])).toBeNull();
  });

  it('is the closest one in reach', () => {
    const closest = nearestWithin(ME, [
      { sessionId: 'far', x: 2, z: 0 },
      { sessionId: 'near', x: 0.5, z: 0 },
    ]);
    expect(closest).toBe('near');
  });

  it('ignores the ones out of reach even when they are the only ones moving', () => {
    const closest = nearestWithin(ME, [
      { sessionId: 'out', x: DEAL_REACH_M + 0.01, z: 0 },
      { sessionId: 'in', x: DEAL_REACH_M - 0.01, z: 0 },
    ]);
    expect(closest).toBe('in');
  });

  it('counts somebody exactly at the reach as in reach', () => {
    expect(nearestWithin(ME, [{ sessionId: 'edge', x: DEAL_REACH_M, z: 0 }])).toBe('edge');
  });

  it('keeps the first of two at the same distance, so the card does not flicker', () => {
    const tied = [
      { sessionId: 'first', x: 1, z: 0 },
      { sessionId: 'second', x: -1, z: 0 },
    ];
    expect(nearestWithin(ME, tied)).toBe('first');
    expect(nearestWithin(ME, [...tied].reverse())).toBe('second');
  });

  it('measures on both axes, not one', () => {
    expect(apart(ME, { x: 3, z: 4 })).toBe(5);
  });
});
