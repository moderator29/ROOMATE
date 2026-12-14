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
  test.setTimeout(240_000);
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
  await page.screenshot({ path: `docs/screens/hud/${TAG}-${size}.png`, timeout: 60_000 });

  /*
   * The same choice list in three places (the founder, 14 December: colour
   * that follows the place; since 19:00 the place tints the accent only).
   * Each theme is set on the document as the game sets it, its accent read
   * back from the real stylesheet, and the list copied beside the live one
   * with that accent, so the three sit in one shot with the roommate still
   * in front of the player. One shot keeps a loaded machine inside the
   * timeout.
   */
  const list = page.getByTestId('pair-chips').locator('ul');
  if (await list.isVisible()) {
    const box = await page.evaluate(
      (themes) => {
        const root = document.documentElement;
        const live = document.querySelector('[data-testid="pair-chips"] ul');
        if (!(live instanceof HTMLElement)) return null;
        root.style.setProperty('--theme-blend', '0ms');
        const strip = document.createElement('div');
        strip.style.cssText =
          'position:fixed;left:12px;top:12px;display:flex;gap:12px;z-index:99;pointer-events:none';
        for (const theme of themes) {
          root.dataset.theme = theme;
          const accent = getComputedStyle(root).getPropertyValue('--theme-accent');
          const copy = live.cloneNode(true);
          if (!(copy instanceof HTMLElement)) continue;
          copy.style.setProperty('--theme-accent', accent);
          copy.style.width = `${String(live.offsetWidth)}px`;
          strip.append(copy);
        }
        root.dataset.theme = 'home';
        document.body.append(strip);
        const r = strip.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      },
      ['hospital', 'market', 'airport'],
    );
    if (box) {
      await page.screenshot({
        path: `docs/screens/hud/${TAG}-choices-three-themes-${size}.png`,
        clip: box,
        timeout: 60_000,
      });
    }
    await page.evaluate(() => {
      document.body.lastElementChild?.remove();
    });
  }

  const status = page.getByTestId('hud-status-toggle');
  if (await status.isVisible()) {
    await status.click();
    await page.waitForTimeout(400);
    await page.screenshot({
      path: `docs/screens/hud/${TAG}-status-open-${size}.png`,
      timeout: 60_000,
    });
    await status.click();
  }
  const hide = page.getByTestId('hud-hide');
  if (await hide.isVisible()) {
    await hide.click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `docs/screens/hud/${TAG}-hidden-${size}.png`, timeout: 60_000 });
  }
});
