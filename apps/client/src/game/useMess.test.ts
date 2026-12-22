import { describe, expect, it } from 'vitest';
import { messObjects } from '@roomate/content';
import { messKey } from './useMess.ts';
import { sceneHour } from './Live.tsx';

describe('what the world is told, and how often', () => {
  it('keeps one mess key while cleanliness drifts between two lines', () => {
    const keys = new Set<string>();
    for (let value = 100; value >= 0; value -= 0.05) keys.add(messKey(value));
    expect(keys.size).toBeLessThanOrEqual(messObjects({ cleanliness: 0 }).length + 1);
    expect(messKey(100)).toBe('');
  });

  it('lists every piece of mess at the bottom', () => {
    expect(messKey(0).split(' ')).toEqual(messObjects({ cleanliness: 0 }).map((o) => o.id));
  });

  it('moves the scene hour in steps, never past the clock', () => {
    expect(sceneHour(600)).toBe(10);
    expect(sceneHour(604.9)).toBe(10);
    expect(sceneHour(605)).toBeGreaterThan(10);
  });
});
