/**
 * The near fade, close up, at the four playing sizes (CLAUDE.md §3).
 *
 * The founder circled a raccoon in the airport covered in static on
 * 14 December. A raccoon standing between the camera and the player must
 * be a clean see-through ghost with no dots; one standing just beside that
 * line must stay solid; and the cutaway on props must cut cleanly. The dev
 * room's `ghost` fixture stands the two of them in place, in Flat 3B and in
 * the airport terminal. Full frames and a centre crop of each go to
 * `docs/screens/near-fade/`.
 */

import { mkdir } from 'node:fs/promises';
import { test } from '@playwright/test';

const OUT = 'docs/screens/near-fade';

/** Copied, not imported: a spec does not resolve the workspace packages. */
const AIRPORT = 'mainland/riverside/airport-edge/terminal-block/riverside-international';

const SCENES = [
  { name: 'flat', query: '/?room&debug=1&ghost' },
  { name: 'airport', query: `/?room&debug=1&ghost&place=${encodeURIComponent(AIRPORT)}` },
] as const;

for (const scene of SCENES) {
  test(`a raccoon in the way is a clean ghost: ${scene.name}`, async ({ page }) => {
    test.setTimeout(240_000);
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    const size = `${viewport.width}x${viewport.height}`;
    await mkdir(OUT, { recursive: true });
    await page.goto(scene.query);
    await page.waitForSelector('canvas', { timeout: 120_000 });
    await page.waitForTimeout(6000);
    await page.screenshot({ path: `${OUT}/${scene.name}-${size}.jpg`, type: 'jpeg', quality: 72 });
    const width = Math.round(viewport.width * 0.5);
    const height = Math.round(viewport.height * 0.6);
    await page.screenshot({
      path: `${OUT}/${scene.name}-crop-${size}.jpg`,
      type: 'jpeg',
      quality: 72,
      clip: {
        x: Math.round((viewport.width - width) / 2),
        y: Math.round((viewport.height - height) / 2),
        width,
        height,
      },
    });
  });
}
