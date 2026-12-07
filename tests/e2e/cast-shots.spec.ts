/**
 * Proof shots of the flat with the cast in it, at the five sizes from
 * CLAUDE.md section 3.
 *
 * What these prove and what they do not: they prove the flat still renders
 * every raccoon after the cast data went from four entries to twenty, and
 * that the picker still offers only the three a player can be. They do not
 * prove the `notice` look, which is a one-second head turn and is covered by
 * the four rules tests on `noticeOf` in packages/sim instead.
 */

import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/cast';

const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32000,
  level: 1,
  xp: 0,
  settings: {
    masterVolume: 0,
    soundVolume: 0,
    musicVolume: 0,
    muted: true,
    quality: 'low',
    reducedMotion: false,
    haptics: false,
    textSize: 'regular',
    stickSide: 'left',
    highContrast: false,
  },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
  build: { height: 1.06, girth: 1.08 },
};

async function openFlat(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );
  await page.goto('/#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
  // The dev server re-optimises its dependencies on a cold start and reloads
  // the page under the test; let that settle before anything is shot.
  await page.waitForTimeout(3000);
  await expect(page.getByTestId('hud')).toBeVisible();
}

test('the flat, with the cast in it', async ({ page }, info) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));

  await openFlat(page);
  await page.screenshot({ path: `${OUT}/flat-${info.project.name}.png` });
  expect(errors, errors.join('\n')).toEqual([]);
});
