/**
 * The screen being left is the one the player was on. It used to be mounted
 * afresh as it went, so a form flashed back to its first step on the way out.
 */

import { expect, test } from '@playwright/test';

/** The most canvases on the page at once, and the most screens, from now on. */
const WATCH = `(() => {
  const seen = (window.__crossing = { canvases: 0, pages: 0 });
  const look = () => {
    seen.canvases = Math.max(seen.canvases, document.querySelectorAll('canvas').length);
    seen.pages = Math.max(seen.pages, document.querySelectorAll('[data-page]').length);
  };
  look();
  new MutationObserver(look).observe(document.body, { childList: true, subtree: true });
})()`;

test('a screen keeps what was done on it while it leaves', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-upright', 'One size is enough: no layout is at stake.');
  /* Time is stopped at the crossing, so the outgoing screen can be looked at. */
  await page.clock.install();
  await page.goto('/#/settings');
  const here = page.locator('[data-page="here"]');
  await expect(here.locator('button').first()).toBeVisible({ timeout: 60_000 });
  await page.clock.pauseAt(new Date(Date.now() + 3_600_000));
  await here.evaluate((node) => {
    node.firstElementChild?.setAttribute('data-was-here', '');
  });
  await page.evaluate(`location.hash = '#/help'`);
  const going = page.locator('[data-page="going"]');
  await expect(going).toBeAttached();
  await expect(going.locator('> [data-was-here]'), 'the screen was mounted again').toBeAttached();
});

test('there and back within one crossing leaves two screens and opens a fresh one', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'phone-upright', 'One size is enough: no layout is at stake.');
  await page.clock.install();
  await page.goto('/#/settings');
  const here = page.locator('[data-page="here"]');
  await expect(here.locator('button').first()).toBeVisible({ timeout: 60_000 });
  await page.clock.pauseAt(new Date(Date.now() + 3_600_000));
  await here.evaluate((node) => {
    node.firstElementChild?.setAttribute('data-was-here', '');
  });
  await page.evaluate(`location.hash = '#/help'`);
  await expect(page.locator('[data-page="going"]')).toHaveCount(1);
  await page.evaluate(`location.hash = '#/settings'`);
  await expect(page.locator('[data-page]')).toHaveCount(2);
  await expect(here.locator('button').first()).toBeVisible();
  await expect(page.locator('[data-was-here]'), 'the first visit came back').toHaveCount(0);
  await page.clock.runFor(1000);
  await expect(page.locator('[data-page]')).toHaveCount(1);
});

test('with less motion asked for there is no crossing at all', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-upright', 'One size is enough: no layout is at stake.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/settings');
  await expect(page.locator('[data-page="here"] button').first()).toBeVisible({ timeout: 60_000 });
  await page.evaluate(WATCH);
  await page.evaluate(`location.hash = '#/help'`);
  await expect(page.locator('[data-page="here"] button').first()).toBeVisible();
  const seen = await page.evaluate<{ pages: number }>('window.__crossing');
  expect(seen.pages).toBe(1);
});

for (const [from, to] of [
  ['create', 'play'],
  ['play', 'home'],
] as const) {
  test(`${from} to ${to} never has a third 3D scene up`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone-upright', 'One size is enough: no layout is at stake.');
    test.setTimeout(170_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`/#/${from}`);
    await expect(page.locator('[data-page="here"] canvas').first()).toBeVisible({
      timeout: 90_000,
    });
    const before = await page.locator('canvas').count();
    await page.evaluate(WATCH);
    await page.evaluate(`location.hash = '#/${to}'`);
    await expect(page.locator('[data-page]')).toHaveCount(1, { timeout: 60_000 });
    if (to === 'play') {
      await expect(page.locator('[data-page="here"] canvas').first()).toBeAttached({
        timeout: 90_000,
      });
    }
    const seen = await page.evaluate<{ canvases: number; pages: number }>('window.__crossing');
    info.annotations.push({
      type: 'canvases',
      description: `${String(before)} before, at most ${String(seen.canvases)} crossing`,
    });
    console.log(`${from} to ${to}: ${String(before)} before, at most ${String(seen.canvases)}`);
    expect(seen.pages, 'more than the two screens').toBeLessThanOrEqual(2);
    /* The one being left keeps its own; only the one arriving may add to it. */
    const arriving = await page.locator('[data-page="here"] canvas').count();
    expect(seen.canvases, 'the screen being left built its scene again').toBeLessThanOrEqual(
      before + arriving,
    );
    expect(errors).toEqual([]);
  });
}

/**
 * The day in the store trails the running game by up to an eighth of a
 * second. A second copy of the flat, mounted as the first one went, started
 * from the store and saved over the real last moment.
 */
test('leaving play never saves an older day over a newer one', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-upright', 'A rule, checked once.');
  test.setTimeout(170_000);
  const profile = {
    name: 'Maple',
    characterId: 'boss',
    personality: 'chill',
    created: true,
    coinsMinor: 32_000,
    level: 1,
    xp: 0,
    settings: { muted: true, quality: 'low', reducedMotion: false },
    welcome: { done: [], skipped: true },
    coached: true,
  };
  await page.addInitScript(`
    window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(profile))});
    window.__days = [];
    const put = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'roomate.flat.v1') {
        const { clock } = JSON.parse(value);
        window.__days.push(clock.day * 1440 + clock.minuteOfDay);
      }
      return put.call(this, key, value);
    };
  `);
  await page.clock.install();
  await page.goto('/#play');
  await expect(page.getByTestId('clock-pill')).toBeVisible({ timeout: 120_000 });
  await page.clock.pauseAt(new Date(Date.now() + 3_600_000));

  /* A roommate's opening bit holds the flat's clock while it is read: sit it out. */
  await page.clock.fastForward(60_000);
  await page.clock.runFor(50);
  /* One long frame, so the store is written on it; five short ones after, and it is behind. */
  await page.clock.fastForward(1_000);
  await page.clock.runFor(80);
  const before = await page.evaluate<number>('window.__days.length');
  await page.evaluate(`location.hash = '#/home'`);
  await expect(page.locator('[data-page="going"]')).toHaveCount(1);
  await page.clock.runFor(1_000);
  await expect(page.locator('[data-page]')).toHaveCount(1);

  const days = await page.evaluate<number[]>('window.__days');
  expect(days.length, 'the flat saved as he left').toBeGreaterThan(before);
  expect(days.at(-1), 'the day was running').toBeGreaterThan(days[0] ?? 0);
  expect(days, 'an older day was saved over a newer one').toEqual(
    [...days].sort((a, b) => a - b),
  );
});
