/**
 * The wardrobe can show a garment, and wearing one sticks.
 *
 * It could not do either. The screen listed the corner shop's seven
 * wearables and nothing else, so the Body and Legs tabs said "Nothing to
 * wear yet" however much clothing the player owned; and the profile's
 * `wear` went through a function that only knew those same seven, so even
 * the ones it could list never reached the outfit the screens read.
 *
 * This walks it: a player who owns a jumper and a pair of jeans opens the
 * wardrobe, finds them, puts one on, and sees the slot filled.
 */

import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const OUT = 'docs/screens/wardrobe';

/** A line in the collection, as `state/things.ts` stores one. */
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

/** What the player owns, bought at the clothing stall on Market Row. */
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
  await page.screenshot({ path: `${OUT}/${name}-${tag}.png` });
}

test('a jumper the player owns is in the wardrobe, and goes on', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.addInitScript(
    `window.localStorage.setItem('roomate.things.v1', ${JSON.stringify(JSON.stringify(THINGS))});
     window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))});`,
  );
  await page.goto('/#wardrobe');
  await expect(page.getByTestId('wardrobe-screen')).toBeVisible({ timeout: 60_000 });

  /* The Body tab: a jumper, with its own name off the catalogue line. */
  await page.getByTestId('wardrobe-tab-body').click();
  await expect(page.getByTestId('wardrobe-item-wool-jumper')).toBeVisible();
  await shot(page, 'body-tab');

  /* Putting it on fills the slot, which is the half that was silently lost. */
  await page.getByTestId('wardrobe-wear-wool-jumper').click();
  await expect(page.getByTestId('wardrobe-slot-body')).toContainText('Wool jumper');
  await shot(page, 'wearing');

  /* And the legs are their own slot, so a tee and jeans are worn together. */
  await page.getByTestId('wardrobe-tab-legs').click();
  await expect(page.getByTestId('wardrobe-item-jeans-blue')).toBeVisible();
  await page.getByTestId('wardrobe-wear-jeans-blue').click();
  await expect(page.getByTestId('wardrobe-slot-legs')).toContainText('Blue jeans');
  await expect(page.getByTestId('wardrobe-slot-body')).toContainText('Wool jumper');
  await shot(page, 'legs-tab');

  expect(errors, errors.join('\n')).toEqual([]);
});
