/** Waiting until the game is on the screen, for the tools that photograph it. */

import type { Page } from '@playwright/test';

/** The game's own word that the world is drawn (`perf/worldLoad.ts`), read from the dev server's module. */
export const WORLD_READY =
  "import('/src/perf/worldLoad.ts').then((m) => m.useWorldLoad.getState().stage === 'ready')";

/**
 * Waits until `condition` is true and no loading card covers the game. The
 * condition may be a promise, so its answer is awaited here: `waitForFunction`
 * takes the promise itself for a yes, and photographed the loading card.
 */
export async function arrived(page: Page, condition: string): Promise<void> {
  const from = Date.now();
  let told = from;
  while (Date.now() - from < 150_000) {
    /* A dev server that finds a new package reloads the page under the question: ask again. */
    const [met, covered] = await page
      .evaluate<readonly [boolean, boolean]>(
        `(async () => [await (${condition}), document.querySelector('[data-testid="scene-loading"]') !== null])()`,
      )
      .catch(() => [false, true] as const);
    if (met && !covered) return;
    if (Date.now() - told > 15_000) {
      told = Date.now();
      const seconds = String(Math.round((told - from) / 1000));
      process.stdout.write(`${seconds} s: ready ${String(met)}, card ${String(covered)}\n`);
    }
    await page.waitForTimeout(500);
  }
  throw new Error('The scene never arrived: no picture taken.');
}
