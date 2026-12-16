/**
 * The way into ROOMATE from the Den, tested without a network or an account
 * server (no `VITE_SUPABASE_*`), so the game is not gated. The gate itself,
 * the code, the username and the ten-day rule are `accounts-gate.spec.ts`.
 *
 * What a sign-in actually does needs a live project and a real account, and
 * that is proved by hand against the real one — a committed test that signs
 * up for real would send email on every run and fall over the moment the
 * project is paused. So this covers what a player can see and do before
 * anything is sent: the panel, the card, the two keyboards, the validation
 * and the way out.
 */

import { test, expect } from '@playwright/test';

/** A player who has already made a raccoon, so the Den is reachable. */
const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

/*
 * A phone held upright is shown the rotate card, by design: it is not a
 * layout and nothing behind it is meant to be reachable. So these run at the
 * four playing sizes, and the upright size proves the rotate card instead.
 */
test.beforeEach(async ({ page }) => {
  const view = page.viewportSize();
  test.skip(view !== null && view.height > view.width, 'Upright gets the rotate card.');
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/#profile');
  await expect(page.getByTestId('profile-screen')).toBeVisible({ timeout: 30_000 });
});

test('the Den offers a way in, and it opens on the welcome', async ({ page }) => {
  await expect(page.getByTestId('account-panel')).toBeVisible();
  await page.getByTestId('account-open').click();

  const card = page.getByTestId('account-card');
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute('aria-modal', 'true');
  await expect(page.getByTestId('account-welcome-signup')).toBeVisible();
  await page.getByTestId('account-welcome-signin').click();
  /* Sign in asks for two things: a username or email, and the password. */
  await expect(page.getByTestId('account-identifier')).toBeVisible();
  await expect(page.getByTestId('account-password')).toBeVisible();
  await expect(page.getByTestId('account-email')).toHaveCount(0);
});

test('every control clears the 44px floor', async ({ page }) => {
  await page.getByTestId('account-open').click();
  await page.getByTestId('account-welcome-signin').click();
  /* The card eases in from 98 per cent, so measure once it has landed. */
  await expect(page.getByTestId('account-card')).toBeVisible();
  await page.waitForTimeout(400);
  for (const id of ['account-identifier', 'account-password', 'account-submit', 'account-switch']) {
    const box = await page.getByTestId(id).boundingBox();
    expect(box, id).not.toBeNull();
    expect(box?.height ?? 0, id).toBeGreaterThanOrEqual(44);
  }
});

test('the card fits the screen it is drawn on', async ({ page }, info) => {
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');

  await page.getByTestId('account-open').click();
  await page.getByTestId('account-welcome-signup').click();
  await expect(page.getByTestId('account-card')).toBeVisible();
  await page.waitForTimeout(400);
  const box = await page.getByTestId('account-card').boundingBox();
  expect(box).not.toBeNull();
  expect(box?.height ?? 0, info.project.name).toBeLessThanOrEqual(view.height);
  expect(box?.width ?? 0, info.project.name).toBeLessThanOrEqual(view.width);
});

test('sign up asks for an email and a password, and refuses bad ones', async ({ page }) => {
  await page.getByTestId('account-open').click();
  await page.getByTestId('account-welcome-signup').click();
  await page.getByTestId('account-email').fill('not-an-address');
  await page.getByTestId('account-password').fill('short');
  await page.getByTestId('account-submit').click();

  /* Nothing was sent: two refusals, in our own words, and the card stays. */
  await expect(page.getByText('That email does not look right.')).toBeVisible();
  await expect(page.getByText('Eight characters or more, please.')).toBeVisible();
  await expect(page.getByTestId('account-card')).toBeVisible();
});

test('a new password shows how strong it looks as it is typed', async ({ page }) => {
  await page.getByTestId('account-open').click();
  await page.getByTestId('account-welcome-signup').click();
  const box = page.getByTestId('account-password');
  await box.fill('password1');
  await expect(page.getByTestId('account-strength')).toHaveAttribute('data-strength', 'weak');
  await box.fill('Bins at midnight, 4 of us!');
  await expect(page.getByTestId('account-strength')).toHaveAttribute('data-strength', 'strong');
});

test('a password can be read back, and is hidden by default', async ({ page }) => {
  await page.getByTestId('account-open').click();
  await page.getByTestId('account-welcome-signin').click();
  const box = page.getByTestId('account-password');
  await box.fill('CorrectHorse1');
  await expect(box).toHaveAttribute('type', 'password');
  await page.getByTestId('account-password-reveal').click();
  await expect(box).toHaveAttribute('type', 'text');
});

test('forgotten password asks for a username or email alone', async ({ page }) => {
  await page.getByTestId('account-open').click();
  await page.getByTestId('account-welcome-signin').click();
  await page.getByTestId('account-forgot').click();
  await expect(page.getByTestId('account-identifier')).toBeVisible();
  await expect(page.getByTestId('account-password')).toHaveCount(0);
});

test('a build with no account server says so, in our words', async ({ page }) => {
  await page.getByTestId('account-open').click();
  await page.getByTestId('account-welcome-signin').click();
  await page.getByTestId('account-identifier').fill('pebble');
  await page.getByTestId('account-password').fill('bins-at-midnight');
  await page.getByTestId('account-submit').click();
  await expect(page.getByTestId('account-refusal')).toHaveText(
    'Accounts are not set up in this build.',
  );
});

test('escape closes it, and the Den is still there', async ({ page }) => {
  await page.getByTestId('account-open').click();
  await expect(page.getByTestId('account-card')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('account-card')).toHaveCount(0);
  await expect(page.getByTestId('profile-screen')).toBeVisible();
});

test('a guest shops the local shelves, not the real till', async ({ page }) => {
  await page.goto('/#shop');
  await expect(page.getByTestId('shop-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('live-shop-screen')).toHaveCount(0);
});
