/**
 * A way in is never a bare screen: with every picture of it held back for
 * good, what stands before him still has the shapes and colours of the place.
 */
import { expect, test } from '@playwright/test';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 1_500_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

/** How far the colours of the middle of the screen lie apart: 0 is one flat colour. */
const SPREAD = `(async (url) => {
  const shot = new Image();
  shot.src = url;
  await shot.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 24;
  const pen = canvas.getContext('2d');
  pen.drawImage(shot, 0, shot.height * 0.1, shot.width, shot.height * 0.7, 0, 0, 24, 24);
  const { data } = pen.getImageData(0, 0, 24, 24);
  const light = [];
  for (let i = 0; i < data.length; i += 4) light.push((data[i] + data[i + 1] + data[i + 2]) / 3);
  const mean = light.reduce((sum, one) => sum + one, 0) / light.length;
  return Math.sqrt(light.reduce((sum, one) => sum + (one - mean) ** 2, 0) / light.length);
})`;

test('a way in stands there before its picture has come', async ({ page }) => {
  /* The game itself has to be up first, on a machine with no graphics card. */
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 390, height: 844 });
  /* Never answered: the slowest line there is. */
  await page.route('**/thresholds/*.webp', () => undefined);
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/#play');
  await expect(page.getByTestId('go-key')).toBeVisible({ timeout: 90_000 });
  await expect(page.getByTestId('place-transition')).toHaveCount(0, { timeout: 90_000 });

  await page.getByTestId('go-key').click();
  await page.getByTestId('go-to-the-green').click();
  const door = page.getByTestId('place-transition').locator('[data-door="the-green"]');
  await expect(door).toBeVisible();
  await page.waitForTimeout(300);
  const shot = await page.screenshot({ type: 'jpeg', quality: 70 });
  const spread = await page.evaluate(
    `${SPREAD}(${JSON.stringify(`data:image/jpeg;base64,${shot.toString('base64')}`)})`,
  );
  expect(spread).toBeGreaterThan(12);
});
