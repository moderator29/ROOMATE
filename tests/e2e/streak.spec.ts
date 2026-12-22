/**
 * The streak chip on the status edge (IDENTITY.md §7), from the last answer
 * the account server sent (stored as `roomate.streak.v1`). Without an
 * account server in this build the chip says it is not synced, and nothing
 * is paid: the milestone card appears only for an answer with a ledger id,
 * which `state/dailyStreak.test.ts` and `tools/db/streaks.test.sql` prove.
 */

import { test, expect, type Page } from '@playwright/test';
import { answerAnyBeat } from './helpers/comedy.ts';
import { jpegShot } from './helpers/jpegShot.ts';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

const OUT = 'docs/screens/streak';

/** The database's day for the browser's clock, as `deviceDay` counts it. */
const TODAY_SCRIPT = `Math.floor((Date.now() / 60000 - new Date().getTimezoneOffset()) / 1440)`;

/*
 * The flat has to load and draw before the chip can be read, and on a
 * software-rendered machine shared with other jobs that alone took most of
 * the default 30 seconds (53 seconds seen, 15 December).
 */
test.describe.configure({ timeout: 160_000 });

async function openWith(page: Page, back: number, current: number): Promise<void> {
  await page.addInitScript(`
    window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});
    window.localStorage.setItem('roomate.streak.v1', JSON.stringify({
      current: ${String(current)}, best: 12, lastDay: ${TODAY_SCRIPT} - ${String(back)}, restWeek: -1,
    }));
  `);
  await page.goto('/#play');
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 30_000 });
  /* The opening beat puts the chip away until it is answered. */
  await answerAnyBeat(page, 40_000);
}

/** The top row carries the chip; held upright it is in the "How you are" card. */
async function showStreak(page: Page): Promise<void> {
  const view = page.viewportSize();
  if (view !== null && view.height > view.width) {
    await page.getByTestId('hud-status-toggle').click();
  }
}

test('the chip shows the kept count, and steps aside for the phone', async ({ page }) => {
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  const size = `${String(view.width)}x${String(view.height)}`;
  await openWith(page, 0, 7);
  await showStreak(page);

  const chip = page.getByTestId('streak-chip');
  await expect(chip).toBeVisible();
  await expect(chip).toHaveAttribute('data-count', '7');
  await expect(chip).toHaveAttribute('data-kept', 'yes');
  await expect(chip).toHaveAccessibleName(/Not synced yet/);
  const box = await chip.boundingBox();
  expect(box?.height).toBeLessThanOrEqual(36);
  await jpegShot(page, `${OUT}/hud-${size}.jpg`);
  if (view.height > view.width) {
    await page.getByTestId('hud-status-toggle').click();
    await expect(chip).toHaveCount(0);
    return;
  }
  const corner = await page.getByTestId('hud-corner').boundingBox();
  if (corner !== null) {
    await page.screenshot({
      path: `${OUT}/chip-${size}.jpg`,
      quality: 90,
      clip: {
        x: corner.x - 8,
        y: corner.y - 8,
        width: corner.width + 16,
        height: corner.height + 16,
      },
    });
  }

  await page.getByTestId('phone-key').click();
  await expect(page.getByTestId('phone')).toBeVisible();
  await expect(chip).toHaveCount(0);
});

test('a streak that can no longer be carried shows zero, never red', async ({ page }) => {
  await openWith(page, 3, 9);
  await showStreak(page);
  const chip = page.getByTestId('streak-chip');
  await expect(chip).toHaveAttribute('data-count', '0');
  const colour = await chip.evaluate((node) => getComputedStyle(node).color);
  const [r = 0, g = 0, b = 0] = (colour.match(/\d+/g) ?? []).map(Number);
  expect(r - Math.min(g, b)).toBeLessThan(40);
});
