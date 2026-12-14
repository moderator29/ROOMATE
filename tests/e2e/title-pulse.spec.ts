/**
 * The title, for a player who has already been in the flat.
 *
 * Once a flat has been stepped, the title carries one more line: the flat's
 * pulse, how many are in and what time it is there. The sideways layout was
 * written to put that line under the raccoon, in the right half, but the
 * wrapper that was meant to be placed there is `display: contents`, which
 * makes no box and so takes no grid placement. The pulse fell into the left
 * column as a fifth row, and at 844x390 the wordmark went off the top of the
 * screen and Settings and Leaderboard off the bottom.
 *
 * `shell-fit.spec.ts` measures the title only as a first-time player sees
 * it, with no flat behind it and so no pulse. This measures the other case:
 * walk into the flat, come back out to the title, and every control and the
 * wordmark are inside the glass with the screen not scrolling.
 */

import { test, expect, type Page } from '@playwright/test';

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

test.describe('the title with the flat behind it', () => {
  test.setTimeout(240_000);

  for (const size of SIZES) {
    test(`fits ${String(size.width)}x${String(size.height)} with the pulse on it`, async ({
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
      await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 30_000 });
      await expect(page.getByTestId('flat-pulse')).toBeVisible({ timeout: 30_000 });
      /* The entrances drop in from above; let them land before measuring. */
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
      await inside('[data-testid="title-screen"] svg[role="img"]');
      await inside('[data-testid="flat-pulse"]');
      await inside('[data-testid="play-button"]');
      await inside('[data-testid="create-button"]');
      await inside('[data-testid="title-screen"] button:has-text("Settings")');
      await inside('[data-testid="title-screen"] button:has-text("Leaderboard")');

      await page.screenshot({
        path: `docs/screens/title/title-pulse-${String(size.width)}x${String(size.height)}.png`,
      });
    });
  }
});
