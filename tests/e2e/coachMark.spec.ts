/**
 * The coach card has to be on the screen it is teaching.
 *
 * The flow walk found the first card the game ever shows — "Find your feet",
 * over the joystick — with its heading off the top edge on the main target
 * size, measured at y = -29.2px. The cause was a width-only media query:
 * `min-width: 820px` meant "tablet or bigger" and an 844px landscape phone
 * satisfied it, so the card was lifted 240px up a screen 390px tall.
 *
 * A landscape phone is wide and short. Width alone cannot tell it from a
 * tablet, and this is the second place tonight that mistake was found, so
 * the rule is written down here rather than left to a screenshot: the card
 * is inside its viewport, on all four playing sizes, for both of the anchors
 * that sit over a control.
 */

import { test, expect, type Page } from '@playwright/test';

/** The steps before each in-flat card, so it is the one on screen. */
const BEFORE: Readonly<Record<string, readonly string[]>> = {
  move: ['hello', 'account', 'character', 'world', 'household'],
  interact: ['hello', 'account', 'character', 'world', 'household', 'move'],
};

async function enterFlatAt(page: Page, step: keyof typeof BEFORE): Promise<void> {
  const profile = JSON.stringify(
    JSON.stringify({ welcome: { done: BEFORE[step], skipped: false } }),
  );
  await page.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${profile})`);
  await page.goto('/#play');
  await expect(page.getByTestId('pause-button')).toBeVisible({ timeout: 90_000 });
  /* The first card waits for the door to open, and a CPU opens it slowly. */
  await expect(page.getByTestId('scene-loading')).toHaveCount(0, { timeout: 120_000 });
}

test.describe('the coach card', () => {
  for (const step of ['move', 'interact'] as const) {
    test(`the "${step}" card is fully on screen`, async ({ page }, testInfo) => {
      // The flat warms three.js under software rendering: no GPU here.
      test.setTimeout(240_000);
      const viewport = page.viewportSize();
      if (!viewport) throw new Error('This spec needs a fixed viewport.');
      testInfo.annotations.push({
        type: 'size',
        description: `${viewport.width}x${viewport.height}`,
      });

      await enterFlatAt(page, step);
      const card = page.getByTestId('flat-coach');
      await expect(card).toBeVisible({ timeout: 30_000 });

      const box = await card.boundingBox();
      expect(box, 'the card has no box').not.toBeNull();
      if (box === null) return;

      // Each edge on its own, so a failure says which way it ran off.
      expect(Math.round(box.y), 'the heading is above the top edge').toBeGreaterThanOrEqual(0);
      expect(Math.round(box.x), 'the card starts left of the screen').toBeGreaterThanOrEqual(0);
      expect(
        Math.round(box.y + box.height),
        'the card runs past the bottom edge',
      ).toBeLessThanOrEqual(viewport.height);
      expect(
        Math.round(box.x + box.width),
        'the card runs past the right edge',
      ).toBeLessThanOrEqual(viewport.width);
    });
  }
});
