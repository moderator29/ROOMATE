/**
 * The pause data keeps the house style.
 *
 * Pause is the screen a lost player reads, so its lines are the ones most
 * worth holding to the rule: twelve words or fewer, no currency symbol, no
 * emoji, no country. The map of the game has its own promise to keep — every
 * way is named once, in one group, with a glyph the client can draw.
 */

import { describe, expect, it } from 'vitest';
import { PAUSE_COPY, tp } from './copy.js';
import { WAYS } from './ways.js';

/**
 * A symbol for real money, anywhere in a line.
 *
 * Written as escapes rather than the symbols themselves because
 * `packages/world/src/neutrality.test.ts` scans this repository for currency
 * characters and cannot tell a guard from a breach. Two guards watching the
 * same rule should not fail each other.
 */
const CURRENCY =
  /[\u0024\u20AC\u00A3\u00A5\u20A9\u20B9\u00A2\u20BD\u20BA\u20A6]/u;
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
    expect(tp('pause.rent.due', { days: 4 })).toBe('Due in 4 days');
  });

  it('leaves a placeholder alone when nothing was passed for it', () => {
    expect(tp('pause.today.due')).toBe('By day {day}');
  });
});

describe('the map of the game', () => {
  const ways = WAYS.flatMap((group) => group.ways);

  it('names every way exactly once', () => {
    expect(new Set(ways.map((way) => way.id)).size).toBe(ways.length);
  });

  it('gives every way its own glyph', () => {
    expect(new Set(ways.map((way) => way.icon)).size).toBe(ways.length);
  });

  it('keeps every group heading and note short', () => {
    for (const group of WAYS) {
      expect(words(group.title), group.id).toBeLessThanOrEqual(2);
      expect(words(group.note), group.id).toBeLessThanOrEqual(12);
      expect(CURRENCY.test(group.note)).toBe(false);
      expect(PICTOGRAPH.test(group.note)).toBe(false);
    }
  });

  it('keeps every label short enough for a tile on a phone', () => {
    for (const way of ways) {
      expect(words(way.label), way.id).toBeLessThanOrEqual(2);
      expect(PICTOGRAPH.test(way.label)).toBe(false);
    }
  });

  /*
   * The line is what pause is for: a lost player reads it and knows where
   * they can go. So it holds to the same rule as every line in the game,
   * and it may not be left blank — an empty line on a drawn row is the
   * filler `docs/FEEL.md` section 10 forbids.
   */
  it('gives every way a line of its own, inside the house rule', () => {
    const lines = new Set<string>();
    for (const way of ways) {
      expect(way.line.trim().length, way.id).toBeGreaterThan(0);
      expect(words(way.line), way.id).toBeLessThanOrEqual(12);
      expect(CURRENCY.test(way.line), way.id).toBe(false);
      expect(PICTOGRAPH.test(way.line), way.id).toBe(false);
      lines.add(way.line);
    }
    expect(lines.size).toBe(ways.length);
  });

  it('has no empty group', () => {
    for (const group of WAYS) expect(group.ways.length).toBeGreaterThan(0);
  });
});
