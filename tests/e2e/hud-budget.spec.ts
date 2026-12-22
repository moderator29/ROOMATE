/**
 * How much of a phone held upright the interface may cover.
 *
 * The game is the picture. At 390x844 everything drawn over it covers at
 * most 35 percent of the screen in ordinary play, and 55 percent while a
 * choice sheet is up. Every box that paints something is laid on a 4 px
 * grid, so a word on a card counts once.
 *
 * The first measure runs through a brand-new player's first half minute,
 * when the coach, the objective and the roommates all want to be read.
 */

import { expect, test, type Page } from '@playwright/test';

const PLAY = 0.35;
const SHEET = 0.55;

/** Seconds of the flat's clock the first run is watched for. */
const WATCH_SECONDS = 30;

/** The loading cover is gone this long after the HUD is up, on this slow machine. */
const COVER_LIFTS_MS = 20_000;

function profile(done: readonly string[], skipped: boolean): string {
  return JSON.stringify({
    name: 'Scrapper',
    characterId: 'billpayer',
    created: true,
    coinsMinor: 25_000,
    settings: { stickSide: 'left', muted: true },
    welcome: { done, skipped },
    coached: skipped,
  });
}

async function open(page: Page, address: string, saved: string): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(saved)})`,
  );
  await page.goto(address);
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 90_000 });
  await expect(page.getByTestId('pause-button')).toBeVisible({ timeout: 90_000 });
  /* The loading cover is not the interface, so the count starts once it has
     lifted; it has to lift, or this would pass by never starting. */
  await expect(
    page.getByTestId('game-reveal'),
    `the loading cover has lifted ${String(COVER_LIFTS_MS / 1000)} seconds after the HUD is up`,
  ).toHaveCount(0, { timeout: COVER_LIFTS_MS });
}

interface Cover {
  readonly share: number;
  readonly biggest: string;
}

/** The share of the screen the interface paints, and the biggest pieces of it. */
function covered(page: Page): Promise<Cover> {
  return page.evaluate(() => {
    const CELL = 4;
    const cols = Math.ceil(innerWidth / CELL);
    const rows = Math.ceil(innerHeight / CELL);
    const grid = new Uint8Array(cols * rows);
    const pieces: { name: string; area: number }[] = [];
    for (const element of document.querySelectorAll<HTMLElement>('body *')) {
      if (element.tagName === 'CANVAS' || element.querySelector('canvas') !== null) continue;
      if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const style = getComputedStyle(element);
      const clear =
        style.backgroundColor === 'rgba(0, 0, 0, 0)' && style.backgroundImage === 'none';
      const words = [...element.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '',
      );
      if (clear && !words && element.tagName !== 'IMG') continue;
      /* Faded to nothing by a parent: not on screen. */
      let shown = 1;
      for (let up: Element | null = element; up !== null; up = up.parentElement) {
        shown *= Number(getComputedStyle(up).opacity);
      }
      if (shown < 0.05) continue;
      const box = element.getBoundingClientRect();
      /* A full-screen wash (the hour's tint, a vignette) is light, not a panel. */
      if (box.width >= innerWidth && box.height >= innerHeight) continue;
      const left = Math.max(0, Math.floor(box.left / CELL));
      const right = Math.min(cols, Math.ceil(box.right / CELL));
      const top = Math.max(0, Math.floor(box.top / CELL));
      const bottom = Math.min(rows, Math.ceil(box.bottom / CELL));
      if (right <= left || bottom <= top) continue;
      for (let y = top; y < bottom; y += 1) grid.fill(1, y * cols + left, y * cols + right);
      pieces.push({
        name: element.dataset['testid'] ?? element.className.toString().slice(0, 24),
        area: ((right - left) * (bottom - top)) / grid.length,
      });
    }
    pieces.sort((a, b) => b.area - a.area);
    return {
      share: grid.reduce((sum, cell) => sum + cell, 0) / grid.length,
      biggest: pieces
        .slice(0, 6)
        .map((piece) => `${piece.name} ${(piece.area * 100).toFixed(1)}%`)
        .join(', '),
    };
  });
}

/** Seconds a new flat has been played, off its own save (it opens at 14:00 on day one). */
function played(page: Page): Promise<number> {
  return page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('roomate.flat.v1') ?? 'null') as {
      clock?: { minuteOfDay: number };
    } | null;
    return saved?.clock === undefined ? 0 : (saved.clock.minuteOfDay - 14 * 60) * 1.5;
  });
}

test.describe('the interface leaves the game to be seen', () => {
  test.setTimeout(300_000);
  test.skip(({ viewport }) => viewport?.width !== 390, 'The budget is set at 390x844.');

  test("a new player's first half minute after the loading cover stays inside the budget, with no scene", async ({
    page,
  }, info) => {
    await open(
      page,
      '/#play',
      profile(['hello', 'account', 'character', 'world', 'household'], false),
    );
    const readings: string[] = [];
    let worst = 0;
    for (let at = 0; at < WATCH_SECONDS; at = await played(page)) {
      const now = await covered(page);
      worst = Math.max(worst, now.share);
      readings.push(`${at.toFixed(0)}s ${(now.share * 100).toFixed(1)}%: ${now.biggest}`);
      await expect(page.getByTestId('comedy-choice')).toHaveCount(0);
      await page.waitForTimeout(3000);
    }
    console.log(readings.join('\n'));
    info.annotations.push({ type: 'cover', description: readings.join('\n') });
    expect(readings.length, 'it was measured').toBeGreaterThan(3);
    expect(worst, readings.join('\n')).toBeLessThanOrEqual(PLAY);
  });

  test('a choice sheet leaves the scene it is about', async ({ page }, info) => {
    await open(page, '/?debug=1&comedy=midnight-thief#play', profile([], true));
    await expect(page.getByTestId('comedy-choice')).toBeVisible({ timeout: 120_000 });
    await page.waitForTimeout(1500);
    const now = await covered(page);
    const reading = `${(now.share * 100).toFixed(1)}%: ${now.biggest}`;
    console.log(reading);
    info.annotations.push({ type: 'cover', description: reading });
    expect(now.share, reading).toBeLessThanOrEqual(SHEET);
  });
});
