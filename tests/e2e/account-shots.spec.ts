/**
 * The account screens, photographed at every playing size.
 *
 * Asserts nothing: the rules are in `account.spec.ts`. This exists so there
 * is always a current picture of the way into the game, named after the size
 * it was taken at, in `docs/screens/account/`. The gate and the steps
 * behind it (code, username) are photographed by `accounts-gate.spec.ts`.
 */

import { test, expect } from '@playwright/test';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

test('the way in, at this size', async ({ page }, info) => {
  test.setTimeout(90_000);
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  /* Upright is the rotate card's job, photographed by the rotate spec. */
  test.skip(view.height > view.width, 'Upright gets the rotate card.');
  const size = `${String(view.width)}x${String(view.height)}`;

  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/#profile');
  await expect(page.getByTestId('profile-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('account-panel')).toBeVisible();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `docs/screens/account/den-guest-${size}.jpg` });

  await page.getByTestId('account-open').click();
  await expect(page.getByTestId('account-card')).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `docs/screens/account/welcome-${size}.jpg` });

  await page.getByTestId('account-welcome-signin').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `docs/screens/account/signin-${size}.jpg` });

  await page.getByTestId('account-switch').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `docs/screens/account/signup-${size}.jpg` });

  await page.getByTestId('account-switch').click();
  await page.getByTestId('account-forgot').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `docs/screens/account/forgot-${size}.jpg` });

  info.annotations.push({ type: 'frame', description: size });
});
