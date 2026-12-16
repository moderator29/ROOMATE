import { afterEach, describe, expect, it } from 'vitest';
import { parseBadges, useBadges } from './badges.ts';

describe('badges', () => {
  afterEach(() => {
    useBadges.getState().reset();
  });

  it('keeps a badge once won, and says which ones are new', () => {
    expect(useBadges.getState().earn(['top-grade'])).toEqual(['top-grade']);
    expect(useBadges.getState().earn(['top-grade', 'rent-day'])).toEqual(['rent-day']);
    // A week later the A has left the recap history; the badge has not left.
    expect(useBadges.getState().earn([])).toEqual([]);
    expect(useBadges.getState().won).toEqual(['top-grade', 'rent-day']);
  });

  it('reads a damaged save as nothing won', () => {
    expect(parseBadges('nope')).toEqual([]);
  });
});
