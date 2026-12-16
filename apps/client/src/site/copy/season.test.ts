import { SEASON } from '@roomate/content';
import { describe, expect, it } from 'vitest';
import { ACTIVE_SEASON } from './season.ts';

describe('site season', () => {
  it('wears the season the game is in', () => {
    expect(ACTIVE_SEASON).toBe(SEASON);
  });
});
