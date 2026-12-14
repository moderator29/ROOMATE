/**
 * The tab bar's active tab, at the playing sizes: a lifted tab with an
 * accent bar, never the off-white key face, which is kept for the one
 * important action (the off-white-primary ruling, 14 December).
 */

import { test, expect } from '@playwright/test';

const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  welcome: { done: ['hello', 'freeplay'], skipped: true },
};

test('the active tab is a state, not a key', async ({ page }) => {
  test.setTimeout(120_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  test.skip(viewport.height > viewport.width, 'Upright shows the rotate card.');
  const size = `${String(viewport.width)}x${String(viewport.height)}`;
  const json = JSON.stringify(JSON.stringify(PROFILE));
  await page.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${json})`);
  await page.goto('/#home');
  await expect(page.getByTestId('home-screen')).toBeVisible();
  const active = page.locator('[aria-current="page"]').first();
  await expect(active).toBeVisible();
  const face = await active.evaluate((el) => getComputedStyle(el).backgroundColor);
  // The primary key face, resolved the same way the tab's is.
  const primary = await page.evaluate(
    "(() => { const probe = document.createElement('i'); probe.style.background = 'var(--c-gold)'; document.body.append(probe); const c = getComputedStyle(probe).backgroundColor; probe.remove(); return c; })()",
  );
  expect(face).not.toBe(primary);
  await page.waitForTimeout(400);
  await page.screenshot({
    path: `docs/screens/ui/tabbar-${size}.jpg`,
    quality: 80,
    timeout: 60_000,
  });
});
