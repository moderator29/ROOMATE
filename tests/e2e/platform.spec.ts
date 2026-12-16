/**
 * The platform contract in `CLAUDE.md` section 3, measured rather than
 * assumed.
 *
 * Every line in here was a sentence in section 3 that nothing was checking:
 * the page must not scroll or bounce, a double tap must not zoom, text must
 * not select, the manifest and its icons must really be served so the game
 * can be installed, the renderer must cap the pixel ratio at 2 and stop
 * drawing while the tab is hidden, and a phone held upright must be asked to
 * turn.
 *
 * It runs at all five sizes in the config, so the landscape sizes prove the
 * rotate card stays away and the upright size proves it arrives.
 *
 * What this spec cannot prove, and does not pretend to:
 *
 *   - **Frame rate.** There is no GPU here. Nothing in this file reads one.
 *   - **The quality ladder dropping under load.** It needs a real frame rate
 *     to sag. The cap and the pause are checked; the drop is not.
 *   - **Safe-area insets.** Chromium has no notch to emulate, so every
 *     `env(safe-area-inset-*)` resolves to 0. The tokens are checked to
 *     resolve to a length, which is all a browser without a notch can say.
 */

import { test, expect, type Page } from '@playwright/test';
import { throughTheDoor } from './helpers/frontDoor.ts';

const OUT = 'docs/screens/platform';

/** A player who has been here before, so the flat opens straight away. */
const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

async function seed(page: Page): Promise<void> {
  const json = JSON.stringify(PROFILE);
  await page.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${json})`);
}

/**
 * Read one number out of the debug perf record.
 *
 * `page.evaluate` is given a source string here, as everywhere in this
 * repository's specs, so it comes back as `unknown` and is narrowed once
 * rather than cast at every call site.
 */
async function perfNumber(page: Page, field: string): Promise<number> {
  const value: unknown = await page.evaluate(`window.__roomatePerf.${field}`);
  if (typeof value !== 'number') throw new Error(`__roomatePerf.${field} is not a number`);
  return value;
}

function sizeOf(page: Page): { label: string; width: number; height: number } {
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  return { label: `${viewport.width}x${viewport.height}`, ...viewport };
}

const upright = (page: Page): boolean => {
  const { width, height } = sizeOf(page);
  return height > width;
};

test.describe('the page itself', () => {
  test.setTimeout(120_000);

  test('is sized for a phone, cannot be zoomed and covers the notch', async ({ page }) => {
    /* The game, not the website: the website lets a reader zoom on purpose. */
    await page.goto('/play');
    const content = await page
      .locator('meta[name="viewport"]')
      .getAttribute('content', { timeout: 10_000 });
    expect(content).toContain('width=device-width');
    // A double tap must not zoom, and a pinch must not either: section 3.
    expect(content).toContain('user-scalable=no');
    expect(content).toContain('maximum-scale=1');
    // Without this the page stops at the notch instead of going under it,
    // and the safe-area insets all read 0 on a device that has one.
    expect(content).toContain('viewport-fit=cover');
  });

  test('says it can be installed, in both spellings', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveAttribute(
      'content',
      'yes',
    );
    await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute(
      'content',
      'yes',
    );
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
      'href',
      '/manifest.webmanifest',
    );
  });

  test('never scrolls, never selects and never double-tap zooms', async ({ page }) => {
    await seed(page);
    await page.goto('/#play');
    await expect(page.getByTestId('hud')).toBeVisible({ timeout: 30_000 });

    const facts = await page.evaluate(`
      (() => {
        const html = getComputedStyle(document.documentElement);
        const body = getComputedStyle(document.body);
        const canvas = document.querySelector('canvas');
        return {
          htmlOverflow: html.overflowY,
          bodyOverflow: body.overflowY,
          overscroll: html.overscrollBehaviorY,
          touchAction: body.touchAction,
          select: body.userSelect || body.webkitUserSelect,
          canvasTouchAction: canvas ? getComputedStyle(canvas).touchAction : 'none',
          scrollable:
            document.documentElement.scrollHeight - document.documentElement.clientHeight,
          wide: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          safeLeft: html.getPropertyValue('--safe-left').trim(),
          safeRight: html.getPropertyValue('--safe-right').trim(),
        };
      })()
    `);

    expect(facts).toMatchObject({
      htmlOverflow: 'hidden',
      bodyOverflow: 'hidden',
      // No rubber band at the end of a drag, on any edge.
      overscroll: 'none',
      // `manipulation` is what turns the double-tap zoom off while leaving
      // taps and drags alone.
      touchAction: 'manipulation',
      select: 'none',
      // The canvas takes every gesture itself: the camera pinch is ours.
      canvasTouchAction: 'none',
      scrollable: 0,
      wide: 0,
    });
    // A notch cannot be emulated in Chromium, so these are 0 here. What is
    // worth checking is that they resolve to a length at all: a typo in the
    // token leaves an empty string and every calc() using it collapses.
    expect(facts).toMatchObject({ safeLeft: '0px', safeRight: '0px' });
  });
});

test.describe('installable', () => {
  test('the manifest asks for a full-screen landscape game', async ({ request }) => {
    const response = await request.get('/manifest.webmanifest');
    expect(response.status()).toBe(200);
    const manifest: unknown = await response.json();
    expect(manifest).toMatchObject({
      name: 'ROOMATE: Life in the Trenches',
      short_name: 'ROOMATE',
      display: 'standalone',
      orientation: 'landscape',
      start_url: '/',
      scope: '/',
    });
  });

  test('every icon the manifest names is really served', async ({ request }) => {
    const response = await request.get('/manifest.webmanifest');
    const manifest = (await response.json()) as { icons: { src: string; sizes: string }[] };
    // Chrome installs nothing without a 192 and a 512, and Android draws a
    // square icon unless a maskable one is offered.
    const sizes = manifest.icons.map((icon) => icon.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
    expect(manifest.icons.some((icon) => icon.src.includes('maskable'))).toBe(true);

    for (const icon of manifest.icons) {
      const file = await request.get(icon.src);
      expect(file.status(), `${icon.src} is in the manifest and not on the server`).toBe(200);
      // Icons are the one thing in a manifest that is measured in bytes a
      // phone downloads before the game starts. Section 3's budget is the
      // whole first load; no single icon has any business being large.
      const body = await file.body();
      expect(body.byteLength, `${icon.src} is ${String(body.byteLength)} bytes`).toBeLessThan(
        64 * 1024,
      );
    }
  });

  test('the service worker is served and handles fetches', async ({ request }) => {
    // Chrome on Android offers no install prompt without a worker that has
    // a fetch handler. It is registered only in a production build, so what
    // is checked here is that the file itself ships and is the right shape.
    const response = await request.get('/sw.js');
    expect(response.status()).toBe(200);
    const source = await response.text();
    expect(source).toContain("addEventListener('fetch'");
    expect(source).toContain("addEventListener('install'");
  });
});

test.describe('the renderer', () => {
  test.setTimeout(120_000);

  test('caps the pixel ratio at 2 and stops while the tab is hidden', async ({ browser }) => {
    // A phone that reports 3 is the case the cap exists for, and it cannot
    // be set on the shared context, so this test brings its own.
    const context = await browser.newContext({
      deviceScaleFactor: 3,
      viewport: { width: 844, height: 390 },
    });
    const page = await context.newPage();
    try {
      await seed(page);
      await page.goto('/?debug=1#play');
      await expect(page.getByTestId('hud')).toBeVisible({ timeout: 30_000 });
      await page.waitForFunction('window.__roomatePerf !== undefined', null, { timeout: 20_000 });

      expect(await perfNumber(page, 'deviceDpr')).toBe(3);
      expect(await perfNumber(page, 'dpr')).toBeLessThanOrEqual(2);

      // Hiding a tab for real is the browser's business and not scriptable,
      // so the page is told it is hidden the same way the browser would and
      // the frame counter is watched. This proves our handler, which is the
      // part of it we wrote.
      await page.evaluate(`
        (() => {
          Object.defineProperty(document, 'visibilityState', {
            configurable: true,
            get: () => 'hidden',
          });
          document.dispatchEvent(new Event('visibilitychange'));
        })()
      `);
      await page.waitForTimeout(400);
      expect(await page.evaluate(`window.__roomatePerf.paused`)).toBe(true);
      const stopped = await perfNumber(page, 'frames');
      await page.waitForTimeout(700);
      expect(await perfNumber(page, 'frames')).toBe(stopped);

      await page.evaluate(`
        (() => {
          Object.defineProperty(document, 'visibilityState', {
            configurable: true,
            get: () => 'visible',
          });
          document.dispatchEvent(new Event('visibilitychange'));
        })()
      `);
      await page.waitForTimeout(700);
      expect(await page.evaluate(`window.__roomatePerf.paused`)).toBe(false);
      expect(await perfNumber(page, 'frames')).toBeGreaterThan(stopped);
    } finally {
      await page.close();
      await context.close();
    }
  });
});

test.describe('sound', () => {
  test.setTimeout(120_000);

  test('starts on the first tap and not before it', async ({ page }) => {
    // An iPhone drops every sound until an audio context is started inside
    // a real gesture. Chromium is not an iPhone, so what is proved here is
    // our half of it: nothing is unlocked before the tap, and the tap that
    // starts the game is the one that unlocks it.
    //
    // `audioIsUnlocked()` reads the AudioContext's own `state`, not a flag.
    // That matters: an earlier version of it returned true whenever there was
    // no context at all, which is precisely the state this test runs in, so
    // it passed while the unlock did nothing. If no context exists by the
    // time this asserts, it now reads false.
    test.skip(upright(page), 'The rotate card is over the title screen on an upright phone.');
    await seed(page);
    await page.goto('/?debug=1#title');
    await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 30_000 });
    await page.waitForFunction('window.__roomateAudioUnlocked !== undefined', null, {
      timeout: 20_000,
    });
    expect(await page.evaluate('window.__roomateAudioUnlocked()')).toBe(false);

    // `click` rather than `tap`: the tablet and desktop profiles have no
    // touch, and a click is the same gesture as far as the audio context is
    // concerned.
    await throughTheDoor(page);
    await page.getByTestId('play-button').click();
    await expect
      .poll(async () => page.evaluate('window.__roomateAudioUnlocked()'), { timeout: 10_000 })
      .toBe(true);
  });
});

test.describe('held the wrong way', () => {
  test.setTimeout(120_000);

  test('the rotate card is on an upright phone and nowhere else', async ({ page }, testInfo) => {
    const { label } = sizeOf(page);
    testInfo.annotations.push({ type: 'size', description: label });
    await seed(page);
    await page.goto('/#play');

    const card = page.getByTestId('rotate-card');
    if (upright(page)) {
      await expect(card).toBeVisible({ timeout: 20_000 });
      // Not a dead end: the way to play upright is on the card itself.
      await expect(page.getByTestId('play-upright')).toBeVisible();
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${OUT}/rotate-${label}.png` });

      // And it goes the moment the phone turns, with nothing to dismiss.
      await page.setViewportSize({ width: 844, height: 390 });
      await expect(card).toBeHidden({ timeout: 10_000 });
    } else {
      await expect(page.getByTestId('hud')).toBeVisible({ timeout: 30_000 });
      await expect(card).toBeHidden();
    }
  });
});

test.describe('the playing sizes', () => {
  // Two screens with live raccoons on them, each waiting for its models.
  test.setTimeout(120_000);

  test('the game fills the screen with the controls on the edges', async ({ page }, testInfo) => {
    const { label, width, height } = sizeOf(page);
    testInfo.annotations.push({ type: 'size', description: label });
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));

    await seed(page);
    await page.goto('/#play');

    if (upright(page)) {
      // Not a playing size. The rotate card is the whole screen, and the
      // shot that proves it is taken above.
      await expect(page.getByTestId('rotate-card')).toBeVisible({ timeout: 20_000 });
      expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
      return;
    }

    await expect(page.getByTestId('hud')).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${OUT}/flat-${label}.png` });

    // The canvas is the whole screen, not a letterboxed panel inside it.
    const canvas = await page.evaluate(`
      (() => {
        const el = document.querySelector('canvas');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { width: r.width, height: r.height };
      })()
    `);
    expect(canvas).not.toBeNull();
    const frame = canvas as { width: number; height: number };
    expect(frame.width).toBeGreaterThanOrEqual(width - 1);
    expect(frame.height).toBeGreaterThanOrEqual(height - 1);

    await page.goto('/#title');
    await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/title-${label}.png` });

    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
  });
});
