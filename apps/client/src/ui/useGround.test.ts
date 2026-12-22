import { describe, expect, it } from 'vitest';
import { groundAt } from './useGround.ts';

describe('the ground of a panel', () => {
  it('is daylight while it is light out, and ink from evening to dawn', () => {
    expect(groundAt('morning')).toBe('day');
    expect(groundAt('afternoon')).toBe('day');
    expect(groundAt('evening')).toBe('ink');
    expect(groundAt('night')).toBe('ink');
  });
});
