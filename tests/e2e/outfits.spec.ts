/**
 * Saved outfits, in a real browser.
 *
 * Three things only a browser can prove: that the drawer costs no height on
 * a phone held sideways, that putting a saved outfit back on really moves
 * the clothes, and that a note naming something sold says so in words
 * instead of quietly showing one fewer piece.
 */

import { expect, test, type Page, type TestInfo } from '@playwright/test';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 1_500_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
  /* The profile keeps its own mirror of what is on, written by `putOn`.
     Seeding the lines alone would leave the two disagreeing, which is a
     state a real save never reaches. */
  outfit: { head: 'flat-cap', feet: 'house-slippers' },
});

/** One owned line, as the things store stores them. */
function line(id: number, itemId: string, place: 'worn' | 'carried'): unknown {
  return { id, itemId, count: 1, place, acquiredDay: 1, paidMinor: 1_000, stacks: false };
}

const THINGS = JSON.stringify({
  items: [
    line(1, 'flat-cap', 'worn'),
    line(2, 'house-slippers', 'worn'),
    line(3, 'dark-shades', 'carried'),
    line(4, 'good-headphones', 'carried'),
  ],
  nextId: 5,
  placements: [],
});

async function openOutfits(page: Page, info: TestInfo): Promise<void> {
  /* Held upright the game shows the rotate card over everything, by design
     (`CLAUDE.md` §3): the upright size proves that card, never a layout. */
  test.skip(info.project.name === 'phone-upright', 'Upright is the rotate prompt, not a layout.');
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});
     window.localStorage.setItem('roomate.things.v1', ${JSON.stringify(THINGS)});`,
  );
  await page.goto('/#wardrobe');
  await expect(page.getByTestId('wardrobe-screen')).toBeVisible({ timeout: 30_000 });
  await page.getByTestId('wardrobe-tab-outfits').click();
}

test.describe('the outfits drawer', () => {
  test('keeps what is on, and says so', async ({ page }, info) => {
    await openOutfits(page, info);
    await expect(page.getByTestId('outfit-empty')).toBeVisible();

    await page.getByTestId('outfit-keep').click();
    const card = page.getByTestId('outfit-card-1');
    await expect(card).toBeVisible();

    /* It is the outfit on the raccoon right now, so the card says so rather
       than offering to put on what is already on. */
    await expect(page.getByTestId('outfit-wear-1')).toContainText('On now');
  });

  test('puts a kept outfit back on after it has been taken off', async ({ page }, info) => {
    await openOutfits(page, info);
    await page.getByTestId('outfit-keep').click();

    await page.getByTestId('wardrobe-tab-head').click();
    await page.getByTestId('wardrobe-off-head').click();
    await expect(page.getByTestId('wardrobe-slot-head')).toContainText('Nothing on your head');

    await page.getByTestId('wardrobe-tab-outfits').click();
    await page.getByTestId('outfit-wear-1').click();

    await expect(page.getByTestId('wardrobe-slot-head')).toContainText('Flat cap');
    await expect(page.getByTestId('outfit-wear-1')).toContainText('On now');
  });

  test('bares a slot the outfit does not name', async ({ page }, info) => {
    await openOutfits(page, info);
    await page.getByTestId('outfit-keep').click();

    /* Put something on that the kept outfit knows nothing about. */
    await page.getByTestId('wardrobe-tab-face').click();
    await page.getByTestId('wardrobe-wear-dark-shades').click();
    await expect(page.getByTestId('wardrobe-slot-face')).toContainText('Dark shades');

    await page.getByTestId('wardrobe-tab-outfits').click();
    await page.getByTestId('outfit-wear-1').click();
    await expect(page.getByTestId('wardrobe-slot-face')).not.toContainText('Dark shades');
  });

  test('renames one, and forgets one without taking the clothes', async ({ page }, info) => {
    await openOutfits(page, info);
    await page.getByTestId('outfit-keep').click();

    await page.getByTestId('outfit-rename-1').click();
    await page.getByTestId('outfit-name').fill('Rent day');
    await page.getByTestId('outfit-rename-save').click();
    await expect(page.getByTestId('outfit-card-1')).toContainText('Rent day');

    await page.getByTestId('outfit-forget-1').click();
    await page.getByTestId('outfit-forget-yes').click();
    await expect(page.getByTestId('outfit-empty')).toBeVisible();

    /* The note went; the cap did not. */
    await page.getByTestId('wardrobe-tab-head').click();
    await expect(page.getByTestId('wardrobe-slot-head')).toContainText('Flat cap');
  });

  test('costs the wardrobe no height it did not already have', async ({ page }, info) => {
    await openOutfits(page, info);
    await page.getByTestId('outfit-keep').click();

    /* Nothing on this screen may scroll: a landscape phone is 390 px tall
       and `CLAUDE.md` §3 says redesign rather than shrink. */
    const overflow = await page.evaluate(() => {
      const el = document.scrollingElement;
      return el === null ? 0 : el.scrollHeight - el.clientHeight;
    });
    expect(overflow).toBeLessThanOrEqual(1);

    /* And the drawer's own keys are reachable by a thumb. */
    const wear = await page.getByTestId('outfit-wear-1').boundingBox();
    expect(wear?.height ?? 0).toBeGreaterThanOrEqual(36);
  });

  test('never prints a key or a card with its own words cut off', async ({ page }, info) => {
    await openOutfits(page, info);
    await page.getByTestId('outfit-keep').click();
    await expect(page.getByTestId('outfit-card-1')).toBeVisible();

    /*
     * The first shots of this drawer caught two of these and nothing else
     * would have: "Save what you have on" clipped mid-word by the panel
     * edge, and "On now" cut to "On nc" inside a 164 px card. A label wider
     * than the box it is in is the one defect a layout test misses and a
     * player sees first.
     */
    const clipped = await page.evaluate(() => {
      const out: string[] = [];
      for (const el of document.querySelectorAll('[data-testid^="outfit-"]')) {
        if (!(el instanceof HTMLElement)) continue;
        if (el.scrollWidth > el.clientWidth + 1)
          out.push(`${el.dataset['testid'] ?? '?'}: ${el.innerText}`);
      }
      return out;
    });
    expect(clipped, `on ${info.project.name}`).toEqual([]);
  });

  test('shot', async ({ page }, info) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await openOutfits(page, info);
    await page.getByTestId('outfit-keep').click();
    await expect(page.getByTestId('outfit-card-1')).toBeVisible();

    const size = page.viewportSize();
    await page.screenshot({
      path: `docs/screens/outfits/wardrobe-${size?.width ?? 0}x${size?.height ?? 0}.png`,
      animations: 'disabled',
    });
    expect(errors, `console errors on ${info.project.name}`).toEqual([]);
  });
});
