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
import { scrolledAbove } from './helpers/heldStill.ts';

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

  test('fits every playing size', async ({ page }, info) => {
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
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

    /*
     * His ears never run up behind the keys over the stage: the stage says
     * where the top of him is framed, and it is 12 px clear of the key row.
     */
    const hero = page.getByTestId('hero-preview');
    await expect(hero).toHaveAttribute('data-ready', 'true', { timeout: 90_000 });
    const heroBox = await hero.boundingBox();
    const headTop = (heroBox?.y ?? 0) + Number(await hero.getAttribute('data-top'));
    for (const id of ['create-back', 'create-undo', 'create-randomise'] as const) {
      const key = await page.getByTestId(id).boundingBox();
      expect(key, `${id} has no box`).not.toBeNull();
      if (!key) continue;
      expect(headTop, `his head is under ${id}`).toBeGreaterThanOrEqual(key.y + key.height + 12);
    }

    /*
     * Nobody moves in nameless. From any step the gold key, pressed with no
     * name, opens Name with the field marked and stays on this screen.
     */
    const tabs = page.getByTestId('create-steps').getByRole('tab');
    /* Opening a step never moves the screen: every box above the keys stays at 0,0. */
    const still = async (when: string): Promise<void> => {
      for (const id of ['start-button', 'hero-preview'] as const) {
        expect(await scrolledAbove(page, id), `scrolled ${when}, above ${id}`).toEqual([]);
      }
    };
    await still('on opening');
    const steps = (await tabs.count()) > 0 ? ['Who', 'Vibe', 'Name'] : ['all'];
    for (const step of steps) {
      if (step !== 'all') await tabs.filter({ hasText: step }).click();
      await page.getByTestId('start-button').click();
      await expect(
        page.getByTestId('create-screen'),
        `moved in nameless from ${step}`,
      ).toBeVisible();
      await expect(page.getByTestId('name-field'), `Name not opened from ${step}`).toBeVisible();
      await expect(page.getByTestId('name-field')).toHaveAttribute('aria-invalid', 'true');
      await expect(page.getByTestId('create-screen').getByRole('alert')).toBeVisible();
      await still(`after Move in from ${step}`);
    }
    // Arrow keys walk the steps, and focus moved in code scrolls nothing.
    if ((await tabs.count()) > 0) {
      await tabs.first().focus();
      for (let press = 0; press < 3; press += 1) {
        await page.keyboard.press('ArrowRight');
        await still(`after arrow ${String(press + 1)}`);
      }
    }

    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
    info.annotations.push({ type: 'frame', description: size });
  });

  test('shows each raccoon live as he is picked', async ({ page }) => {
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    test.skip(view.width !== 390, 'One size is enough to prove the stage re-seats.');

    const errors = await openCreate(page);
    const hero = page.getByTestId('hero-preview');
    await expect(hero).toHaveAttribute('data-ready', 'true', { timeout: 90_000 });
    /*
     * Five in a row on a stage that is already up. Each one is measured and
     * seated afresh: the stage marks itself ready and his portrait steps aside.
     */
    for (const id of ['freeloader', 'billpayer', 'cryptodegen', 'nightowl', 'boss'] as const) {
      await page.getByTestId(`pedestal-${id}`).scrollIntoViewIfNeeded();
      await page.getByTestId(`pedestal-${id}`).click();
      await expect(page.getByTestId(`pedestal-${id}`)).toHaveAttribute('aria-pressed', 'true');
      await expect(hero, `${id} never came up live`).toHaveAttribute('data-ready', 'true', {
        timeout: 30_000,
      });
      await expect(hero.locator('img'), `${id}'s portrait stayed up`).toHaveCount(0);
      await expect(hero.locator('canvas')).toBeVisible();
    }
    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
  });

  test('casts the raccoon the rows are set to', async ({ page }, info) => {
    const view = page.viewportSize();
    if (!view) throw new Error('This spec needs a fixed viewport.');
    test.skip(view.width !== 844, 'One size is enough to prove the controls work.');
    mkdirSync(OUT, { recursive: true });

    const errors = await openCreate(page);

    // The dice hands back a different name every time it is pressed.
    await page.getByRole('tab', { name: 'Name' }).click();
    const field = page.getByTestId('create-screen').locator('input').first();
    const before = await field.inputValue();
    await page.getByTestId('roll-name').click();
    await expect(field).not.toHaveValue(before);

    // A raccoon tap re-casts the hero, and the key it came from stays ringed.
    await page.getByRole('tab', { name: 'Who' }).click();
    const tiles = page.getByTestId('cast-strip').locator('[aria-pressed]');
    const count = await tiles.count();
    expect(count, 'the cast row has no raccoons to pick').toBeGreaterThan(8);
    await page.getByTestId('pedestal-freeloader').click();
    await expect(page.getByTestId('pedestal-freeloader')).toHaveAttribute('aria-pressed', 'true');
    // The gold key is never dead: with no name it opens Name and says why.
    await page.getByRole('tab', { name: 'Name' }).click();
    await field.fill('');
    await page.getByRole('tab', { name: 'Vibe' }).click();
    await page.getByTestId('start-button').click();
    await expect(page.getByTestId('name-field')).toBeVisible();
    await expect(page.getByTestId('create-screen').getByRole('alert')).toBeVisible();
    await page.getByTestId('roll-name').click();
    // The new raccoon loads and is seated.
    await page.waitForTimeout(10_000);
    await page.screenshot({ path: `${OUT}/create-dressed.png` });

    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
    info.annotations.push({ type: 'tiles', description: String(count) });
  });
});
