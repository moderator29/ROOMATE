/**
 * City money reaches the rent (SYS-114).
 *
 * Two days before rent day the rent card offers to pay the gap in from the
 * player's own coins. One press moves them: the purse goes down, the jar goes
 * up by the same amount, and the offer goes once the rent is covered or the
 * purse is empty.
 */

import { expect, test, type Page } from '@playwright/test';

const OUT = 'docs/screens/money';

const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  created: true,
  coinsMinor: 32_000,
  settings: { stickSide: 'left', muted: true, quality: 'low', reducedMotion: true },
  welcome: { done: [], skipped: true },
  coached: true,
};

/** Day 5, two days to rent: 500 in the jar against 1,200. */
const SAVED_DAY = {
  clock: { day: 5, minuteOfDay: 10 * 60 },
  household: {
    balance: 50_000,
    cleanliness: 70,
    rentPaidThroughDay: 0,
    choresDone: 0,
    lateFeesMinor: 0,
  },
  needs: { hunger: 70, energy: 70, hygiene: 70, social: 70, sanity: 70 },
};

async function seed(page: Page): Promise<void> {
  await page.addInitScript(
    `if (!window.sessionStorage.getItem('seeded')) {
       window.sessionStorage.setItem('seeded', '1');
       window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))});
       window.localStorage.setItem('roomate.flat.v1', ${JSON.stringify(JSON.stringify(SAVED_DAY))});
     }`,
  );
}

test('the rent card pays the gap in from your own coins', async ({ page }, info) => {
  test.skip(info.project.name === 'phone-upright', 'Upright only proves the rotate prompt.');
  test.setTimeout(480_000);
  const size = `${info.project.use.viewport?.width ?? 0}x${info.project.use.viewport?.height ?? 0}`;
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await seed(page);
  await page.goto('/#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await expect(page.getByTestId('hud')).toBeVisible();

  await page.getByTestId('alert-card').getByRole('button').first().click();
  const sheet = page.getByTestId('rent-sheet');
  await expect(sheet).toBeVisible({ timeout: 30_000 });
  await expect(sheet).toContainText('The jar holds 500.', { timeout: 30_000 });
  const payIn = page.getByTestId('rent-pay-in');
  await expect(payIn).toHaveText('Pay in 320 of yours', { timeout: 30_000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/rent-pay-in-${size}.png` });

  await payIn.click();
  await expect(sheet).toContainText('The jar holds 820.', { timeout: 30_000 });
  await expect(payIn).toHaveCount(0, { timeout: 30_000 });
  const purse = await page.evaluate(() => {
    const raw = window.localStorage.getItem('roomate.profile.v2');
    return raw === null ? null : (JSON.parse(raw) as { coinsMinor?: number }).coinsMinor;
  });
  expect(purse).toBe(0);
  await page.screenshot({ path: `${OUT}/rent-paid-in-${size}.png` });

  expect(errors).toEqual([]);
});
