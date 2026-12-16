/**
 * Cook, from the flat (ACT-094 and ACT-095).
 *
 * The wheel's Cook walks the raccoon to the cooker and the cupboards open
 * beside him, over the live flat, on the Larder's Cook tab. The cooker
 * offers the player one Cook, not two. A recipe on, his body cooks at the
 * hob while the pot counts down.
 *
 * Stills at the four playing sizes go to `docs/screens/kitchen/`.
 */

import { test, expect, type Page } from '@playwright/test';
import { jpegShot } from './helpers/jpegShot.ts';

const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32000,
  level: 1,
  xp: 0,
  settings: { muted: true, quality: 'low', stickSide: 'left' },
  welcome: { done: [], skipped: true },
  coached: true,
};

const OUT = 'docs/screens/kitchen';

async function openFlat(page: Page): Promise<void> {
  await page.addInitScript(
    `if (!window.sessionStorage.getItem('seeded')) {
       window.sessionStorage.setItem('seeded', '1');
       window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))});
       window.localStorage.removeItem('roomate.larder.v2');
     }`,
  );
  await page.goto('/#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 120_000 });
}

/** Buy one of the first suggestion for a kind of food, from the list tab. */
async function buyFor(page: Page, tag: string, times = 1): Promise<void> {
  await page.getByTestId('larder-tab-list').click();
  const panel = page.getByTestId(`buy-${tag}`);
  await expect(panel).toBeVisible();
  const first = panel.locator('[data-testid^="buy-item-"]').first();
  for (let bought = 0; bought < times; bought += 1) await first.click();
}

test('Cook walks to the cooker and opens the recipes over the flat', async ({ page }, info) => {
  test.skip(info.project.name === 'phone-upright', 'portrait only proves the rotate card');
  test.setTimeout(600_000);
  const size = info.project.name;
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await openFlat(page);
  await page.getByTestId('radial-centre').click();
  await page.getByTestId('radial-cook').click();

  /* At the cooker, the cupboards open on the Cook tab, over the flat itself. */
  const larder = page.getByTestId('larder-screen');
  await expect(larder).toBeVisible({ timeout: 120_000 });
  await expect(page.getByTestId('flat-screen')).toBeVisible();
  await expect(page.getByTestId('larder-tab-cook')).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('[data-testid^="recipe-"]').first()).toBeVisible();
  await jpegShot(page, `${OUT}/cook-over-flat-${size}.jpg`);

  /* Something in, and a pot on: his body cooks at the hob. */
  await buyFor(page, 'starch');
  await buyFor(page, 'veg', 2);
  await buyFor(page, 'flavour');
  await page.getByTestId('larder-tab-stock').click();
  await page.getByTestId('larder-putaway-all').click();
  await page.getByTestId('larder-tab-cook').click();
  const start = page.getByTestId('cook-pot-of-plenty');
  await expect(start).toBeEnabled({ timeout: 10_000 });
  await start.click();
  await expect(page.getByTestId('cook-sheet')).toBeVisible();
  await jpegShot(page, `${OUT}/cooking-${size}.jpg`);
  await expect(page.getByTestId('cook-close')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('cook-close').click();

  /* A tap on the flat hands it back. */
  await page.getByTestId('sheet-scrim').click({ position: { x: 10, y: 10 } });
  await expect(larder).toBeHidden({ timeout: 10_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
  expect(errors, errors.join('\n')).toEqual([]);
});
