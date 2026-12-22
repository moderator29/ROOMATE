/**
 * With less motion asked for, a spinner still turns and a running bar still
 * runs, and everything else holds still. Watched on the kit's own gallery,
 * where each piece stands alone and no 3D is drawn.
 */

import { expect, test, type Page } from '@playwright/test';

const GALLERY = '/src/kit/gallery/index.html';

/** Where a piece is drawn, read twice: a thing that is moving gives two answers. */
async function moves(page: Page, selector: string): Promise<boolean> {
  return page.evaluate(
    `(async () => {
      const it = document.querySelector(${JSON.stringify(selector)});
      if (it === null) throw new Error('nothing matches');
      const seen = new Set();
      for (let i = 0; i < 6; i += 1) {
        seen.add(getComputedStyle(it).transform);
        await new Promise((done) => setTimeout(done, 90));
      }
      return seen.size > 2;
    })()`,
  );
}

for (const way of ['the phone', 'Settings'] as const) {
  test(`waits keep moving when ${way} asks for less motion`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone-upright', 'One size is enough: no layout is at stake.');
    if (way === 'the phone') await page.emulateMedia({ reducedMotion: 'reduce' });
    const open = async (view: string): Promise<void> => {
      await page.goto(`${GALLERY}?view=${view}`);
      await page.evaluate(
        `if (${String(way === 'Settings')}) document.documentElement.dataset.motion = 'reduced'`,
      );
    };

    await open('feedback');
    const ring = '[role="status"][aria-label="Loading"]';
    await expect(page.locator(ring).first()).toBeVisible();
    expect(await moves(page, ring), 'the spinner is frozen').toBe(true);

    await open('lists');
    const bar = '[role="progressbar"]:not([aria-valuenow]) > div';
    await expect(page.locator(bar).first()).toBeAttached();
    expect(await moves(page, bar), 'the running bar is frozen').toBe(true);

    // Everything that does not say "working" is still stopped.
    const others = await page.evaluate(
      `document.getAnimations().filter((one) => {
        const on = one.effect && one.effect.target;
        return one.playState === 'running' && on && !on.hasAttribute('data-working');
      }).length`,
    );
    expect(others, 'something else still moves').toBe(0);
  });
}
