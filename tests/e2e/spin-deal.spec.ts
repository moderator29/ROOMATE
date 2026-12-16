/**
 * The deal on the device (DECISIONS, 16 December).
 *
 * Until the hosted spin is approved, the character is dealt on the phone:
 * the keys are taken, the door opens, and the reveal says it was dealt here.
 * The deal is kept with the save, so a reload shows the same raccoon and
 * still hides the re-spin until the wait is over.
 */

import { expect, test } from '@playwright/test';

const OUT = 'docs/screens/spin';

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  created: true,
  settings: { stickSide: 'left', muted: true, quality: 'low', reducedMotion: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

test('the deal is dealt on this phone and kept with the save', async ({ page }, info) => {
  test.setTimeout(120_000);
  const size = `${info.project.use.viewport?.width ?? 0}x${info.project.use.viewport?.height ?? 0}`;

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.addInitScript(
    `if (!window.localStorage.getItem('roomate.profile.v2')) window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/#spin');

  await page.getByTestId('spin-keys').click({ timeout: 60_000 });
  const reveal = page.getByTestId('spin-reveal');
  await expect(reveal).toBeVisible({ timeout: 30_000 });
  await expect(reveal).toContainText('Dealt on this phone');
  await expect(page.getByTestId('spin-respin')).toHaveCount(0);
  /* Let the lit raccoon load and finish fading up over the drawn one. */
  await expect(page.getByTestId('spin-raccoon').locator('canvas')).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${OUT}/deal-reveal-${size}.png` });

  const dealt = await page.evaluate(() => window.localStorage.getItem('roomate.deal.v1'));
  expect(dealt).not.toBeNull();
  const characterId = (JSON.parse(dealt ?? '{}') as { characterId?: string }).characterId;
  expect(typeof characterId).toBe('string');

  await page.reload();
  await expect(page.getByTestId('spin-reveal')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('spin-advert')).toHaveCount(0);
  await expect(page.getByTestId('spin-respin')).toHaveCount(0);
  const kept = await page.evaluate(() => window.localStorage.getItem('roomate.deal.v1'));
  expect(kept).toBe(dealt);

  expect(errors, `console errors:\n${errors.join('\n')}`).toEqual([]);
});
