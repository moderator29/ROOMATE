/**
 * Every head and face thing on every raccoon.
 *
 * The dev grid (`?weargrid=<item>`) stands every modelled raccoon in a row
 * wearing the one item. This walks the items a raccoon wears on its head and
 * face, checks in the page that each worn thing touches the raccoon
 * wearing it, and keeps a photograph of each row in `docs/screens/wear/`.
 * A new Meshy model joins the row the day it is set in `packages/content`,
 * so it is held to this without anybody remembering to.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const OUT = 'docs/screens/wear';

/** What `apps/client/src/dev/WearGrid.tsx` leaves on the window. */
interface WearGridCheck {
  readonly cast: number;
  readonly pieces: number;
  readonly onBody: number;
  readonly sized: number;
}
type Checked = Window & { __wearGridCheck?: WearGridCheck };

/**
 * What is photographed, and from where.
 *
 * A bag is judged from behind: the row faces the camera by default, and a
 * backpack photographed from the front is a photograph of a raccoon. The
 * grid turns the row away when `from=back`.
 */
const ITEMS = [
  { id: 'flat-cap', from: 'front' },
  { id: 'baseball-cap', from: 'front' },
  { id: 'wool-beanie', from: 'front' },
  { id: 'straw-hat', from: 'front' },
  { id: 'good-headphones', from: 'front' },
  { id: 'dark-shades', from: 'front' },
  { id: 'round-glasses', from: 'front' },
  { id: 'backpack-day', from: 'back' },
  { id: 'shoulder-bag', from: 'back' },
] as const;

/**
 * Things only some of the cast can show.
 *
 * Sixteen of the eighteen raccoons wear frames in their own art, and a
 * second pair is never drawn on them (`showsOn`), so an eyewear row is
 * complete when the two who can are wearing it — not when all eighteen are.
 */
const FACE_ITEMS: ReadonlySet<string> = new Set(['dark-shades', 'round-glasses']);
const FACE_CAST = 2;

const SIZES = [
  { tag: 'desktop', width: 1440, height: 900 },
  { tag: 'phone', width: 844, height: 390 },
] as const;

test.describe.configure({ mode: 'serial' });

for (const size of SIZES) {
  for (const item of ITEMS) {
    test(`${item.id} sits on every raccoon (${size.tag})`, async ({ page }) => {
      test.setTimeout(120_000);
      await mkdir(OUT, { recursive: true });
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.goto(`/?weargrid=${item.id}&from=${item.from}`);
      await page.waitForSelector('[data-testid="wear-grid"] canvas');
      /*
       * Every raccoon in the row wearing it, each thing touching the body
       * that wears it. Polled, because ten models load and settle in their
       * own time under software rendering.
       */
      const wanted = FACE_ITEMS.has(item.id) ? FACE_CAST : 0;
      await expect
        .poll(
          () =>
            page.evaluate((expected: number) => {
              const check = (window as Checked).__wearGridCheck;
              if (check === undefined || check.cast === 0) return 'loading';
              const want = expected === 0 ? check.cast : expected;
              return check.pieces === want && check.sized === want && check.onBody === want
                ? 'worn'
                : JSON.stringify(check);
            }, wanted),
          { timeout: 90_000 },
        )
        .toBe('worn');
      await page.screenshot({ path: `${OUT}/${item.id}-${size.tag}.png` });
    });
  }
}
