/**
 * The founder's measure of success, walked once, with nobody explaining
 * anything:
 *
 * > a new player should be able to enter their apartment, open their phone,
 * > find a job, earn money, visit a shop, purchase furniture and return
 * > home without needing someone to explain where every feature is.
 *
 * Every step here is a control a player can see on the screen in front of
 * them — the phone key, one of its five places, a screen's own Back. Nothing is reached by
 * typing a route into the address bar, because a player cannot do that.
 *
 * Three legs, one test each, so a break says which errand it is in. The way
 * into each is the phone's Flat place, which keeps the shortcuts.
 *
 * What it does not walk, named rather than skipped quietly:
 *
 * - **Earning the money.** A shift happens at its own address, so working one
 *   means travelling there, and the board refuses from the sofa with "Not
 *   here. It happens at the Market hall." The money here is seeded.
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

/** Open the phone from its key, the way a thumb does, unless Back already did. */
async function openPhone(page: Page): Promise<void> {
  if (await page.getByTestId('phone').isVisible()) return;
  const key = page.getByTestId('phone-key');
  await expect(key).toBeVisible({ timeout: 30_000 });
  await key.click();
  await expect(page.getByTestId('phone')).toBeVisible();
}

/** The phone's own way to an errand: the Flat place and its shortcut. */
async function errand(page: Page, route: 'work' | 'shop' | 'kerb'): Promise<void> {
  await openPhone(page);
  await page.getByTestId('phone-place-flat').click();
  await page.getByTestId(`quick-${route}`).click();
}

/** Back out, through the Flat place it was opened from, to the flat itself. */
async function backToTheFlat(page: Page): Promise<void> {
  /* The screen, then the Flat place it was opened from; the phone is out again. */
  await page.goBack();
  await expect(page.getByTestId('home-screen')).toBeVisible({ timeout: 30_000 });
  await page.goBack();
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
}

/** The page's own errors, gathered from before it opens. */
function listen(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/* Each leg draws the flat twice, once on the way out and once coming home. */
test.setTimeout(600_000);

test('a new player can find work from the flat', async ({ page }) => {
  const errors = listen(page);
  await enterTheFlat(page);
  await errand(page, 'work');
  await expect(page.getByTestId('work-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('shift-hall-porter')).toBeVisible();
  await page.getByTestId('about-hall-porter').click();
  await expect(page.getByTestId('job-sheet')).toBeVisible();
  await expect(page.getByTestId('job-next')).toBeVisible();
  await page.getByTestId('job-sheet').getByRole('button').first().click();
  await backToTheFlat(page);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('a new player can find the shop, buy, and come home', async ({ page }) => {
  const errors = listen(page);
  await enterTheFlat(page);
  await errand(page, 'shop');
  await expect(page.getByTestId('shop-screen')).toBeVisible({ timeout: 30_000 });
  const before = await purse(page);
  /* It opens on Food; the basket is on the flat's shelf. */
  await page.getByRole('tab', { name: 'For the flat' }).click();
  /* A tap puts it on the counter and spends nothing; Buy is the gold one. */
  await page.getByTestId('shop-buy-laundry-basket').click();
  await expect(page.getByTestId('shop-confirm')).toBeEnabled();
  expect(await purse(page)).toBe(before);
  await page.getByTestId('shop-confirm').click();
  await expect.poll(async () => purse(page), { timeout: 90_000 }).toBeLessThan(before);
  await expect(page.getByTestId('shop-flight')).toHaveCount(0, { timeout: 30_000 });
  await backToTheFlat(page);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('a new player can find the forecourt from the flat', async ({ page }) => {
  const errors = listen(page);
  await enterTheFlat(page);
  /* The kerb sells rides, and the yard under them sells the end of fares. */
  await errand(page, 'kerb');
  await page.getByTestId('kerb-yard').click();
  await expect(page.getByTestId('forecourt-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('offer-bicycle')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('kerb-screen')).toBeVisible({ timeout: 30_000 });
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
