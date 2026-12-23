/**
 * The pause data keeps the house style.
 *
 * Pause is the screen a lost player reads, so its lines are the ones most
 * worth holding to the rule: twelve words or fewer, no currency symbol, no
 * emoji, no country.
 */

import { describe, expect, it } from 'vitest';
import { PAUSE_COPY, tp } from './copy.js';

/**
 * A symbol for real money, anywhere in a line.
 *
 * Written as escapes rather than the symbols themselves because
 * `packages/world/src/neutrality.test.ts` scans this repository for currency
 * characters and cannot tell a guard from a breach. Two guards watching the
 * same rule should not fail each other.
 */
const CURRENCY = /[\u0024\u20AC\u00A3\u00A5\u20A9\u20B9\u00A2\u20BD\u20BA\u20A6]/u;
/** Anything pictographic. The interface uses Lucide and the game's own art. */
const PICTOGRAPH = /\p{Extended_Pictographic}/u;

function words(line: string): number {
  return line.trim().split(/\s+/).length;
}

describe('pause copy', () => {
  for (const [id, line] of Object.entries(PAUSE_COPY)) {
    it(`${id}: is twelve words or fewer`, () => {
      expect(words(line)).toBeLessThanOrEqual(12);
    });

    it(`${id}: names no currency and draws no pictograph`, () => {
      expect(CURRENCY.test(line)).toBe(false);
      expect(PICTOGRAPH.test(line)).toBe(false);
    });
  }

  it('fills the placeholders it is given', () => {
    expect(tp('pause.rent.due', { days: 4 })).toBe('Rent due in 4 days');
  });

  it('leaves a placeholder alone when nothing was passed for it', () => {
    expect(tp('pause.rent.due')).toBe('Rent due in {days} days');
  });
});
