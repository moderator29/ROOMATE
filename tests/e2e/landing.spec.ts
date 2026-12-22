/**
 * The landing, at the widths people arrive with: nothing is wider than the
 * screen, nothing rests under the dock, the gold key can be read, the day
 * can be driven from the keyboard, and Play opens the game.
 */

import { expect, test, type Page } from '@playwright/test';

/* This file sets its own sizes, so one project is enough. */
test.beforeEach(({ page: _page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one project covers every width');
});

const SIZES = [
  [360, 740],
  [390, 844],
  [820, 1180],
  [844, 390],
  [1180, 820],
  [1440, 900],
  [1920, 1080],
] as const;

async function open(page: Page): Promise<string[]> {
  const said: string[] = [];
  page.on('pageerror', (error) => said.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') said.push(message.text());
  });
  /* The hero greets by the visitor's hour: these visitors all come at breakfast. */
  await page.clock.setFixedTime(new Date(2026, 11, 22, 8, 0));
  await page.goto('/');
  await page.locator('#s-final').waitFor({ state: 'attached', timeout: 60_000 });
  return said;
}

/** Text, keys and fields whose box is inside the dock's right now. */
async function underDock(page: Page, id: string): Promise<string[]> {
  return page.evaluate((id) => {
    const dock = document.querySelector('[data-testid="site-dock"]');
    if (dock === null) return ['no dock'];
    const bar = dock.getBoundingClientRect();
    const own = document.querySelectorAll(
      ['p', 'button', 'a', 'input', 'h2', 'h3'].map((tag) => `#${id} ${tag}`).join(),
    );
    return [...own]
      .filter((node) => {
        const box = node.getBoundingClientRect();
        return (
          node.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
          box.width > 1 &&
          box.bottom > bar.top + 1 &&
          box.top < bar.bottom &&
          box.right > bar.left &&
          box.left < bar.right
        );
      })
      .map((node) => `${node.tagName} ${node.textContent.slice(0, 40)}`);
  }, id);
}

for (const [width, height] of SIZES) {
  test(`fits ${String(width)}x${String(height)} and stays clear of the dock`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height });
    const said = await open(page);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide).toBe(width);

    /* Each one-screen scene as it is arrived at, and the foot of every section. */
    const ids = await page
      .locator('main > section')
      .evaluateAll((all) =>
        all.map((one) => ({ id: one.id, scene: one.querySelector('[data-scene]') !== null })),
      );
    expect(ids.length).toBeGreaterThanOrEqual(11);
    for (const { id, scene } of ids) {
      for (const at of scene ? ['start', 'end'] : ['end']) {
        await page.evaluate(
          ([id, at]) => {
            const section = document.getElementById(id ?? '');
            if (section === null) return;
            const box = section.getBoundingClientRect();
            const top = box.top + window.scrollY;
            const end = Math.max(top, top + box.height - window.innerHeight);
            window.scrollTo({ top: at === 'start' ? top : end, behavior: 'instant' });
          },
          [id, at],
        );
        /* The dock takes one calm transition to grow or shrink. */
        await page.waitForTimeout(700);
        expect.soft(await underDock(page, id), `${id} ${at}`).toEqual([]);
      }
    }
    expect(said).toEqual([]);
  });
}

test('the gold key reads at 4.5 to 1 or better', async ({ page }) => {
  await open(page);
  const ratio = await page.getByTestId('site-hero-play').evaluate((key) => {
    const light = (css: string): number => {
      const [r = 0, g = 0, b = 0] = (css.match(/[\d.]+/g) ?? []).map((part) => {
        const c = Number(part) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const style = getComputedStyle(key);
    const [a, b] = [light(style.color), light(style.backgroundColor)];
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });
  expect(ratio).toBeGreaterThan(4.5);
});

test('there is never more than one gold Play on the screen', async ({ page }) => {
  await open(page);
  const gold = page.locator('a[href^="/play#"]');
  const seen = async (): Promise<number> => {
    /* The dock's key takes one calm transition to come and go. */
    await page.waitForTimeout(900);
    return gold.evaluateAll(
      (keys) =>
        keys.filter((key) => {
          const box = key.getBoundingClientRect();
          const on = box.width > 0 && box.bottom > 0 && box.top < window.innerHeight;
          /* `--site-gold`, whatever the key says on it. */
          const slab = getComputedStyle(key).backgroundColor;
          return (
            on &&
            slab === 'rgb(255, 192, 46)' &&
            key.closest('[inert]') === null &&
            key.checkVisibility({ opacityProperty: true, visibilityProperty: true })
          );
        }).length,
    );
  };
  expect(await seen()).toBe(1);
  for (const id of ['s-day', 's-world', 's-news']) {
    await page.locator(`#${id}`).evaluate((node) => {
      node.scrollIntoView({ behavior: 'instant' });
    });
    expect(await seen(), id).toBe(1);
  }
  /* The last door, open: its own key is up and the dock's has gone. */
  await page.locator('#s-final [data-scene]').evaluate((node) => {
    const run = node.parentElement ?? node;
    const box = run.getBoundingClientRect();
    window.scrollTo({ top: box.bottom + window.scrollY - window.innerHeight, behavior: 'instant' });
  });
  expect(await seen()).toBe(1);
});

test('the day can be driven from the keyboard', async ({ page }) => {
  await open(page);
  const dial = page.getByTestId('site-dial');
  await dial.focus();
  await page.keyboard.press('ArrowRight');
  await expect(dial).toHaveAttribute('aria-valuetext', /07:30, The flat/);
  await page.keyboard.press('ArrowLeft');
  await expect(dial).toHaveAttribute('aria-valuetext', /07:00, Good morning/);
  await page.keyboard.press('End');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(5_000);
  await expect(dial).toHaveAttribute('aria-valuetext', /07:00, Move in/);
});

test('a touch unfolds the day on a tablet, and the next one uses it', async ({ browser }) => {
  const tablet = await browser.newContext({
    viewport: { width: 1180, height: 820 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await tablet.newPage();
  await open(page);
  const dock = page.getByTestId('site-dock');
  const folded = (): Promise<boolean> =>
    dock.evaluate((node) => /0px 0px 0px [1-9]/.test(getComputedStyle(node).clipPath));
  await expect.poll(folded).toBe(true);
  await page.getByTestId('site-dock-menu').tap();
  await expect.poll(folded).toBe(false);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByTestId('site-dock-menu').tap();
  await expect(page.getByRole('dialog')).toBeVisible();
  await tablet.close();
});

test('the fridge opens, the pot goes, and the fridge shuts', async ({ page }) => {
  const said = await open(page);
  const key = page.getByTestId('site-fridge');
  const inside = page.getByRole('group', { name: 'Inside the fridge' });
  await expect(key).toHaveAccessibleName('Open the fridge');
  await key.focus();
  await page.keyboard.press('Enter');
  await expect(inside.getByText('Yours')).toBeVisible();
  /* The label is left to be read before anybody takes the pot. */
  await expect(inside.getByText('It was like this when I got here.')).toBeVisible({
    timeout: 15_000,
  });
  await expect(inside.getByText('Yours')).toHaveCount(0);
  await expect(key).toHaveAccessibleName('Close the fridge');
  await key.click();
  await expect(key).toHaveAttribute('aria-expanded', 'false');
  /* What was taken stays taken. */
  await key.click();
  await expect(inside.getByText('Yours')).toHaveCount(0);
  expect(said).toEqual([]);
});

test('with less motion the whole rota is there, crossed out and noted', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const notes = page.locator('#s-day li > p:last-child');
  await expect(notes).toHaveCount(6);
  for (const note of await notes.all()) await expect(note).toHaveCSS('opacity', '1');
});

test('Play opens the game', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  await page.getByTestId('site-hero-play').click();
  await expect(page.getByTestId('site-curtain')).toBeVisible();
  await expect(page).toHaveURL(/\/play/, { timeout: 90_000 });
  await expect(page.getByTestId('site-hero')).toHaveCount(0);
});
