/**
 * The showroom stills: one picture per vehicle on sale.
 *
 * The founder listed "model preview" as a required field of a forecourt
 * listing, and until this existed a bicycle, a scooter and a motorcycle all
 * carried the same glyph — three vehicles at three prices drawn identically.
 *
 * A live canvas per row is not an option: a dozen of them on one screen on a
 * phone is a dozen WebGL contexts. So this spec stands each kind on lane W's
 * turntable in `apps/client/src/world/transit/VehicleStudio.tsx`, shoots it
 * three-quarters on, and writes the picture into the client's own public
 * folder, where `apps/client/src/screens/yard/previews.ts` serves it as a
 * plain lazy-loaded image. The forecourt then costs the screen no WebGL at
 * all.
 *
 * The kinds and the paint come from `previews.ts`, which the forecourt reads
 * too, so the picture and the row can never be about different vehicles.
 * This spec cannot import the content tables — it runs outside the workspace
 * — and `apps/client/src/screens/yard/previews.test.ts` is what holds that
 * list to them.
 *
 * Run `pnpm test:e2e --project=phone vehicle-previews` after changing the
 * fleet, and commit what changes.
 */

import { writeFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { SHOWROOM_PAINT } from '../../apps/client/src/screens/yard/previews.ts';

/** Where the client serves them from. */
const OUT = 'apps/client/public/vehicles';

/**
 * Small on purpose. The row draws the picture about 64 px wide, so this is
 * twice that and a bit over, and a flat-shaded low-poly body at this size is
 * a few tens of kilobytes. The first-load budget is 8 MB and these are not
 * in the first load anyway: they are lazy.
 */
const SHOT = { width: 232, height: 148 } as const;

test('every vehicle on sale has its own showroom still', async ({ page }, info) => {
  /*
   * These are assets, not a layout, so one size renders them. Shooting the
   * same twelve files from five projects would only have each project
   * overwrite the last with an identical picture.
   */
  test.skip(info.project.name !== 'phone', 'assets are rendered once, not once per screen size');
  test.setTimeout(300_000);

  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.setViewportSize({ width: SHOT.width, height: SHOT.height });

  for (const [id, colour] of Object.entries(SHOWROOM_PAINT)) {
    const paint = encodeURIComponent(colour ?? '#d9cdbc');
    await page.goto(`/transit.html?show=vehicle&kind=${id}&angle=quarter&colour=${paint}`);
    await expect(page.getByTestId('vehicle-studio')).toBeVisible();
    /* The turntable is still for a screenshot, but the first frames are the
       body arriving a part at a time. */
    await page.waitForTimeout(1200);
    const shot = await page.screenshot();
    writeFileSync(`${OUT}/${id}.png`, shot);
    expect(shot.byteLength).toBeLessThan(80_000);
  }

  expect(errors).toEqual([]);
});
