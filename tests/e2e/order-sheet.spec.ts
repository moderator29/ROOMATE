/**
 * The order sheet on paper (Lane F, wave 90).
 *
 * The till's sheet wears the phone's light finish, not a dark console
 * panel; its pay key is the one gold key; and its head row (the keeper, the
 * purse and the brand stripe) stays put while the menu scrolls under it on
 * a short phone.
 */

import { test, expect } from '@playwright/test';
import { jpegShot } from './helpers/jpegShot.ts';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 125_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

const OUT = 'docs/screens/sheets-light';
const GOLD = 'rgb(232, 181, 74)';

test('the order sheet is paper, pays in gold, and keeps its head', async ({ page }) => {
  test.setTimeout(300_000);
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  const size = `${String(view.width)}x${String(view.height)}`;

  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/?at=forkyard-counter-0&hours=13&debug=1#play');
  const prompt = page.getByTestId('order-prompt');
  await expect(prompt).toHaveAttribute('data-open', 'yes', { timeout: 240_000 });
  await prompt.click();
  const panel = page.getByTestId('order-panel');
  await expect(panel).toBeVisible();
  await expect(panel).toHaveCSS('background-color', 'rgb(247, 244, 238)');
  await panel.locator('[data-testid^=menu-]').first().click();
  await expect(page.getByTestId('order-pay')).toHaveCSS('background-color', GOLD);
  await page.waitForTimeout(600);
  await jpegShot(page, `${OUT}/order-${size}.jpg`);

  /* Scroll the menu: the purse stays exactly where it was. */
  const purse = page.getByTestId('order-purse');
  const before = await purse.boundingBox();
  await panel.locator('[data-testid^=menu-]').last().scrollIntoViewIfNeeded();
  const after = await purse.boundingBox();
  expect(after?.y).toBe(before?.y);
  await jpegShot(page, `${OUT}/order-scrolled-${size}.jpg`);
});
