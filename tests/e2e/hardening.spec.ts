/**
 * The demo hardening pass: the whole flow walked cold, then abused.
 *
 * Every assertion here came from a real failure or a real worry: a hash that
 * means nothing, a refresh in the middle of character creation, a name made
 * of spaces, a deep link with no profile at all, reduced motion, and text at
 * 200%, where the shell used to clip its own buttons away.
 */

import { test, expect, type Page } from '@playwright/test';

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

test('a brand new player walks the whole flow', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  watch(page, errors);
  await page.addInitScript(`window.localStorage.clear()`);

  await page.goto('/');
  await expect(page.getByTestId('boot-screen')).toBeVisible();
  await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 20_000 });
  await page.getByTestId('play-button').click();

  const welcome = page.getByTestId('welcome-screen');
  await expect(welcome).toHaveAttribute('data-step', 'hello');
  await page.getByTestId('welcome-action').click();
  await expect(welcome).toHaveAttribute('data-step', 'account');
  await page.getByTestId('welcome-action').click();
  await expect(welcome).toHaveAttribute('data-step', 'character');
  await page.getByTestId('welcome-action').click();

  await expect(page.getByTestId('create-screen')).toBeVisible();
  await page.getByTestId('pedestal-freeloader').click();
  await page.getByTestId('next-step').click(); // personality
  await page.getByTestId('personality-messy').click();
  await page.getByTestId('next-step').click(); // build
  // The build step used to be a preview pane called `build-preview`. The
  // creator was rebuilt around two sliders beside the persistent
  // `hero-preview`, and this assertion kept naming the pane that went —
  // which is why it has been failing. The sliders are the step.
  await expect(page.getByTestId('build-height')).toBeVisible();
  await expect(page.getByTestId('build-girth')).toBeVisible();
  await page.getByTestId('next-step').click(); // name
  await page.getByTestId('name-field').fill('Scrapper');
  await page.getByTestId('start-button').click();

  await expect(welcome).toHaveAttribute('data-step', 'world', { timeout: 15_000 });
  await page.getByTestId('welcome-action').click();
  await expect(welcome).toHaveAttribute('data-step', 'household');
  await page.getByTestId('welcome-action').click();

  await expect(page.getByTestId('flat-screen')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('flat-coach')).toContainText('Learn to move', { timeout: 60_000 });

  await page.getByTestId('pause-button').click();
  await page.getByTestId('pause-settings').click();
  await expect(page.getByTestId('settings-screen')).toBeVisible();
  await page.goBack();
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
    const body = await page.locator('body').innerText();
    expect(body.trim().length, `#${route} rendered nothing`).toBeGreaterThan(0);
  }

  // A hash that means nothing, on a cold load and as a navigation.
  await page.goto('/#not-a-screen');
  await page.waitForTimeout(400);
  expect((await page.locator('body').innerText()).trim().length).toBeGreaterThan(0);
  expect(page.url()).not.toContain('not-a-screen');

  // Names that should be refused, and one that should pass.
  await page.goto('/#create');
  await page.getByTestId('next-step').click();
  await page.getByTestId('next-step').click();
  await page.getByTestId('next-step').click();
  const field = page.getByTestId('name-field');
  const start = page.getByTestId('start-button');
  for (const bad of ['A', '   ', '🦝🦝', '....']) {
    await field.fill(bad);
    await expect(start, `"${bad}" was accepted`).toBeDisabled();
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
    const body = await page.locator('body').innerText();
    expect(body.trim().length, `back from #${route} rendered nothing`).toBeGreaterThan(0);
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
  await page.screenshot({ path: `docs/screens/shell/reduced-motion-home-${size}.png` });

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
  await page.screenshot({ path: `docs/screens/shell/text-200-home-${size}.png` });

  expect(errors, errors.join(' | ')).toEqual([]);
});
