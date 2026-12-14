/**
 * The flat, photographed at every playing size, every time.
 *
 * CLAUDE.md §9 asks for frames at the four playing sizes after any visual
 * change, phone landscape first. Until now those were taken by hand with a
 * throwaway script, which meant that whoever forgot to run it shipped a
 * screen nobody had looked at. This is that script, kept.
 *
 * It asserts nothing. The layout rules live in `hud-layout.spec.ts`; this
 * exists so there is always a current picture to look at, named after the
 * size it was taken at, in `docs/screens/landscape/`.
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

test('the flat, at this size', async ({ page }, info) => {
  test.setTimeout(120_000);
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');

  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/#play');
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
  /* The roommates walk off, the tags settle and the cards animate in. */
  await page.waitForTimeout(4000);

  await page.screenshot({
    path: `docs/screens/landscape/flat-${String(view.width)}x${String(view.height)}.png`,
  });
  info.annotations.push({
    type: 'frame',
    description: `${String(view.width)}x${String(view.height)}`,
  });
});
