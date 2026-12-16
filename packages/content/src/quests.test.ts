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
 * The pill never reaches the 290px it may grow to. It fills the top-left
 * HUD column, which is kept narrow so the HUD stays out of the middle of
 * the screen, and the line itself measures 127px at 780x360 — about
 * eighteen characters at `--t-small`.
 *
 * This number was 40 until 10 December, taken from the pill's maximum
 * rather than the width it is actually given. All five conditions passed
 * this test and all five were drawn with an ellipsis.
 * `tests/e2e/quest-card-fit.spec.ts` now measures the real box in a
 * browser; this stays as the fast guard that catches a long line before
 * anyone opens the game.
 */
const CONDITION_CHARS = 18;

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

describe('quest nudges', () => {
  for (const quest of QUESTS) {
    it(`${quest.id} is texted in a flatmate's voice, not as its rule`, () => {
      expect(quest.nudge).not.toContain(quest.condition);
      expect(quest.nudge.split(/\s+/).length).toBeLessThanOrEqual(12);
    });
  }
});
