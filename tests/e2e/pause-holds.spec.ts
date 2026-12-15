/**
 * Paused means paused (Lane F, wave 88).
 *
 * Alone in the flat, the pause sheet stops the solo sim: the clock does not
 * move behind it, so needs do not drain and rent day comes no closer. Resume
 * and the clock runs again. Settings and Leave sit at the top of the sheet,
 * where a short phone shows them without a scroll.
 */

import { test, expect, type Page } from '@playwright/test';
import { jpegShot } from './helpers/jpegShot.ts';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

const OUT = 'docs/screens/pause';

/** The sim's own minute, read off the clock pill ("Day 2 | 08:14"). */
async function minute(page: Page): Promise<string> {
  return (await page.getByTestId('clock-pill').textContent()) ?? '';
}

test('pause holds the solo flat, and the ways out are on top', async ({ page }) => {
  test.setTimeout(240_000);
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  const size = `${String(view.width)}x${String(view.height)}`;
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/#play');
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('clock-pill')).toBeVisible();

  await page.getByTestId('pause-button').click();
  await expect(page.getByTestId('pause-resume')).toBeVisible();
  for (const id of ['pause-settings', 'pause-leave']) {
    await expect(page.getByTestId(id)).toBeInViewport();
  }
  await jpegShot(page, `${OUT}/sheet-${size}.jpg`);

  const before = await minute(page);
  // Ten sim minutes would pass in fifteen real seconds unpaused.
  await page.waitForTimeout(15_000);
  expect(await minute(page)).toBe(before);

  await page.getByTestId('pause-resume').click();
  await expect.poll(() => minute(page), { timeout: 60_000 }).not.toBe(before);
  expect(errors).toEqual([]);
});
