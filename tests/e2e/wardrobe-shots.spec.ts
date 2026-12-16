/**
 * Stills of the wardrobe in its light finish, on the two phone sizes: the
 * slot tabs whole ("Body" and "Hands" were cut by their own chips), the
 * preview raccoon at its bigger size, and the outfits drawer.
 */

import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const OUT = process.env['WARDROBE_OUT'] ?? 'docs/screens/wardrobe-light';

function line(id: number, itemId: string): Record<string, unknown> {
  return {
    id,
    itemId,
    count: 1,
    place: 'carried',
    acquiredDay: 1,
    paidMinor: 10_000,
    stacks: false,
  };
}

const THINGS = {
  items: [line(1, 'wool-jumper'), line(2, 'jeans-blue'), line(3, 'flat-cap')],
  nextId: 4,
  placements: [],
};

const PROFILE = {
  name: 'Proof',
  characterId: 'boss',
  settings: { muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
};

async function shot(page: Page, name: string): Promise<void> {
  const size = page.viewportSize();
  const tag = size === null ? 'unknown' : `${String(size.width)}x${String(size.height)}`;
  await mkdir(OUT, { recursive: true });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/${name}-${tag}.jpg`, quality: 82 });
}

test('the wardrobe in the light finish', async ({ page }) => {
  test.setTimeout(600_000);
  await page.addInitScript(
    `window.localStorage.setItem('roomate.things.v1', ${JSON.stringify(JSON.stringify(THINGS))});
     window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))});`,
  );
  await page.goto('/#wardrobe');
  await expect(page.getByTestId('wardrobe-screen')).toBeVisible({ timeout: 240_000 });
  await expect(page.getByTestId('wardrobe-raccoon')).toBeVisible({ timeout: 240_000 });

  /* The raccoon is the first thing in the wardrobe, and he is big. */
  const raccoon = await page.getByTestId('wardrobe-raccoon').boundingBox();
  expect(raccoon?.height ?? 0).toBeGreaterThanOrEqual(200);
  /* A software renderer takes its time over the first frame of fur. */
  await page.waitForTimeout(12_000);
  await shot(page, 'preview');

  await page.getByTestId('wardrobe-tab-body').click();
  await expect(page.getByTestId('wardrobe-item-wool-jumper')).toBeVisible();
  await shot(page, 'body-tab');

  /* Every slot tab shows its whole label: no chip clips its own word. */
  for (const slot of ['body', 'hands']) {
    const tab = page.getByTestId(`wardrobe-tab-${slot}`);
    await tab.scrollIntoViewIfNeeded();
    const clipped = await tab.evaluate((node) => {
      /* The word inside its chip, and the chip inside the row that scrolls. */
      const range = document.createRange();
      range.selectNodeContents(node);
      const word = range.getBoundingClientRect();
      const chip = node.getBoundingClientRect();
      const row = node.parentElement?.getBoundingClientRect() ?? chip;
      return (
        word.left < chip.left - 0.5 ||
        word.right > chip.right + 0.5 ||
        chip.top < row.top - 0.5 ||
        chip.bottom > row.bottom + 0.5
      );
    });
    expect(clipped, `${slot} tab clipped`).toBe(false);
  }

  await page.getByTestId('wardrobe-wear-wool-jumper').click();
  await expect(page.getByTestId('wardrobe-slot-body')).toContainText('Wool jumper');
  await shot(page, 'wearing');

  await page.getByTestId('wardrobe-tab-outfits').scrollIntoViewIfNeeded();
  await page.getByTestId('wardrobe-tab-outfits').click();
  await shot(page, 'outfits');
});
