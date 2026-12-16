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

/** The sim's minute of the day, read off the clock pill ("Day 2 | 08:14"). */
async function minute(page: Page): Promise<number> {
  const text = (await page.getByTestId('clock-pill').textContent()) ?? '';
  const match = /(\d{1,2}):(\d{2})/.exec(text);
  if (match === null) throw new Error(`No time on the clock: "${text}"`);
  return Number(match[1]) * 60 + Number(match[2]);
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

  /*
   * Read before the sheet opens: on a tablet the hour stands down while a
   * side sheet is up. Unpaused, fifteen real seconds is ten sim minutes; held,
   * only the second or so it takes to open and close the sheet can pass.
   */
  const before = await minute(page);
  await page.getByTestId('pause-button').click();
  await expect(page.getByTestId('pause-resume')).toBeVisible({ timeout: 15_000 });
  for (const id of ['pause-settings', 'pause-leave']) {
    await expect(page.getByTestId(id)).toBeInViewport();
  }
  await jpegShot(page, `${OUT}/sheet-${size}.jpg`);
  await page.waitForTimeout(15_000);
  await page.getByTestId('pause-resume').click();
  await expect(page.getByTestId('clock-pill')).toBeVisible({ timeout: 15_000 });
  const after = await minute(page);
  expect(after - before).toBeLessThanOrEqual(2);

  await expect.poll(() => minute(page), { timeout: 60_000 }).toBeGreaterThan(after);
  expect(errors).toEqual([]);
});
