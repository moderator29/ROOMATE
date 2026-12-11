import { describe, expect, it } from 'vitest';
import { HUMOUR_LINES, HUMOUR_TUNING, type HumourOccasion } from './humour.js';

const OCCASIONS = [...new Set(HUMOUR_LINES.map((line) => line.occasion))] as HumourOccasion[];

describe('the comedy layer, as writing', () => {
  it('never lets a line carry a placeholder, which is the hard rule made structural', () => {
    /*
     * The founder, 10 December: "The player should never receive a
     * notification saying they earned money unless the transaction really
     * happened," and "the joke must never disguise the actual amount being
     * charged."
     *
     * A line that cannot interpolate cannot state a sum, so it cannot
     * misstate one. This is the assertion that keeps that true as the table
     * grows: the day somebody writes 'You earned {amount}!' the build stops.
     * Anything needing a number is a receipt, not a joke, and belongs in
     * `copy.ts`.
     */
    for (const line of HUMOUR_LINES) {
      expect(line.text, `${line.id} carries a placeholder`).not.toMatch(/\{[^}]*\}/);
    }
  });

  it('never lets a line carry a figure or a currency mark', () => {
    /*
     * The same rule from the other side: no digits, no money symbols.
     *
     * Written as the Unicode currency-symbol property rather than as a
     * list of the symbols themselves, for two reasons. It catches every
     * currency rather than the five somebody thought of — and this file is
     * itself a string in the repository, so spelling them out here trips
     * `packages/world/src/neutrality.test.ts`, which forbids a currency
     * mark anywhere in the engine because ROOMATE launches globally and
     * must never learn which country it is holding. That guard caught this
     * test on the first run, which is the guard working.
     */
    for (const line of HUMOUR_LINES) {
      expect(line.text, `${line.id} has a digit in it`).not.toMatch(/\d/);
      expect(line.text, `${line.id} has a currency mark`).not.toMatch(/\p{Sc}/u);
    }
  });

  it('keeps every line inside the twelve-word rule', () => {
    for (const line of HUMOUR_LINES) {
      const words = line.text.trim().split(/\s+/).length;
      expect(words, `${line.id} runs to ${String(words)} words`).toBeLessThanOrEqual(12);
    }
  });

  it('uses no emoji, and never says coming soon', () => {
    for (const line of HUMOUR_LINES) {
      expect(/\p{Extended_Pictographic}/u.test(line.text), `${line.id} has an emoji`).toBe(false);
      expect(line.text.toLowerCase(), line.id).not.toContain('coming soon');
    }
  });

  it('gives every id to exactly one line, because history remembers ids', () => {
    const seen = new Set<string>();
    for (const line of HUMOUR_LINES) {
      expect(seen.has(line.id), `${line.id} is used twice`).toBe(false);
      seen.add(line.id);
    }
  });

  it('writes at least three lines anybody can say, for every occasion', () => {
    /*
     * Three is the floor that lets the engine refuse to repeat itself even
     * before history is consulted, and they have to be lines *anybody* can
     * say: an occasion carried by three lines that each demand a
     * personality is silent for three players out of four.
     *
     * An hour window is deliberately not counted against a line here. It
     * narrows nobody: `late-night` only ever fires late at night, so a line
     * written to those hours is available to everyone the occasion reaches.
     * A personality is the only thing that excludes a player, so it is the
     * only thing this test treats as a restriction.
     */
    for (const occasion of OCCASIONS) {
      const anybody = HUMOUR_LINES.filter(
        (line) => line.occasion === occasion && line.personality === undefined,
      );
      expect(
        anybody.length,
        `${occasion} has ${String(anybody.length)} lines anybody can say`,
      ).toBeGreaterThanOrEqual(3);
    }
  });

  it('gives every line a weight above zero, or it is written and never heard', () => {
    for (const line of HUMOUR_LINES) {
      expect(line.weight, line.id).toBeGreaterThan(0);
    }
  });

  it('leaves most moments quiet, because comedy needs contrast', () => {
    /*
     * "Do not make every interaction a joke. Allow ordinary moments,
     * sincere relationships and peaceful gameplay too." A silence figure
     * that drifted down would turn the flat into a toy with three
     * recordings in it, and no other test would notice.
     */
    expect(HUMOUR_TUNING.silence).toBeGreaterThanOrEqual(0.5);
    expect(HUMOUR_TUNING.silence).toBeLessThan(1);
  });

  it('keeps the cooldown long enough to matter', () => {
    expect(HUMOUR_TUNING.cooldownMinutes).toBeGreaterThanOrEqual(60);
    expect(HUMOUR_TUNING.historyLength).toBeGreaterThanOrEqual(8);
  });
});
