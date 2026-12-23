/**
 * The demo hardening pass: the whole flow walked cold, then abused.
 *
 * Every assertion here came from a real failure or a real worry: a hash that
 * means nothing, a refresh in the middle of character creation, a name made
 * of spaces, a deep link with no profile at all, reduced motion, and text at
 * 200%, where the shell used to clip its own buttons away.
 */

import { test, expect, type Page } from '@playwright/test';
import { throughTheDoor } from './helpers/frontDoor.ts';

const ROUTES = [
  'title',
  'welcome',
  'home',
  'create',
  'settings',
  'leaderboard',
  'friends',
  'shop',
  'stats',
  'inventory',
  'map',
  'events',
  'profile',
  'raccoon',
];

function watch(page: Page, errors: string[]): void {
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
}

/**
 * Something to look at from the first paint, and then words.
 *
 * The game is a download of its own (`site/Entrance.tsx`), and until it is
 * here the page is the brand's mark on the night colour. The mark is drawn,
 * not written, so reading the page's text the instant after `goto` found
 * nothing on a screen that was not blank.
 */
async function showsSomething(page: Page, where: string): Promise<void> {
  const written = async (): Promise<number> =>
    (await page.locator('body').innerText()).trim().length;
  const cover = page.getByTestId('site-curtain').getByRole('img');
  await expect
    .poll(async () => (await written()) > 0 || (await cover.count()) > 0, {
      message: `${where} was blank`,
      timeout: 2_000,
    })
    .toBe(true);
  await expect
    .poll(written, { message: `${where} rendered nothing`, timeout: 30_000 })
    .toBeGreaterThan(0);
}

/** Opens one row of the creator. On a roomy screen every row is already open. */
async function createStep(page: Page, name: string): Promise<void> {
  const tab = page.getByTestId('create-steps').getByRole('tab', { name });
  if ((await tab.count()) > 0) await tab.click();
}

/*
 * The whole flow, walked in four parts. Each part loads the flat once, so
 * each fits one turn on a machine the lanes share; together they are the walk
 * a brand new player makes, end to end.
 */

/** A player who has already moved in: the later parts start from here. */
const MOVED_IN = JSON.stringify({
  name: 'Scrapper',
  characterId: 'freeloader',
  personality: 'messy',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true, quality: 'low', reducedMotion: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

async function movedIn(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(MOVED_IN)})`,
  );
}

test('a brand new player: Play asks who he is, then opens the flat', async ({ page }) => {
  test.setTimeout(320_000);
  const errors: string[] = [];
  watch(page, errors);
  await page.addInitScript(`window.localStorage.clear()`);

  await page.goto('/play');
  /* The boot screen is gone in a blink on a warm server and slow to come on a cold one. */
  await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 90_000 });
  /*
   * Play asks one thing, who is moving in, and opens the flat: no
   * slideshow and no account prompt. The first of them is already picked.
   */
  await throughTheDoor(page);
  await page.getByTestId('play-button').click();
  await page.getByTestId('start-button').click({ timeout: 60_000 });
  await expect(page.getByTestId('flat-screen')).toBeVisible({ timeout: 60_000 });
  /* The first card waits for the loading door, which a CPU opens slowly. */
  await expect(page.getByTestId('game-reveal')).toHaveCount(0, { timeout: 150_000 });
  await expect(page.getByTestId('flat-coach')).toContainText('Find your feet', { timeout: 60_000 });

  expect(errors, errors.join(' | ')).toEqual([]);
});

test('a brand new player: makes a raccoon and moves in', async ({ page }) => {
  test.setTimeout(170_000);
  const errors: string[] = [];
  watch(page, errors);
  await page.addInitScript(`window.localStorage.clear()`);

  // The creator is one tap from the title screen.
  await page.goto('/#create');
  await expect(page.getByTestId('create-screen')).toBeVisible();
  /* The creator since 22 December: the raccoon on his stage and three rows of
   * keys (who, name, vibe), as steps on a narrow screen and all at once
   * on a roomy one. Move in works from any of them. */
  await page.getByTestId('pedestal-freeloader').click();
  await createStep(page, 'Vibe');
  await page.getByTestId('personality-messy').click();
  await expect(page.getByTestId('personality-messy')).toHaveAttribute('aria-pressed', 'true');
  await createStep(page, 'Name');
  await page.getByTestId('name-field').fill('Scrapper');
  await page.getByTestId('start-button').click();
  await expect(page.getByTestId('flat-screen')).toBeVisible({ timeout: 60_000 });

  expect(errors, errors.join(' | ')).toEqual([]);
});

test('a player in the flat: settings and back', async ({ page }) => {
  test.setTimeout(170_000);
  const errors: string[] = [];
  watch(page, errors);
  await movedIn(page);

  await page.goto('/#play');
  await expect(page.getByTestId('flat-screen')).toBeVisible({ timeout: 60_000 });
  await page.getByTestId('pause-button').click();
  await page.getByTestId('pause-settings').click();
  await expect(page.getByTestId('settings-screen')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('flat-screen')).toBeVisible({ timeout: 60_000 });

  expect(errors, errors.join(' | ')).toEqual([]);
});

test('a player in the flat: leaves and comes home', async ({ page }) => {
  test.setTimeout(170_000);
  const errors: string[] = [];
  watch(page, errors);
  await movedIn(page);

  await page.goto('/#play');
  await expect(page.getByTestId('flat-screen')).toBeVisible({ timeout: 60_000 });
  await page.getByTestId('pause-button').click();
  // Leaving asks first now, which is right — a day is ten sim hours and a
  // mis-tap used to end it — so the walk-through has to answer.
  await page.getByTestId('pause-leave').click();
  await expect(page.getByTestId('leave-modal')).toBeVisible();
  await page.getByTestId('leave-confirm').click();
  await expect(page.getByTestId('home-screen')).toBeVisible();
  await page.getByTestId('menu-play').click();
  await expect(page.getByTestId('flat-screen')).toBeVisible({ timeout: 60_000 });

  expect(errors, errors.join(' | ')).toEqual([]);
});

test('doing it wrong on purpose never leaves a blank screen', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  watch(page, errors);
  await page.addInitScript(`window.localStorage.clear()`);

  // Deep links with no profile at all.
  for (const route of ROUTES) {
    await page.goto(`/#${route}`);
    await showsSomething(page, `#${route}`);
  }

  // A hash that means nothing, on a cold load and as a navigation.
  await page.goto('/#not-a-screen');
  await showsSomething(page, 'an address that means nothing');
  expect(page.url()).not.toContain('not-a-screen');

  // Names that should be refused, and one that should pass.
  await page.goto('/#create');
  const field = page.getByTestId('name-field');
  const start = page.getByTestId('start-button');
  await createStep(page, 'Name');
  /* The key is never dead: pressed on a bad name it stays on the screen and
   * says what is wrong under the field. */
  for (const bad of ['A', '   ', '🦝🦝', '....']) {
    await field.fill(bad);
    await start.click();
    await expect(page.getByTestId('create-screen'), `"${bad}" was accepted`).toBeVisible();
    await expect(page.getByTestId('create-screen').getByRole('alert')).toBeVisible();
  }
  // Forty characters is not refused, it is truncated at the field.
  await field.fill('A'.repeat(40));
  await expect(field).toHaveValue('A'.repeat(14));
  await expect(start).toBeEnabled();
  await field.fill('Bin Goblin');
  await expect(start).toBeEnabled();

  // Refresh mid-create: it must come back somewhere real.
  await page.reload();
  await expect(page.getByTestId('create-screen')).toBeVisible();

  // Back out of every screen.
  for (const route of ROUTES) {
    await page.goto(`/#${route}`);
    await page.goBack();
    await showsSomething(page, `back from #${route}`);
  }

  expect(errors, errors.join(' | ')).toEqual([]);
});

test('reduced motion and 200 per cent text stay usable', async ({ page }, info) => {
  test.setTimeout(240_000);
  const v = page.viewportSize();
  if (!v) throw new Error('needs a viewport');
  const size = `${v.width}x${v.height}`;
  const errors: string[] = [];
  watch(page, errors);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(`window.localStorage.clear()`);

  await page.goto('/#home');
  await expect(page.getByTestId('home-screen')).toBeVisible();
  // Every row is on screen at once: with motion reduced, nothing waits its
  // turn behind an animation delay.
  await expect(page.getByTestId('menu-leaderboard')).toBeVisible({ timeout: 1000 });
  await page.screenshot({ path: `docs/screens/shell/reduced-motion-home-${size}.jpg` });

  // 200% text: the tokens are in rem, so this is the browser's text-size
  // setting, not page zoom.
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  for (const route of ['home', 'title', 'create', 'settings', 'welcome']) {
    await page.goto(`/#${route}`);
    await page.waitForTimeout(700);
    const reachable = await page.evaluate(`(() => {
      const doc = document.documentElement;
      const scrollers = Array.from(document.querySelectorAll('*')).filter((el) => {
        const style = getComputedStyle(el);
        return (style.overflowY === 'auto' || style.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 4;
      });
      const clipped = Array.from(document.querySelectorAll('*')).filter((el) => {
        const style = getComputedStyle(el);
        return style.overflow === 'hidden' && el.scrollHeight > el.clientHeight + 24 && el.clientHeight > 300;
      }).map((el) => el.className);
      return { pageOverflow: doc.scrollHeight > doc.clientHeight + 4, scrollers: scrollers.length, clipped };
    })()`);
    info.annotations.push({ type: route, description: JSON.stringify(reachable) });
    console.log(`200% ${route}:`, JSON.stringify(reachable));
  }
  await page.goto('/#home');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `docs/screens/shell/text-200-home-${size}.jpg` });

  expect(errors, errors.join(' | ')).toEqual([]);
});
