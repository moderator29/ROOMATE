/**
 * Buying a vehicle, walked end to end.
 *
 * The founder's three acceptance criteria, in his own order and proved
 * rather than asserted in a comment:
 *
 * 1. A player cannot buy what they cannot afford — and is told why, with
 *    the gap and a way to earn it, never a dead greyed-out button.
 * 2. A double press cannot charge twice.
 * 3. Ownership survives leaving and coming back.
 *
 * One bike and one car, because "small with small price big with big
 * prices" is the whole point of the ladder.
 */

import { expect, test, type Page } from '@playwright/test';

const DIR = 'docs/screens/laneF';

/** A bicycle is 300 Coins and a compact is 9,000, both in minor units. */
const BIKE_MINOR = 30_000;

function profile(coinsMinor: number): string {
  return JSON.stringify({
    name: 'Scrapper',
    characterId: 'boss',
    created: true,
    coinsMinor,
    settings: { stickSide: 'left', muted: true },
    welcome: { done: [], skipped: true },
    coached: true,
  });
}

async function forecourt(page: Page, coinsMinor: number): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(profile(coinsMinor))})`,
  );
  await page.goto('/#forecourt');
  await expect(page.getByTestId('forecourt-screen')).toBeVisible({ timeout: 30_000 });
}

/**
 * The balance, in minor units, read off the save rather than off the chip:
 * the chip abbreviates thousands, and a test that reads "15K" cannot tell
 * one purchase from two.
 */
async function purse(page: Page): Promise<number> {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem('roomate.profile.v2');
    if (raw === null) return 0;
    const saved = JSON.parse(raw) as { coinsMinor?: number };
    return saved.coinsMinor ?? 0;
  });
}

/*
 * Landscape only. At 390x844 the rotate card is over the whole game — which
 * is the right answer there, and it is also an overlay, so every press in
 * this spec was being aimed at the back of a card asking the player to turn
 * the phone. The forecourt is not a screen anyone uses upright.
 */
test.skip(({ viewport }) => (viewport?.width ?? 0) < (viewport?.height ?? 0), 'landscape only');

async function buy(page: Page, id: string): Promise<void> {
  await page.getByTestId(`look-${id}`).click();
  await expect(page.getByTestId('yard-sheet')).toBeVisible();
  await page.getByTestId('yard-buy').click();
  await expect(page.getByTestId('yard-confirm')).toBeVisible();
  await page.getByTestId('yard-confirm-yes').click();
  await expect(page.getByTestId('yard-receipt')).toBeVisible();
}

test('a bike, a car, and a balance that moves exactly once', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  // Enough for the bottom of the ladder and the first car, not for the top.
  await forecourt(page, 1_500_000);
  const opening = await purse(page);

  const size = page.viewportSize();
  const tag = size === null ? 'unknown' : `${String(size.width)}x${String(size.height)}`;
  await page.screenshot({ path: `${DIR}/yard-${tag}.png` });

  await buy(page, 'bicycle');
  await page.screenshot({ path: `${DIR}/yard-bought-${tag}.png` });
  await page.getByTestId('yard-done').click();
  const afterBike = await purse(page);
  expect(opening - afterBike).toBe(BIKE_MINOR);

  // It is in the garage, by name, straight away.
  await expect(page.getByTestId('owned-bicycle')).toBeVisible();
  // And the forecourt says so rather than offering it again.
  await expect(page.getByTestId('why-bicycle')).toBeVisible();

  // A car, from a different rung of the ladder.
  await buy(page, 'compact');
  await page.getByTestId('yard-done').click();
  await expect(page.getByTestId('owned-compact')).toBeVisible();
  const afterCar = await purse(page);
  expect(afterCar).toBeLessThan(afterBike);

  expect(errors, errors.join('\n')).toEqual([]);
  info.annotations.push({ type: 'frame', description: tag });
});

test('a double press buys one vehicle, not two', async ({ page }) => {
  await forecourt(page, 1_500_000);
  const opening = await purse(page);

  await page.getByTestId('look-bicycle').click();
  await page.getByTestId('yard-buy').click();
  await expect(page.getByTestId('yard-confirm')).toBeVisible();

  /*
   * Two presses in the same tick, which is what a fat thumb on a phone
   * really does and what a click-then-click in Playwright cannot reproduce:
   * by the second one the receipt has already replaced the button, so the
   * second press would never land and the test would prove nothing. Both
   * handlers run, both carry the same request id, and the sim is what has
   * to charge once.
   */
  const pressed = await page.evaluate(() => {
    const button = document.querySelector('[data-testid="yard-confirm-yes"]');
    if (!(button instanceof HTMLElement)) return 0;
    button.click();
    button.click();
    return 2;
  });
  expect(pressed).toBe(2);

  await expect(page.getByTestId('yard-receipt')).toBeVisible();
  await page.getByTestId('yard-done').click();

  expect(opening - (await purse(page))).toBe(BIKE_MINOR);
  await expect(page.getByTestId('owned-bicycle')).toHaveCount(1);
});

test('what you cannot afford says so, with the gap and a way to earn it', async ({ page }) => {
  // Two hundred Coins: short of everything, the bicycle included.
  await forecourt(page, 20_000);

  await expect(page.getByTestId('why-bicycle')).toContainText('Short by');
  await page.getByTestId('look-bicycle').click();
  await expect(page.getByTestId('yard-cannot')).toBeVisible();
  // Not a dead button: the way out of being short is one press away.
  await page.getByTestId('yard-earn').click();
  await expect(page.getByTestId('work-screen')).toBeVisible();
});

test('one can be sold back, for the share the dealer quoted first', async ({ page }) => {
  await forecourt(page, 1_500_000);
  await buy(page, 'bicycle');
  await page.getByTestId('yard-done').click();
  const afterBuying = await purse(page);

  await page.getByTestId('sell-bicycle').click();
  // The quote comes before the agreement, never after it.
  const quote = page.getByTestId('sell-confirm-bicycle');
  await expect(quote).toBeVisible();
  await expect(quote).toContainText('165');
  await page.getByTestId('sell-yes-bicycle').click();

  await expect(page.getByTestId('yard-sold')).toBeVisible();
  // 55 per cent of 300 Coins, which is what the sale really paid.
  expect((await purse(page)) - afterBuying).toBe(16_500);
  // It is out of the garage, and the forecourt is selling it again.
  await expect(page.getByTestId('owned-bicycle')).toHaveCount(0);
  await expect(page.getByTestId('why-bicycle')).toHaveCount(0);
});

test('a bought vehicle is still yours after a reload', async ({ page }) => {
  await forecourt(page, 1_500_000);
  await buy(page, 'bicycle');
  await page.getByTestId('yard-done').click();

  await page.reload();
  await expect(page.getByTestId('forecourt-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('owned-bicycle')).toBeVisible();

  // And it cannot be bought a second time, because it is already yours.
  await page.getByTestId('look-bicycle').click();
  await expect(page.getByTestId('yard-cannot')).toBeVisible();
});
