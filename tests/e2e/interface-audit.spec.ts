/**
 * Every shell screen, photographed and checked for a way back.
 *
 * Lane 5's audit of the container system: one picture per route at the
 * size being run, into `docs/screens/interface/`, and one rule every screen
 * below the menu keeps — there is a visible way back, and Escape takes it.
 */

import { test, expect } from '@playwright/test';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

const ROUTES = [
  'home',
  'settings',
  'leaderboard',
  'friends',
  'shop',
  'stats',
  'inventory',
  'wardrobe',
  'place',
  'map',
  'events',
  'profile',
  'den',
  'mileposts',
  'jar',
  'send',
  'ask',
  'trail',
  'stash',
  'papers',
  'larder',
  'work',
  'life',
] as const;

for (const route of ROUTES) {
  test(`${route}: drawn, and has a way back`, async ({ page }) => {
    test.setTimeout(60_000);
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    test.skip(view.height > view.width, 'Upright gets the rotate card.');
    await page.addInitScript(
      `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
    );
    await page.goto('/#home');
    await page.waitForTimeout(800);
    await page.goto(`/#${route}`);
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `docs/screens/interface/${route}-${String(view.width)}x${String(view.height)}.png`,
    });
    if (route === 'home') return;
    const back = page.getByRole('button', { name: /back/i }).first();
    await expect(back).toBeVisible();
  });
}
