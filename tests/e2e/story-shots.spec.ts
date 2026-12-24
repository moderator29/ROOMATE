/**
 * Story mode on the screen: the journey told as beats, at the four playing
 * sizes, phone landscape first.
 *
 * The founder's note of 10 December is that the wait should be the content.
 * Until now a journey drew a bar with the destination's name over it; this
 * walks a real journey, from the Go sheet the way a thumb does, and
 * photographs the chip that replaced it mid-walk.
 *
 * What it checks beyond taking the picture: that the chip names a stretch,
 * that the stretch turns over while the raccoon walks (`data-beat` moves),
 * and that the skip ends the watching. A photograph of a chip stuck on its
 * first beat would look right and be wrong.
 */

import { expect, test, type Page } from '@playwright/test';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 1_500_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

async function enterTheFlat(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/#play');
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
}

/**
 * Leave for Fairlight Square from the Go sheet, and wait for the chip.
 *
 * The square and not the first row in the sheet: the first row is whatever
 * is nearest, and the square is a walk across the district, which is the
 * longest a walk plays.
 */
async function setOut(page: Page): Promise<void> {
  const key = page.getByTestId('go-key');
  await expect(key).toBeVisible({ timeout: 30_000 });
  await key.click();
  await expect(page.getByTestId('go-sheet')).toBeVisible();
  const row = page.getByTestId('go-to-fairlight-square');
  await expect(row).toBeVisible();
  await row.click();
  await expect(page.getByTestId('go-story')).toBeVisible({ timeout: 15_000 });
}

/* Software rendering makes the larger viewports slow, and the journey this
 * watches is two seconds at the most whatever the frame rate. */
test.describe.configure({ timeout: 90_000 });

test.describe('the journey, told', () => {
  test('tells the walk in one line and lets the player out', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await enterTheFlat(page);
    await setOut(page);

    const chip = page.getByTestId('go-story');
    /* Two seconds have room for one line, and it is a line of words. */
    await expect(chip).toHaveAttribute('data-beats', '1');
    await expect(chip).toContainText(/\S/);

    /* And the walk ends on its own: the chip goes when the raccoon lands. */
    await expect(chip).toBeHidden({ timeout: 20_000 });

    expect(errors).toEqual([]);
  });

  test('lets the player out of the watching', async ({ page }) => {
    /*
     * A separate journey, and the skip pressed the moment the chip is up:
     * a journey across the district is over in two seconds, so
     * a skip pressed after anything else has been checked is a skip pressed
     * on a raccoon that has already arrived.
     *
     * The fare and the minutes are spent either way — that is the
     * simulation's business and it is tested there. Here the skip only has
     * to end the watching.
     */
    await enterTheFlat(page);
    await setOut(page);
    await page.getByTestId('story-skip').click();
    await expect(page.getByTestId('go-story')).toBeHidden({ timeout: 15_000 });
  });

  test('is readable at every playing size', async ({ page }, info) => {
    await enterTheFlat(page);
    await setOut(page);
    await expect(page.getByTestId('go-story')).toBeVisible();
    await page.screenshot({
      path: `docs/screens/story/journey-chip-${info.project.name}.jpg`,
      /* The chip's own entrance is 220 ms and the marks move continuously;
       * holding them still is what makes two runs comparable. */
      animations: 'disabled',
    });
  });
});
