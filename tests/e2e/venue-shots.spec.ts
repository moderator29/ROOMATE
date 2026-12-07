/**
 * Proof shots of the retail street, at the five sizes from CLAUDE.md §3.
 *
 * Six shopfronts, the counter with a price comparison open on it, the
 * grocer's inside, and a shut stall with the hour on its door. Each one is a
 * fifteen to eighty metre walk from the flat, so each starts at the counter
 * through `?at=`, which is what that developer parameter is for. Nothing is
 * faked: the shop is the generated building, the keeper is the venue's own
 * keeper, the prices are the venue's own prices, and a shut shop is shut
 * because the sim clock says so. The walking and the buying are proved on
 * the keys in `venues.spec.ts`.
 */

import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/laneK';

/** A player with a week's coins, past the welcome, sound off. */
const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 400_000,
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

/** The six venues, in the order they stand along the Row. */
const FRONTS = [
  'clothing-stall',
  'corner-shop',
  'hardware-stall',
  'market-stalls',
  'homeware-showroom',
] as const;

async function standAt(page: Page, venue: string): Promise<void> {
  await page.goto(`/?at=${venue}#play`);
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await expect(page.getByTestId('counter-prompt')).toBeVisible({ timeout: 30_000 });
  /* One beat for the arrival transition and the first instanced draw. */
  await page.waitForTimeout(1800);
}

test('the shops on Market Row, at every size', async ({ page }, info) => {
  test.setTimeout(300_000);
  const size = `${info.project.use.viewport?.width ?? 0}x${info.project.use.viewport?.height ?? 0}`;

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(
      JSON.stringify(PROFILE),
    )}); window.localStorage.removeItem('roomate.things.v1');`,
  );

  for (const venue of FRONTS) {
    await standAt(page, venue);
    await page.screenshot({ path: `${OUT}/front-${venue}-${size}.png` });
  }

  /* The buy: the dearest shop in the game, with the market's price beside it. */
  await standAt(page, 'corner-shop');
  await page.getByTestId('counter-prompt').click();
  await expect(page.getByTestId('counter-panel')).toBeVisible();
  await page.screenshot({ path: `${OUT}/counter-${size}.png` });

  const row = page.getByTestId('counter-stock').locator('[data-testid^="stock-"]').first();
  await row.click();
  await expect(page.locator('[data-testid^="quote-"]')).toHaveCount(3, { timeout: 15_000 });
  await page.screenshot({ path: `${OUT}/buy-${size}.png` });

  /* The inside: shelves with the stock actually on them. */
  await standAt(page, 'grocer');
  await page.screenshot({ path: `${OUT}/inside-grocer-${size}.png` });
  await page.getByTestId('counter-prompt').click();
  await expect(page.getByTestId('counter-panel')).toBeVisible();
  await page.screenshot({ path: `${OUT}/inside-counter-${size}.png` });

  /* And a shut stall, which says when it opens before it is even touched. */
  await standAt(page, 'clothing-stall');
  await expect(page.getByTestId('counter-prompt')).toHaveAttribute('data-open', 'no');
  await page.screenshot({ path: `${OUT}/shut-${size}.png` });
  await page.getByTestId('counter-prompt').click();
  await expect(page.getByTestId('counter-shut')).toBeVisible();
  await page.screenshot({ path: `${OUT}/shut-panel-${size}.png` });

  expect(errors, `console errors:\n${errors.join('\n')}`).toEqual([]);
});
