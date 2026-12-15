/**
 * The front door, for a player who has already been in the flat.
 *
 * Once a flat has been stepped and saved, the front door carries more: the
 * Continue line with the day and the hour, and the household's two glance
 * cards. On a 390 px tall phone that is the most the screen ever holds.
 * This walks into the flat, comes back out to the front door, and checks
 * the wordmark, every key and both cards are inside the glass with nothing
 * scrolling.
 */

import { test, expect, type Page } from '@playwright/test';
import { throughTheDoor } from './helpers/frontDoor.ts';
import { jpegShot } from './helpers/jpegShot.ts';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  welcome: { done: [], skipped: true },
  coached: true,
});

const SIZES = [
  { width: 844, height: 390 },
  { width: 780, height: 360 },
  { width: 1180, height: 820 },
  { width: 1440, height: 900 },
] as const;

interface Box {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
}

async function box(page: Page, selector: string): Promise<Box> {
  const found = await page.locator(selector).first().boundingBox();
  if (found === null) throw new Error(`${selector} has no box`);
  return {
    top: found.y,
    bottom: found.y + found.height,
    left: found.x,
    right: found.x + found.width,
  };
}

test.describe('the front door with the flat behind it', () => {
  test.setTimeout(240_000);

  for (const size of SIZES) {
    test(`fits ${String(size.width)}x${String(size.height)} with the glance on it`, async ({
      page,
    }, testInfo) => {
      test.skip(testInfo.project.name !== 'phone', 'Sizes are set by the spec itself.');
      await page.setViewportSize(size);
      await page.addInitScript(
        `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});`,
      );

      await page.goto('/#play');
      await expect(page.getByTestId('hud')).toBeVisible({ timeout: 90_000 });
      await page.evaluate(() => {
        window.location.hash = '#title';
      });
      await throughTheDoor(page);
      await expect(page.getByTestId('front-line')).toContainText('Scrapper is home');
      /* The wordmark travels and the keys rise in; let them land before measuring. */
      await page.waitForTimeout(1_500);

      const screen = await page.getByTestId('title-screen').evaluate((el) => ({
        over: el.scrollHeight - el.clientHeight,
      }));
      expect(screen.over, 'the title scrolls').toBeLessThanOrEqual(1);

      const inside = async (selector: string): Promise<void> => {
        const b = await box(page, selector);
        expect(b.top, `${selector} top`).toBeGreaterThanOrEqual(-1);
        expect(b.bottom, `${selector} bottom`).toBeLessThanOrEqual(size.height + 1);
        expect(b.left, `${selector} left`).toBeGreaterThanOrEqual(-1);
        expect(b.right, `${selector} right`).toBeLessThanOrEqual(size.width + 1);
      };
      await inside('[data-testid="front-mark"] svg');
      await inside('[data-testid="play-button"]');
      await inside('[data-testid="create-button"]');
      await inside('[data-testid="front-map"]');
      await inside('[data-testid="front-settings"]');
      await inside('[data-testid="front-ranks"]');
      await inside('[data-testid="front-glance"]');

      await jpegShot(
        page,
        `docs/screens/welcome-v2/after/front-door-flat-${String(size.width)}x${String(size.height)}.jpg`,
      );
    });
  }
});
