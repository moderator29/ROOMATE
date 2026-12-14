/**
 * Lane 35's surfaces, photographed at every playing size.
 *
 * The shell and settings rows of `docs/design/FRONTEND-INVENTORY.md` (§1, §2
 * and §5), each opened by its hash route with a seeded profile, so a change
 * to any of them always has a current picture beside its reference. It
 * asserts only that the screen arrived; the layout rules live in the specs
 * that own each screen.
 *
 * `LANE35_SET` picks a folder name, so a "before" set and an "after" set can
 * sit side by side while a row is being rebuilt.
 */

import { test, expect, type Page } from '@playwright/test';

const SET = process.env['LANE35_SET'] ?? 'after';
const ONLY = process.env['LANE35_ONLY'];

const RETURNING = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

interface Shot {
  readonly name: string;
  readonly hash: string;
  /** A new player: no saved profile. */
  readonly fresh?: boolean;
  readonly upright?: boolean;
  readonly night?: boolean;
  readonly settle?: number;
  readonly before?: (page: Page) => Promise<void>;
}

const SHOTS: readonly Shot[] = [
  { name: 'boot', hash: '', fresh: true, settle: 300 },
  { name: 'title', hash: '#title', settle: 1400 },
  { name: 'title-new', hash: '#title', fresh: true, settle: 1400 },
  { name: 'welcome', hash: '#welcome', fresh: true, settle: 900 },
  { name: 'home', hash: '#home', settle: 900 },
  { name: 'settings', hash: '#settings', settle: 700 },
  {
    name: 'settings-sound',
    hash: '#settings',
    settle: 500,
    before: async (page) => {
      await page.getByTestId('settings-tab-sound').click();
    },
  },
  { name: 'error', hash: '?error=offline', fresh: true, settle: 700 },
  {
    name: 'pause',
    hash: '#play',
    settle: 900,
    before: async (page) => {
      await expect(page.getByTestId('pause-button')).toBeVisible({ timeout: 45_000 });
      await page.waitForTimeout(2500);
      await page.getByTestId('pause-button').click();
    },
  },
  { name: 'recap', hash: '?recap', settle: 1500 },
  { name: 'title-slow', hash: '#title', settle: 8000 },
  { name: 'den', hash: '#den', settle: 700 },
  { name: 'den-night', hash: '#den', settle: 700, night: true },
  { name: 'settings-night', hash: '#settings', settle: 700, night: true },
  { name: 'ask', hash: '#ask', settle: 700 },
  { name: 'create', hash: '#create', fresh: true, settle: 7000 },
  { name: 'wardrobe', hash: '#wardrobe', settle: 7000 },
  { name: 'profile', hash: '#profile', settle: 900 },
  { name: 'stats', hash: '#stats', settle: 700 },
  { name: 'mileposts', hash: '#mileposts', settle: 700 },
];

for (const shot of SHOTS) {
  test(`lane35 ${shot.name}`, async ({ page }, info) => {
    test.skip(ONLY !== undefined && !ONLY.split(',').includes(shot.name), 'not asked for');
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    const upright = view.height > view.width;
    test.skip(upright, 'upright is only for the rotate card');
    test.setTimeout(90_000);
    if (shot.night === true) {
      /* A saved flat at 23:00 on day 3: the world behind the sheet is night. */
      const flat = JSON.stringify({
        clock: { day: 3, minuteOfDay: 23 * 60 },
        household: {
          balance: 25_000,
          cleanliness: 70,
          rentPaidThroughDay: 0,
          choresDone: 2,
          lateFeesMinor: 0,
        },
        needs: { hunger: 70, energy: 40, hygiene: 60, social: 50, sanity: 65 },
      });
      await page.addInitScript(
        `window.localStorage.setItem('roomate.flat.v1', ${JSON.stringify(flat)})`,
      );
    }
    if (shot.fresh !== true) {
      await page.addInitScript(
        `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(RETURNING)})`,
      );
    }
    await page.goto(`/${shot.hash}`);
    await expect(page.locator('body')).toBeVisible();
    if (shot.before) await shot.before(page);
    await page.waitForTimeout(shot.settle ?? 800);
    await page.screenshot({
      path: `docs/screens/lane35/${SET}/${shot.name}-${String(view.width)}x${String(view.height)}.png`,
    });
    info.annotations.push({ type: 'frame', description: shot.name });
  });
}

test('lane35 rotate card, upright', async ({ page }) => {
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  test.skip(view.height < view.width, 'the rotate card is the upright shot');
  test.skip(ONLY !== undefined && !ONLY.split(',').includes('rotate'), 'not asked for');
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(RETURNING)})`,
  );
  await page.goto('/#home');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `docs/screens/lane35/${SET}/rotate-390x844.png` });
});
