/**
 * Asks every still stage on a page for frames before a picture is taken.
 *
 * A still stage draws on demand, and hides the raccoon until it has measured
 * him over a run of frames. If nothing asks for those frames he is never
 * shown, and the picture comes out with a set and no cast (22 December). A
 * shoot script does not trust the stage to ask for itself: it asks, through
 * the one event every stage canvas answers by drawing (`PauseWhenHidden`).
 */

import type { Page } from '@playwright/test';

const PUMP = `(frames) => new Promise((done) => {
  let left = frames;
  const step = () => {
    document.dispatchEvent(new Event('visibilitychange'));
    left -= 1;
    if (left <= 0) done(undefined);
    else requestAnimationFrame(step);
  };
  step();
})`;

export async function pumpFrames(page: Page, frames = 60): Promise<void> {
  await page.evaluate(`(${PUMP})(${String(frames)})`);
}
