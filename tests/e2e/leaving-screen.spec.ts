/**
 * The screen being left is the one the player was on. It used to be mounted
 * afresh as it went, so a form flashed back to its first step on the way out.
 */

import { expect, test } from '@playwright/test';

test('a screen keeps what was done on it while it leaves', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-upright', 'One size is enough: no layout is at stake.');
  /* Time is stopped at the crossing, so the outgoing screen can be looked at. */
  await page.clock.install();
  await page.goto('/#/settings');
  const here = page.locator('[data-page="here"]');
  await expect(here.locator('button').first()).toBeVisible({ timeout: 60_000 });
  await page.clock.pauseAt(new Date(Date.now() + 3_600_000));
  await here.evaluate((node) => {
    node.firstElementChild?.setAttribute('data-was-here', '');
  });
  await page.evaluate(`location.hash = '#/help'`);
  const going = page.locator('[data-page="going"]');
  await expect(going).toBeAttached();
  await expect(going.locator('> [data-was-here]'), 'the screen was mounted again').toBeAttached();
});
