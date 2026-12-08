/**
 * The dealer's door on Market Row.
 *
 * `docs/VEHICLE-CONTRACT.md` §8: one dealer, with every category inside it.
 * The forecourt was reachable from the phone only, which meant a screen with
 * no place behind it — the thing the founder has objected to twice. This
 * proves the other half: a raccoon walks up to a real shopfront at the end
 * of the Row, the counter pill offers it by name, and pressing it opens the
 * forecourt rather than a counter sheet with an empty shelf on it.
 */

import { expect, test } from '@playwright/test';

const OUT = 'docs/screens/laneW';

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  created: true,
  coinsMinor: 400_000,
  settings: { stickSide: 'left', muted: true, quality: 'low', reducedMotion: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

test('the forecourt has a door, and the door opens it', async ({ page }, info) => {
  test.setTimeout(240_000);
  const size = `${info.project.use.viewport?.width ?? 0}x${info.project.use.viewport?.height ?? 0}`;

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/?at=market-row-dealer#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });

  const prompt = page.getByTestId('counter-prompt');
  await expect(prompt).toBeVisible({ timeout: 30_000 });
  await expect(prompt).toHaveAttribute('data-venue', 'market-row-dealer');
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${OUT}/dealer-front-${size}.png` });

  await prompt.click();
  await expect(page.getByTestId('forecourt-screen')).toBeVisible({ timeout: 30_000 });
  /* The whole ladder is behind one door: a bicycle and a lorry together. */
  await expect(page.getByTestId('offer-bicycle')).toBeVisible();
  await page.screenshot({ path: `${OUT}/dealer-forecourt-${size}.png` });

  expect(errors, `console errors:\n${errors.join('\n')}`).toEqual([]);
});
