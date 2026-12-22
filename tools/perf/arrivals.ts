/**
 * Waiting until a place has stopped arriving, so that two people measuring
 * one build measure the same thing. The page must count the frames it has
 * drawn in `window.__frameCost.drew`; each tool's own script does.
 */

import type { Page } from '@playwright/test';
import { LATE_DRESSING } from '../../packages/content/src/furniture/models.ts';

/** How long nothing may have been fetched for the place to count as arrived. */
const QUIET_MS = 3000;
/** Stop waiting after this: a scene that never goes quiet is measured as it is, and says so. */
const PATIENCE_MS = 90_000;

/** Frames the game has to have drawn while it was quiet: a card over an undrawn world is quiet too. */
const DRAWN_WHILE_QUIET = 30;
const DREW = 'window.__frameCost.drew';

/** Watches the page's downloads from its first; the answer is whether it went quiet in time. */
export function watchArrivals(page: Page): () => Promise<boolean> {
  const open = new Set<unknown>();
  let last = Date.now();
  page.on('request', (request) => {
    open.add(request);
    last = Date.now();
  });
  for (const over of ['requestfinished', 'requestfailed'] as const)
    page.on(over as 'requestfinished', (request) => {
      open.delete(request);
      last = Date.now();
    });
  return async () => {
    const from = Date.now();
    /* The home's dressing is only asked for this long after the player is in. */
    const earliest = from + LATE_DRESSING.afterSeconds * 1000 + QUIET_MS;
    let quietFrom: number | null = null;
    while (Date.now() - from < PATIENCE_MS) {
      await page.waitForTimeout(250);
      const drew = await page.evaluate<number>(DREW);
      if (open.size > 0 || Date.now() - last < 500) quietFrom = null;
      else quietFrom ??= drew;
      if (quietFrom === null || Date.now() < earliest || Date.now() - last < QUIET_MS) continue;
      if (drew - quietFrom >= DRAWN_WHILE_QUIET) return true;
    }
    return false;
  };
}
