/**
 * Screenshots of every screen outside the flat, at the five sizes in
 * CLAUDE.md section 3, phone first.
 *
 * The profile is seeded in localStorage before the page loads, so the shots
 * show a player who has been here before rather than an empty first run.
 */

import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/shell';

const SEEDED_PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 125_000,
  level: 1,
  xp: 320,
  settings: {
    soundVolume: 0.8,
    musicVolume: 0.5,
    muted: false,
    quality: 'auto',
    reducedMotion: false,
  },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  build: { height: 1.06, girth: 1.08 },
  welcome: {
    done: [
      'hello',
      'account',
      'character',
      'world',
      'household',
      'move',
      'interact',
      'needs',
      'quest',
      'interface',
      'freeplay',
    ],
    skipped: false,
  },
};

/** Route, the test id that proves it painted, the file name, and whether it
 * draws a live raccoon that has to load before the shutter. */
interface ShellShot {
  readonly hash: string;
  readonly testId: string;
  readonly file: string;
  /** Draws a live raccoon that has to load before the shutter. */
  readonly live?: boolean;
}

const SCREENS: readonly ShellShot[] = [
  { hash: '#title', testId: 'title-screen', file: 'title', live: true },
  { hash: '#home', testId: 'home-screen', file: 'home' },
  { hash: '#create', testId: 'create-screen', file: 'create', live: true },
  { hash: '#settings', testId: 'settings-screen', file: 'settings' },
  { hash: '#leaderboard', testId: 'leaderboard-screen', file: 'leaderboard' },
  { hash: '#friends', testId: 'friends-screen', file: 'friends' },
  { hash: '#shop', testId: 'shop-screen', file: 'shop' },
  { hash: '#stats', testId: 'stats-screen', file: 'stats' },
  { hash: '#inventory', testId: 'inventory-screen', file: 'inventory' },
  { hash: '#map', testId: 'map-screen', file: 'map' },
  { hash: '#events', testId: 'events-screen', file: 'events' },
  { hash: '#profile', testId: 'profile-screen', file: 'profile' },
  { hash: '#raccoon', testId: 'character-test-screen', file: 'character-test', live: true },
];

/**
 * Written as a source string rather than a function so this spec needs no DOM
 * types: the tests package compiles against node types only.
 */
async function seed(page: Page): Promise<void> {
  const json = JSON.stringify(JSON.stringify(SEEDED_PROFILE));
  await page.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${json})`);
}

test.describe('shell screens', () => {
  // Fourteen screens, three of which wait for a raccoon to load before the
  // shutter. That does not fit in Playwright's default half minute.
  test.setTimeout(120_000);

  test('every screen renders at this size with a clean console', async ({ page }, testInfo) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    const size = `${viewport.width}x${viewport.height}`;
    testInfo.annotations.push({ type: 'size', description: size });
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));

    await seed(page);

    // Boot first: it only appears when no hash asks for a screen.
    await page.goto('/play');
    await expect(page.getByTestId('boot-screen')).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/boot-${size}.png` });
    await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 10_000 });

    for (const screen of SCREENS) {
      await page.goto(`/${screen.hash}`);
      await expect(page.getByTestId(screen.testId)).toBeVisible();
      // Screens with live raccoons need their GLBs in before the shutter:
      // three canvases on Create, one on the title and the character test.
      await page.waitForTimeout(screen.live ? 4000 : 600);
      await page.screenshot({ path: `${OUT}/${screen.file}-${size}.png` });
    }

    // The Create steps past the first: the build customiser is the one the
    // founder reviews, so it has a shot of its own at every size.
    await page.goto('/#create');
    await expect(page.getByTestId('create-screen')).toBeVisible();
    await page.getByTestId('next-step').click();
    await page.getByTestId('next-step').click();
    // `build-preview` was the old pane; the step is two sliders now.
    await expect(page.getByTestId('build-height')).toBeVisible();
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/create-build-${size}.png` });

    await page.goto('/?error=roomFull');
    await expect(page.getByTestId('error-screen')).toBeVisible();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/error-${size}.png` });

    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
  });
});
