/**
 * A bit, on screen, at every playing size.
 *
 * The dev harness (`?comedy=<bit id>`, at `&pace=5` so a slow machine's
 * screenshot lands inside the beat it is meant to show) casts a real Wave 1 bit from the flat
 * and plays it through the real engine. This walks it: a line over a head,
 * the catch cam, the five-way choice on the right edge, the sheet leaving
 * on a pick, the consequence chips on the left and the Clip it offer, and
 * photographs each so the presentation is looked at, not assumed.
 */

import { test, expect, type Page } from '@playwright/test';
import { jpegShot } from './helpers/jpegShot.ts';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'freeloader',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

const OUT = 'docs/screens/comedy';

/** The bit walked: the player is cast as the culprit and answers it. */
const BIT = 'midnight-thief';

async function openBit(page: Page, bit: string): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});
     window.localStorage.removeItem('roomate.comedy.v1');`,
  );
  await page.goto(`/?comedy=${bit}&pace=5#play`);
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
}

function size(page: Page): string {
  const view = page.viewportSize();
  return view === null ? 'unknown' : `${String(view.width)}x${String(view.height)}`;
}

test.describe('comedy on screen', () => {
  test.setTimeout(480_000);

  test('a bit plays: catch, choice, line, chips and Clip it', async ({ page }) => {
    await openBit(page, BIT);
    const at = size(page);

    /* The catch lands with the owner's first line. */
    await expect(page.getByTestId('comedy-catch')).toBeVisible({ timeout: 180_000 });
    await jpegShot(page, `${OUT}/catch-${at}.jpg`);

    const sheet = page.getByTestId('comedy-choice');
    await expect(sheet).toBeVisible({ timeout: 30_000 });
    const answers = sheet.getByRole('button');
    /* Four answers and the key to the fifth. */
    await expect(answers).toHaveCount(5);
    await expect(page.getByTestId('comedy-answer-more')).toBeVisible();
    /* The HUD rests where it stands: dimmed, still there, and doing nothing. */
    await expect(page.getByTestId('hud-strip')).toHaveCount(1);
    const phone = page.getByTestId('phone-key');
    await expect(page.getByTestId('hud-hide')).toHaveCSS('opacity', '0.38');
    await phone.click({ force: true });
    await expect(page.getByTestId('phone')).toHaveCount(0);
    await expect(sheet).toBeVisible();
    for (const answer of await answers.all()) {
      const box = await answer.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
    /* The sheet keeps to an edge, the right one or the bottom one: the
       middle is the scene. */
    const sheetBox = await sheet.boundingBox();
    const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
    if (height > width) expect(sheetBox?.y ?? 0).toBeGreaterThan(height * 0.4);
    else expect((sheetBox?.x ?? 0) + (sheetBox?.width ?? 0) / 2).toBeGreaterThan(width / 2);
    await jpegShot(page, `${OUT}/choice-${at}.jpg`);

    await answers.first().click();
    await expect(sheet).toBeHidden();

    /* Owning it: the player's own line, in the stack over the stick side. */
    const line = page.getByTestId('speech-world').getByText('Sorry. I will replace it tomorrow.');
    await expect(line).toBeVisible({ timeout: 60_000 });
    await jpegShot(page, `${OUT}/line-${at}.jpg`);

    await expect(page.getByTestId('comedy-chips')).toBeVisible({ timeout: 60_000 });
    await jpegShot(page, `${OUT}/chips-${at}.jpg`);

    await expect(page.getByTestId('comedy-clip-it')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId('hud-strip')).toHaveCount(1);
    await jpegShot(page, `${OUT}/clip-it-${at}.jpg`);
  });
});
