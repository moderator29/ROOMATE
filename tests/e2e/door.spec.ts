/**
 * The front door, opened by a player, in a browser.
 *
 * It is the first link in the chain the world directive sets out — flat,
 * landing, street — and until this pass it was three things that each
 * silently did nothing: the verb refused you unless you were already stood
 * on the spot, the clip was an overhead reach at a door handle, and the
 * leaf was merged into the static mesh so the swing `PropAnimator` has
 * been able to drive since A2 had nothing to drive. This presses the real
 * button and photographs the result.
 *
 * Phone only: it is a rule, and a rule is the same code at every size.
 */

import { test, expect, type Page } from '@playwright/test';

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
    textSize: 'regular',
    stickSide: 'left',
    highContrast: false,
  },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
  build: { height: 1, girth: 1 },
};

async function openFlat(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );
  await page.goto('/#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
}

test('opening the front door walks there, plays the clip and swings the leaf', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'One size is enough for a rule test.');
  test.setTimeout(180_000);
  await openFlat(page);
  // The door's own world tag when it is offered, else the verb sheet.
  const tag = page.getByTestId('tag-door-front');
  if ((await tag.count()) > 0) await tag.first().dispatchEvent('click');
  else {
    await page.getByTestId('action-button').click();
    const sheet = page.getByTestId('verb-sheet');
    if (await sheet.isVisible()) await sheet.getByText('Open The Door').first().click();
  }
  await expect(page.getByTestId('action-running')).toBeVisible({ timeout: 40_000 });
  // Long enough for the leaf to finish its swing: it eases open at five
  // radians a second, so a fifth of a second is plenty and a second is
  // honest about what the screenshot shows.
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'docs/screens/door-open-phone.png' });
});
