/**
 * Every head, face and body thing on every raccoon.
 *
 * The dev grid (`?weargrid=<item>`) stands every modelled raccoon in a row
 * wearing the one item. This walks the items a raccoon wears on its head,
 * face and body, checks in the page that each worn thing touches the raccoon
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

const ITEMS = [
  'flat-cap',
  'baseball-cap',
  'wool-beanie',
  'good-headphones',
  'dark-shades',
  'hooded-top',
  'puffer-coat',
] as const;

const SIZES = [
  { tag: 'desktop', width: 1440, height: 900 },
  { tag: 'phone', width: 844, height: 390 },
] as const;

test.describe.configure({ mode: 'serial' });

for (const size of SIZES) {
  for (const item of ITEMS) {
    test(`${item} sits on every raccoon (${size.tag})`, async ({ page }) => {
      test.setTimeout(120_000);
      await mkdir(OUT, { recursive: true });
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.goto(`/?weargrid=${item}`);
      await page.waitForSelector('[data-testid="wear-grid"] canvas');
      /*
       * Every raccoon in the row wearing it, each thing touching the body
       * that wears it. Polled, because ten models load and settle in their
       * own time under software rendering.
       */
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              const check = (window as Checked).__wearGridCheck;
              if (check === undefined || check.cast === 0) return 'loading';
              return check.pieces === check.cast &&
                check.sized === check.cast &&
                check.onBody === check.cast
                ? 'worn'
                : JSON.stringify(check);
            }),
          { timeout: 90_000 },
        )
        .toBe('worn');
      await page.screenshot({ path: `${OUT}/${item}-${size.tag}.png` });
    });
  }
}
