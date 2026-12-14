/**
 * Lane 39's audit of the first-screen flow as it shipped before the rebuild:
 * boot, title, the first tap, welcome, creator, the way into the flat, home
 * and the returning path, at the phone size first. Shots only; the layout
 * rules live in the specs that own each screen.
 */

import { test, expect, type Page } from '@playwright/test';

const RETURNING = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

async function shot(page: Page, name: string): Promise<void> {
  const view = page.viewportSize();
  const size = view === null ? 'x' : `${String(view.width)}x${String(view.height)}`;
  await page.screenshot({
    path: `docs/screens/lane39-welcome/audit/${name}-${size}.jpg`,
    type: 'jpeg',
    quality: 72,
  });
}

test('lane39 audit: first run', async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < (viewport?.height ?? 0), 'landscape only');
  test.setTimeout(120_000);
  await page.goto('/');
  await page.waitForTimeout(250);
  await shot(page, '01-boot-early');
  await page.waitForTimeout(900);
  await shot(page, '02-boot-late');
  await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(400);
  await shot(page, '03-title-arriving');
  await page.waitForTimeout(3500);
  await shot(page, '04-title-new');
  await page.getByTestId('create-button').click();
  await page.waitForTimeout(6000);
  await shot(page, '05-create');
  await page.goto('/#welcome');
  await page.waitForTimeout(1500);
  await shot(page, '06-welcome');
  await page.goto('/#title');
  await expect(page.getByTestId('play-button')).toBeVisible({ timeout: 20_000 });
  await page.getByTestId('play-button').click();
  await page.waitForTimeout(400);
  await shot(page, '07-play-loading');
  await page.waitForTimeout(12_000);
  await shot(page, '08-arrived-in-flat');
});

test('lane39 audit: returning', async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < (viewport?.height ?? 0), 'landscape only');
  test.setTimeout(90_000);
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(RETURNING)})`,
  );
  await page.goto('/');
  await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(4000);
  await shot(page, '10-title-returning');
  await page.goto('/#home');
  await page.waitForTimeout(1500);
  await shot(page, '11-home-returning');
  await page.goto('/?error=offline');
  await page.waitForTimeout(800);
  await shot(page, '12-error-offline');
});

test('lane39 audit: rotate card', async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) > (viewport?.height ?? 0), 'upright only');
  await page.goto('/#title');
  await page.waitForTimeout(1500);
  await shot(page, '13-rotate');
});
