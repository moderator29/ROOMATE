import { describe, expect, it } from 'vitest';
import { hashUnit } from './crowdCasting.ts';
import { stableRoll } from './stableRoll.ts';

describe('stableRoll', () => {
  it('spreads keys that differ only in their last character', () => {
    const keys = Array.from({ length: 8 }, (_, g) => `block-0-1-lot-3:c${g}`);
    const rolls = keys.map(stableRoll);
    const spread = Math.max(...rolls) - Math.min(...rolls);
    expect(spread).toBeGreaterThan(0.5);
    /* The plain FNV hash bunches them: the bug this exists for. */
    const plain = keys.map(hashUnit);
    expect(Math.max(...plain) - Math.min(...plain)).toBeLessThan(spread);
    for (const roll of rolls) {
      expect(roll).toBeGreaterThanOrEqual(0);
      expect(roll).toBeLessThan(1);
    }
    expect(stableRoll('same')).toBe(stableRoll('same'));
  });
});
