import { describe, expect, it } from 'vitest';
import { WINTER } from '@roomate/content';

/** Where an adult raccoon's eyes are, metres off the ground: over the middle of a head that is half of him. */
const EYES_M = 0.95;

describe('breath in the cold', () => {
  const b = WINTER.breath;

  it('is a small cloud before the mouth, and never over the eyes', () => {
    /* The largest puff is a fifth over the size asked for (`Breath.tsx`). */
    const top = b.mouthM + b.riseM + (b.endM * 1.2) / 2;
    expect(top).toBeLessThan(EYES_M);
    expect(b.aheadM).toBeGreaterThan(b.endM / 2);
  });

  it('is gone in half a second', () => {
    expect(b.lifeS).toBeLessThanOrEqual(0.5);
  });
});
