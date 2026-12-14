/**
 * The compact HUD, photographed at the four playing sizes.
 *
 * Lane 5, 14 December: the founder's "the bigger buttons should be smaller,
 * many spaces free to see the entire looks of the game". One shot with the
 * HUD as a player first sees it, one with the status chip opened, and one
 * with the HUD hidden, into `docs/screens/hud/`. `SHOT_TAG` prefixes the
 * file names so a before and an after can sit side by side.
 */

import { test, expect } from '@playwright/test';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

const TAG = process.env['SHOT_TAG'] ?? 'flat';

test('the flat HUD at this size', async ({ page }) => {
  test.setTimeout(120_000);
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  test.skip(view.height > view.width, 'Upright gets the rotate card.');
  const size = `${String(view.width)}x${String(view.height)}`;
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/#play');
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `docs/screens/hud/${TAG}-${size}.png` });

  /*
   * The same choice list in three places (the founder, 14 December: colour
   * that follows the place). The theme is set as the game sets it, on the
   * document, so the list is drawn by its real stylesheet.
   */
  const chips = page.getByTestId('pair-chips');
  if (await chips.isVisible()) {
    for (const theme of ['hospital', 'market', 'airport', 'home'] as const) {
      await page.evaluate((id) => {
        document.documentElement.dataset.theme = id;
      }, theme);
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `docs/screens/hud/${TAG}-theme-${theme}-${size}.png` });
    }
  }

  const status = page.getByTestId('hud-status-toggle');
  if (await status.isVisible()) {
    await status.click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `docs/screens/hud/${TAG}-status-open-${size}.png` });
    await status.click();
  }
  const hide = page.getByTestId('hud-hide');
  if (await hide.isVisible()) {
    await hide.click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `docs/screens/hud/${TAG}-hidden-${size}.png` });
  }
});
