/**
 * "Larger" text on the smallest phone we ship, 780x360.
 *
 * The setting is measured to move real pixels; this proves the bigger type
 * still fits the short screen: nothing spills off the edge, so the page
 * never scrolls sideways or down, on Home, Settings and flat play.
 */

import { test, expect, type Page } from '@playwright/test';
import { shootJpeg } from './helpers/jpeg';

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
    reducedMotion: true,
    haptics: false,
    textSize: 'larger',
    stickSide: 'left',
    highContrast: false,
  },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
  build: { height: 1, girth: 1 },
};

const DIR = 'docs/screens/larger-text';

async function staysOnScreen(page: Page): Promise<void> {
  const box = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    sh: document.documentElement.scrollHeight,
    w: window.innerWidth,
    h: window.innerHeight,
  }));
  expect(box.sw).toBeLessThanOrEqual(box.w);
  expect(box.sh).toBeLessThanOrEqual(box.h);
}

test('larger text fits the smallest landscape phone', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone-small', 'The narrowest screen is the test.');
  test.setTimeout(240_000);

  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );

  await page.goto('/#home');
  await page.waitForLoadState('networkidle');
  const rootSize = await page.evaluate(() =>
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
  );
  expect(rootSize).toBeGreaterThan(16);
  await staysOnScreen(page);
  await shootJpeg(page, `${DIR}/home-780x360.jpg`);

  await page.goto('/#settings');
  await page.waitForLoadState('networkidle');
  await staysOnScreen(page);
  await shootJpeg(page, `${DIR}/settings-780x360.jpg`);

  await page.goto('/#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await expect(page.getByTestId('quest-condition')).toBeVisible({ timeout: 60_000 });
  await staysOnScreen(page);
  await shootJpeg(page, `${DIR}/flat-play-780x360.jpg`);

  expect(errors).toEqual([]);
});
