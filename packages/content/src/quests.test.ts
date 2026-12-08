/**
 * The quest copy has to fit the pill it is shown in.
 *
 * The quest card used to be a three-line announcement with its own border
 * and a progress bar. The founder's note of 8 December turned it into a
 * pill the same height and shape as the action buttons beside it, and a
 * pill shows one line. The moment it did, "Say hello to the other two.
 * Both are home." arrived on a phone as "Say hello to the other t...".
 *
 * Twelve words was already the rule, and it was the wrong rule: that one
 * was nine words. What matters is characters, because what runs out is
 * width. So this holds both, and the next line somebody writes is caught
 * here instead of in a screenshot nobody looked at.
 */

import { describe, expect, it } from 'vitest';
import { QUESTS } from './quests.js';

/**
 * Measured against the pill at its widest: 290px, less a 34px icon, its
 * gaps and its padding, at `--t-small`. Longer than this and the condition
 * ends in an ellipsis on the game's main target, 844x390.
 */
const CONDITION_CHARS = 40;

/** A name is three or four words on one line, and sits above the condition. */
const TITLE_CHARS = 26;

describe('quest copy fits the card it is shown in', () => {
  for (const quest of QUESTS) {
    it(`${quest.id} keeps its condition inside the pill`, () => {
      expect(
        quest.condition.length,
        `"${quest.condition}" is ${String(quest.condition.length)} characters and will truncate`,
      ).toBeLessThanOrEqual(CONDITION_CHARS);
      expect(quest.condition.split(/\s+/).length).toBeLessThanOrEqual(12);
    });

    it(`${quest.id} keeps its title short`, () => {
      expect(
        quest.title.length,
        `"${quest.title}" is ${String(quest.title.length)} characters`,
      ).toBeLessThanOrEqual(TITLE_CHARS);
    });

    it(`${quest.id} says something when it is done`, () => {
      expect(quest.done.trim().length).toBeGreaterThan(0);
    });
  }
});
