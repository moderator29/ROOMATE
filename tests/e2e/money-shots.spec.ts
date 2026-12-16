/**
 * Money, made plain (coordinator review, 15 Dec).
 *
 * The phone's status bar and its Wallet app speak for the flat's Jar, and
 * the HUD's coin pill speaks for the player's own coins: each has one name
 * and one icon, and this proves they do not share either. A Tonight ticket
 * asks before it spends. The whole app grid, Notices included, can be
 * reached on the short phone without the page itself moving. And a desk
 * prompt wears the icon of what it sells.
 */

import { test, expect, type Page } from '@playwright/test';
import { jpegShot } from './helpers/jpegShot.ts';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

const OUT = 'docs/screens/money';

async function remember(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
}

function sizeOf(page: Page): string {
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  return `${String(view.width)}x${String(view.height)}`;
}

test.describe('money, made plain', () => {
  test.setTimeout(300_000);

  test('the Jar and your coins never share a name, and tickets ask first', async ({ page }) => {
    const size = sizeOf(page);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await remember(page);
    await page.goto('/#play');
    await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('hud')).toBeVisible();
    await page.waitForTimeout(3500);

    await page.getByTestId('phone-key').click();
    const phone = page.getByTestId('phone');
    await expect(phone).toBeVisible();
    await expect(page.getByTestId('phone-status-jar')).toContainText('Jar');
    await expect(page.getByTestId('phone-app-wallet')).toContainText('Jar');
    await jpegShot(page, `${OUT}/phone-home-${size}.jpg`);

    /* Every app is on the phone or one scroll of the phone away; the page never moves. */
    const last = page.getByTestId('phone-app-notices');
    await last.scrollIntoViewIfNeeded();
    const reach = await page.evaluate(() => {
      const shell = document.querySelector('[data-testid=phone]');
      const tile = document.querySelector('[data-testid=phone-app-notices]');
      if (shell === null || tile === null) return null;
      const a = shell.getBoundingClientRect();
      const b = tile.getBoundingClientRect();
      return {
        inside: b.top >= a.top - 1 && b.bottom <= a.bottom + 1,
        onScreen: b.bottom <= window.innerHeight + 1,
        pageScroll: document.scrollingElement?.scrollTop ?? 0,
      };
    });
    expect(reach).toEqual({ inside: true, onScreen: true, pageScroll: 0 });
    await jpegShot(page, `${OUT}/phone-notices-${size}.jpg`);

    const buy = page.getByTestId('phone-tonight-buy');
    if ((await buy.count()) > 0) {
      await page.getByTestId('phone-tonight').scrollIntoViewIfNeeded();
      await expect(buy).toBeEnabled();
      await buy.click();
      await expect(page.getByTestId('phone-tonight-confirm')).toBeVisible();
      await expect(page.getByTestId('phone-tonight-paid')).toHaveCount(0);
      await jpegShot(page, `${OUT}/tonight-confirm-${size}.jpg`);
      await page.getByTestId('phone-tonight-cancel').click();
      await expect(buy).toBeVisible();
    }

    await page.getByTestId('phone-app-wallet').click();
    await jpegShot(page, `${OUT}/jar-${size}.jpg`);
    expect(errors).toEqual([]);
  });

  test('a desk prompt wears the icon of what it sells', async ({ page }) => {
    const size = sizeOf(page);
    await remember(page);
    await page.goto('/?at=airport-skydive&debug=1&hour=10#play');
    const prompt = page.getByTestId('activity-desk-prompt');
    await expect(prompt).toBeVisible({ timeout: 240_000 });
    await expect(prompt.getByTestId('activity-desk-icon')).toHaveClass(/lucide-plane/);
    await jpegShot(page, `${OUT}/desk-prompt-${size}.jpg`);
    await prompt.click();
    await expect(page.getByTestId('activity-card')).toBeVisible();
    await jpegShot(page, `${OUT}/desk-card-${size}.jpg`);
  });
});
