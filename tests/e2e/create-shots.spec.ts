/**
 * Create Your Raccoon, photographed and measured at every playing size.
 *
 * The founder's board draws the creator as ONE dense panel, so the thing to
 * prove is not that it renders but that all of it is reachable on a phone
 * held sideways: 390 pixels of height, nothing clipped, nothing scrolling.
 * The shots go next to his board in docs/screens/create/.
 *
 * No frame rate is claimed anywhere in here. This container has no GPU.
 */

import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const OUT = 'docs/screens/create';

/** A player who has an account but has never made a raccoon. */
const PROFILE = {
  name: '',
  characterId: 'boss',
  personality: 'chill',
  created: false,
  coinsMinor: 125_000,
  level: 1,
  xp: 0,
  settings: {
    soundVolume: 0.8,
    musicVolume: 0.5,
    muted: true,
    quality: 'auto',
    reducedMotion: false,
  },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  welcome: { done: ['hello', 'account'], skipped: false },
};

function sizeOf(page: Page): string {
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  return `${String(view.width)}x${String(view.height)}`;
}

async function openCreate(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );
  await page.goto('/#create');
  await expect(page.getByTestId('create-screen')).toBeVisible({ timeout: 60_000 });
  await page.waitForFunction(
    `document.querySelectorAll('[data-testid="hero-preview"] canvas').length === 1`,
    undefined,
    { timeout: 90_000 },
  );
  // The GLB and its texture decode in software here; let the raccoon arrive.
  await page.waitForTimeout(10_000);
  return errors;
}

test.describe('the creator', () => {
  test.setTimeout(180_000);

  test('stands in one panel at every playing size', async ({ page }, info) => {
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    test.skip(view.height > view.width, 'Upright gets the rotate card, not a layout.');
    const size = sizeOf(page);
    mkdirSync(OUT, { recursive: true });

    const errors = await openCreate(page);
    await page.screenshot({ path: `${OUT}/create-${size}.png` });

    /*
     * The one hard rule the board cannot show: it has to fit. A phone in
     * landscape is 390 pixels tall, and the brief says redesign rather than
     * shrink — so the page may not scroll in either direction, and the panel
     * may not hang off the viewport.
     */
    const page_scroll = await page.evaluate(
      `({
        x: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        y: document.documentElement.scrollHeight - document.documentElement.clientHeight,
      })`,
    );
    expect(page_scroll, 'the create screen scrolls').toEqual({ x: 0, y: 0 });

    for (const id of ['create-screen', 'hero-preview', 'start-button'] as const) {
      const box = await page.getByTestId(id).boundingBox();
      expect(box, `${id} has no box`).not.toBeNull();
      if (!box) continue;
      expect(box.x, `${id} starts off the left edge`).toBeGreaterThanOrEqual(-1);
      expect(box.y, `${id} starts above the top edge`).toBeGreaterThanOrEqual(-1);
      expect(box.x + box.width, `${id} runs off the right edge`).toBeLessThanOrEqual(
        view.width + 1,
      );
      expect(box.y + box.height, `${id} runs off the bottom edge`).toBeLessThanOrEqual(
        view.height + 1,
      );
    }

    /*
     * Nothing a thumb needs hangs off the bottom. The strips scroll sideways
     * by design, so only the vertical edge is asked about: the last row of
     * keys and the Start key were the first things a 360-pixel phone lost.
     */
    const below = await page.evaluate(
      `Array.from(document.querySelectorAll('[data-testid="create-screen"] button, [data-testid="create-screen"] input'))
        .map((el) => ({ id: el.getAttribute('data-testid') ?? el.className, r: el.getBoundingClientRect() }))
        .filter((e) => e.r.width > 0 && e.r.bottom > window.innerHeight + 1)
        .map((e) => e.id + ' ' + Math.round(e.r.bottom))`,
    );
    expect(below, 'controls below the bottom edge').toEqual([]);

    // Every control a thumb has to hit is at least 44px on its short side.
    const small = await page.evaluate(
      `Array.from(document.querySelectorAll('[data-testid="create-screen"] button, [data-testid="create-screen"] input'))
        .map((el) => ({ id: el.getAttribute('data-testid') ?? el.className, r: el.getBoundingClientRect() }))
        .filter((e) => e.r.width > 0 && Math.min(e.r.width, e.r.height) < 43.5)
        .map((e) => e.id + ' ' + Math.round(Math.min(e.r.width, e.r.height)))`,
    );
    expect(small, 'controls under 44px').toEqual([]);

    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
    info.annotations.push({ type: 'frame', description: size });
  });

  test('dresses the raccoon the rows are set to', async ({ page }, info) => {
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    test.skip(view.height > view.width, 'Upright gets the rotate card, not a layout.');
    test.skip(view.width !== 844, 'One size is enough to prove the controls work.');
    mkdirSync(OUT, { recursive: true });

    const errors = await openCreate(page);

    // The dice hands back a different name every time it is pressed.
    const field = page.getByTestId('create-screen').locator('input').first();
    const before = await field.inputValue();
    await page.getByTestId('roll-name').click();
    await expect(field).not.toHaveValue(before);

    // A raccoon tap re-casts the hero, and the key it came from stays ringed.
    const tiles = page.getByTestId('create-screen').locator('[aria-pressed]');
    const count = await tiles.count();
    expect(count, 'the panel has no option tiles').toBeGreaterThan(20);
    await page.getByTestId('pedestal-freeloader').click();
    await expect(page.getByTestId('pedestal-freeloader')).toHaveAttribute('aria-pressed', 'true');
    // An accessory tap puts it on, and the row names it.
    await page.getByTestId('look-bucket-hat').click();
    await expect(page.getByTestId('look-bucket-hat')).toHaveAttribute('aria-pressed', 'true');
    // The new raccoon loads and is seated before the clothes go on.
    await page.waitForTimeout(10_000);
    await page.screenshot({ path: `${OUT}/create-dressed.png` });

    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
    info.annotations.push({ type: 'tiles', description: String(count) });
  });
});
