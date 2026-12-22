/**
 * Walking to the thing before using it, proved in a browser.
 *
 * The rule has unit tests against the real mover, but the thing that was
 * actually broken for a player was the whole chain: a thumb on the wheel,
 * an intent, a route, sixty frames a second of steering through the same
 * mover the joystick drives, and a chore that starts when the raccoon gets
 * there rather than being refused for standing too far away. This presses
 * the button and waits for the chore.
 *
 * Phone only for the rule, all five sizes for the screenshots: the rule is
 * the same code at every size, the layout is not.
 */

import { test, expect, type Page } from '@playwright/test';

/** A player who has been through creation, with the tour and the sound off. */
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

/** Opens the action wheel and picks one of its five. */
async function wheel(page: Page, id: string): Promise<void> {
  await page.getByTestId('radial-centre').click();
  await page.getByTestId(`radial-${id}`).click();
}

test('the wheel walks the raccoon across the flat and then does the chore', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'One size is enough for a rule test.');
  test.setTimeout(420_000);

  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

  await openFlat(page);
  await wheel(page, 'chores');

  // Chores are never under the spawn point, so this is always a walk first.
  const walking = page.getByTestId('action-approaching');
  await expect(walking).toBeVisible({ timeout: 10_000 });
  await expect(walking).toContainText(/Walking over|Getting into position/);

  // ...and the walk ends in the action it was for.
  const running = page.getByTestId('action-running');
  /* He walks there first, and a page drawn a frame a second takes minutes over a few metres. */
  await expect(running).toBeVisible({ timeout: 150_000 });
  await expect(running).toContainText('Doing now');
  // One percentage on screen, not two: the ring no longer prints a figure.
  await expect(running).not.toContainText('%');

  expect(errors, errors.join('\n')).toEqual([]);
});

test('steering away drops the walk', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'One size is enough for a rule test.');
  test.setTimeout(420_000);

  await openFlat(page);
  await wheel(page, 'chores');
  await expect(page.getByTestId('action-approaching')).toBeVisible({ timeout: 10_000 });

  // The player changes their mind, with the keys rather than the stick: a
  // held key is one event, where the stick is a drag the harness has to fake.
  await page.keyboard.down('ArrowUp');
  await expect(page.getByTestId('action-approaching')).toBeHidden({ timeout: 5_000 });
  await page.keyboard.up('ArrowUp');
});

test('the action cards read at this size', async ({ page }, testInfo) => {
  test.setTimeout(420_000);
  const size = testInfo.project.name;

  await openFlat(page);
  await wheel(page, 'chores');
  await expect(page.getByTestId('action-approaching')).toBeVisible({ timeout: 10_000 });
  await page.screenshot({ path: `docs/screens/approach-walking-${size}.jpg` });

  /* He walks there first, and a page drawn a frame a second takes minutes over a few metres. */
  await expect(page.getByTestId('action-running')).toBeVisible({ timeout: 150_000 });
  await page.screenshot({ path: `docs/screens/approach-doing-${size}.jpg` });
});
