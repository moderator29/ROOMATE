/**
 * The finish of the public site, on every page and at every width people
 * arrive with: nothing is wider than the screen, nothing is too small to
 * read or to press, nothing asks for the phone to be turned, the keyboard
 * can see where it is, and the rota's figures are the game's.
 */

import { expect, test, type Page } from '@playwright/test';

/* This file sets its own sizes, so one project is enough. */
test.beforeEach(({ page: _page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one project covers every width');
});

const SIZES = [
  [360, 740],
  [390, 844],
  [844, 390],
  [820, 1180],
  [1180, 820],
  [1440, 900],
] as const;

const PAGES = ['/guide', '/faq', '/collections', '/rules', '/privacy', '/terms'] as const;

/** Smallest text and smallest key the site allows, in CSS pixels. */
const MIN_TEXT = 14;
const MIN_TARGET = 44;

async function listen(page: Page): Promise<string[]> {
  const said: string[] = [];
  page.on('pageerror', (error) => said.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') said.push(message.text());
  });
  await page.clock.setFixedTime(new Date(2026, 11, 22, 8, 0));
  return said;
}

async function openLanding(page: Page): Promise<void> {
  await page.goto('/');
  await page.locator('#s-final').waitFor({ state: 'attached', timeout: 60_000 });
}

/** Visible text set smaller than the floor, as `tag size text`. */
async function smallText(page: Page, floor: number): Promise<string[]> {
  return page.evaluate((floor) => {
    const found = new Set<string>();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const text = (node.textContent ?? '').trim();
      const parent = node.parentElement;
      if (text === '' || parent === null) continue;
      if (parent.closest('.site-visually-hidden, [aria-hidden="true"], script, style') !== null)
        continue;
      if (!parent.checkVisibility({ visibilityProperty: true })) continue;
      const size = Number.parseFloat(getComputedStyle(parent).fontSize);
      /* Set at nothing, it is a name for a screen reader, not text to read. */
      if (size > 0 && size < floor - 0.01)
        found.add(`${parent.tagName} ${String(size)} ${text.slice(0, 40)}`);
    }
    return [...found];
  }, floor);
}

/** Keys and stand-alone links smaller than the floor either way. */
async function smallTargets(page: Page, floor: number): Promise<string[]> {
  return page.evaluate((floor) => {
    const found: string[] = [];
    for (const node of document.querySelectorAll('button, a[href], input, summary')) {
      if (!(node instanceof HTMLElement)) continue;
      if (!node.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      /* A link inside a sentence is as tall as its line, as everywhere. */
      if (node.tagName === 'A' && getComputedStyle(node).display === 'inline') continue;
      const box = node.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) continue;
      if (box.width < floor - 0.5 || box.height < floor - 0.5)
        found.push(
          `${node.tagName} ${String(Math.round(box.width))}x${String(Math.round(box.height))} ${(node.getAttribute('aria-label') ?? node.textContent).slice(0, 40)}`,
        );
    }
    return found;
  }, floor);
}

for (const path of PAGES) {
  test(`${path} fits every width, reads and presses`, async ({ page }) => {
    test.setTimeout(120_000);
    const said = await listen(page);
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible({ timeout: 30_000 });
      const size = `${String(width)}x${String(height)}`;
      expect
        .soft(await page.evaluate(() => document.documentElement.scrollWidth), `${size} width`)
        .toBe(width);
      expect.soft(await smallText(page, MIN_TEXT), `${size} small text`).toEqual([]);
      expect.soft(await smallTargets(page, MIN_TARGET), `${size} small keys`).toEqual([]);
      const words = await page.locator('body').innerText();
      expect
        .soft(words, `${size} asks for a turn`)
        .not.toMatch(/turn (?:your|the) (?:phone|device)|rotate/i);
      expect.soft(words, `${size} filler`).not.toMatch(/coming soon|lorem ipsum/i);
    }
    expect(said).toEqual([]);
  });
}

for (const [width, height] of [SIZES[1], SIZES[5]] as const) {
  test(`the landing reads and presses at ${String(width)}x${String(height)}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height });
    await listen(page);
    await openLanding(page);
    expect.soft(await smallText(page, MIN_TEXT)).toEqual([]);
    expect.soft(await smallTargets(page, MIN_TARGET)).toEqual([]);
    const words = await page.locator('body').innerText();
    expect.soft(words).not.toMatch(/turn (?:your|the) (?:phone|device)|rotate/i);
    expect.soft(words).not.toMatch(/coming soon|lorem ipsum/i);
  });
}

test('the keyboard can always see where it is', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await listen(page);
  await openLanding(page);
  const unseen: string[] = [];
  const reached = new Set<string>();
  for (let press = 0; press < 60; press += 1) {
    await page.keyboard.press('Tab');
    const at = await page.evaluate(() => {
      const node = document.activeElement;
      if (!(node instanceof HTMLElement) || node === document.body) return null;
      const style = getComputedStyle(node);
      const box = node.getBoundingClientRect();
      return {
        name: `${node.tagName} ${(node.getAttribute('aria-label') ?? node.textContent).slice(0, 40)}`,
        ring: style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) >= 2,
        onScreen: box.bottom > 0 && box.top < window.innerHeight && box.width > 0,
      };
    });
    if (at === null) continue;
    reached.add(at.name);
    if (!at.ring || !at.onScreen)
      unseen.push(`${at.name} ring:${String(at.ring)} on:${String(at.onScreen)}`);
  }
  expect(reached.size).toBeGreaterThan(20);
  expect(unseen).toEqual([]);
});

test('the rota shows the figures the game uses', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  const said = await listen(page);
  await openLanding(page);
  const rota = page.locator('#s-day');
  await rota.scrollIntoViewIfNeeded();
  await expect(rota.getByRole('heading', { level: 2 })).toHaveText(/A day, in theory\./);
  const hours = rota.getByRole('listitem');
  await expect(hours).toHaveCount(6);
  await expect(hours.first()).toContainText('07:00');
  await expect(hours.last()).toContainText('23:00');
  await expect(rota).toContainText('Rent is 1200 coins every 7 days. Late costs 180 more.');
  expect(said).toEqual([]);
});

test('the places lead with a real photograph, and an unphotographed one says so', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await listen(page);
  await openLanding(page);
  const places = page.locator('#s-world ol[aria-label="Places in the city"] > li');
  await places.first().scrollIntoViewIfNeeded();
  await expect(places.first()).toContainText('Fairlight Square');
  await expect(places.first().locator('img')).toHaveCount(1);
  await expect(places.last()).toContainText('No photograph yet.');
  const frame = await places.last().locator('div').first().boundingBox();
  expect(frame?.height ?? 0).toBeGreaterThan(300);
});
