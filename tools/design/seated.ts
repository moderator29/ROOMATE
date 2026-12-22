/**
 * Waits until the raccoon on a kit stage is seated and fully faded in.
 *
 * A picture of a raccoon is never taken after a fixed wait: the stage says
 * when he is in (`data-ready`, set from the scene stage's `onSeated`), and
 * his layer then fades up over his portrait. Both are waited for here.
 */

import type { Page } from '@playwright/test';

export async function seated(page: Page, testId: string, timeout = 90_000): Promise<void> {
  await page.waitForFunction(
    `(() => {
      const stage = document.querySelector('[data-testid="${testId}"]');
      if (!stage || stage.getAttribute('data-ready') !== 'true') return false;
      const canvas = stage.querySelector('canvas');
      if (!canvas) return false;
      for (let node = canvas; node && node !== stage; node = node.parentElement) {
        if (Number(getComputedStyle(node).opacity) < 0.99) return false;
      }
      return true;
    })()`,
    undefined,
    { timeout },
  );
}
