/**
 * The quest card must not cut its own sentence in half.
 *
 * The card is one line of name over one line of condition, both `nowrap`
 * with an ellipsis, inside 280px that already holds a 34px icon. That is
 * about twenty-four characters, and every condition the game shipped was
 * longer, so the card quietly ended each of them in "...". A screenshot
 * caught it; nothing in the suite did, because the DOM still holds the
 * whole string however little of it is drawn.
 *
 * So this measures the drawn box instead: a line that fits has a
 * `scrollWidth` no wider than its `clientWidth`. It fails on any copy too
 * long for the card, at the smallest size we ship.
 */

import { test, expect } from '@playwright/test';

const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32000,
  level: 1,
  xp: 0,
  settings: {
    masterVolume: 0,
    soundVolume: 0,
    musicVolume: 0,
    muted: true,
    quality: 'low',
    reducedMotion: true,
    haptics: false,
    textSize: 'regular',
    stickSide: 'left',
    highContrast: false,
  },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
  build: { height: 1, girth: 1 },
};

test('the quest card shows its whole line', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-small', 'The narrowest screen is the test.');
  test.setTimeout(180_000);

  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );
  await page.goto('/#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });

  const condition = page.getByTestId('quest-condition');
  /* A new job stands open for a moment, then folds: open it again to measure. */
  const toggle = page.getByTestId('quest-toggle');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false', { timeout: 30_000 });
  await toggle.click();
  await expect(condition).toBeVisible();

  // Every line the game can put in this card. They live in
  // `packages/content/src/quests.ts`; the root test project cannot import a
  // workspace package, so they are named here and `quests.test.ts` holds the
  // character limit that keeps the two in step.
  const LINES = [
    '1,200 by Day 7.',
    'Above 85 by Day 3.',
    '4 chores by Day 5.',
    '3 days well fed.',
    'Say hello to all.',
  ] as const;

  // Measured in the real card, in the real face and size: the one on screen
  // is only the one that happens to be open.
  const tooWide = await condition.evaluate((el, texts: readonly string[]) => {
    const was = el.textContent;
    const bad: { text: string; needs: number; has: number }[] = [];
    for (const text of texts) {
      el.textContent = text;
      if (el.scrollWidth > el.clientWidth) {
        bad.push({ text, needs: el.scrollWidth, has: el.clientWidth });
      }
    }
    el.textContent = was;
    return bad;
  }, LINES);

  expect(
    tooWide.map((b) => `"${b.text}" needs ${b.needs}px, the card gives ${b.has}px`).join('; '),
    'these quest conditions are drawn with an ellipsis',
  ).toBe('');
});
