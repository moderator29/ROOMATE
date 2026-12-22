/**
 * The founder's measure of success, walked once, with nobody explaining
 * anything:
 *
 * > a new player should be able to enter their apartment, open their phone,
 * > find a job, earn money, visit a shop, purchase furniture and return
 * > home without needing someone to explain where every feature is.
 *
 * Every step here is a control a player can see on the screen in front of
 * them — the phone key, an app, a screen's own Back. Nothing is reached by
 * typing a route into the address bar, because a player cannot do that.
 *
 * What it cannot yet walk, named rather than skipped quietly:
 *
 * - **Earning the money.** A shift happens at its own address, so working
 *   one means travelling there; the journey through the city is lane W's
 *   and the board already refuses with "Not here. It happens at the Market
 *   hall." The money here is seeded instead.
 * - **The dealer's own door.** The forecourt is reachable from the phone
 *   only until the dealership stands on the Row.
 */

import { expect, test, type Page } from '@playwright/test';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 1_500_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

async function enterTheFlat(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/#play');
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
}

/** Open the phone from its key, the way a thumb does. */
async function openPhone(page: Page): Promise<void> {
  const key = page.getByTestId('phone-key');
  await expect(key).toBeVisible({ timeout: 30_000 });
  await key.click();
  await expect(page.getByTestId('phone-apps')).toBeVisible();
}

/** Back out of a screen and prove the flat is underneath it again. */
async function backToTheFlat(page: Page): Promise<void> {
  await page.goBack();
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
}

/* Each leg is its own test: one after another they outlast a slow machine's patience. */
test.setTimeout(170_000);

function listen(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

test('a new player can find work from the flat', async ({ page }) => {
  const errors = listen(page);
  await enterTheFlat(page);

  // Find a job: the phone, the Work app, a real job, and what it is.
  await openPhone(page);
  await page.getByTestId('phone-app-work').click();
  await expect(page.getByTestId('work-screen')).toBeVisible();
  await expect(page.getByTestId('shift-hall-porter')).toBeVisible();
  await page.getByTestId('about-hall-porter').click();
  await expect(page.getByTestId('job-sheet')).toBeVisible();
  await expect(page.getByTestId('job-next')).toBeVisible();
  await page.getByTestId('job-sheet').getByRole('button').first().click();
  await backToTheFlat(page);

  expect(errors, errors.join('\n')).toEqual([]);
});

test('a new player can find a shop from the flat, and buy something', async ({ page }) => {
  const errors = listen(page);
  await enterTheFlat(page);

  // Visit a shop and buy something, and watch the purse move.
  await openPhone(page);
  await page.getByTestId('phone-app-shop').click();
  await expect(page.getByTestId('shop-screen')).toBeVisible();
  const before = await purse(page);
  /* A basket: the shelf holds only things with a real picture of themselves. */
  /* The shop opens on Food; the basket is on the whole shelf. */
  await page.getByRole('tab', { name: 'All' }).click();
  await page.getByTestId('shop-buy-laundry-basket').click();
  // The shop asks before it spends, as the forecourt does.
  await page.getByTestId('shop-confirm').click();
  await expect.poll(async () => purse(page)).toBeLessThan(before);
  await page.getByTestId('shop-receipt-keep').click();
  await backToTheFlat(page);

  expect(errors, errors.join('\n')).toEqual([]);
});

test('a new player can find the forecourt from the flat', async ({ page }) => {
  const errors = listen(page);
  await enterTheFlat(page);

  // And the forecourt, which is the newest door of the three.
  await openPhone(page);
  await page.getByTestId('phone-app-yard').click();
  await expect(page.getByTestId('forecourt-screen')).toBeVisible();
  await expect(page.getByTestId('offer-bicycle')).toBeVisible();
  await backToTheFlat(page);

  expect(errors, errors.join('\n')).toEqual([]);
});

/** The balance, in minor units, read off the save rather than off a chip. */
async function purse(page: Page): Promise<number> {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem('roomate.profile.v2');
    if (raw === null) return 0;
    const saved = JSON.parse(raw) as { coinsMinor?: number };
    return saved.coinsMinor ?? 0;
  });
}
