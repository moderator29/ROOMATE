/**
 * The reaction layer, photographed and measured.
 *
 * Two things are worth proving and they are different things. One is that a
 * mark raised by a real event lands over the right head and is readable at
 * 844x390 — that is the flat, and it is photographed there. The other is
 * that a reaction cannot be mistaken for a spoken line at a glance, which
 * can only be seen with both on the screen at once, so that is photographed
 * in the component kit where it is.
 *
 * No frame rate is claimed anywhere here: this machine renders in software.
 * A screenshot is evidence of layout, not of motion.
 */

import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const OUT = 'docs/screens/reactions';
const GALLERY = '/src/ui/gallery/index.html';

function tagOf(page: Page): string {
  const size = page.viewportSize();
  return size === null ? 'unknown' : `${String(size.width)}x${String(size.height)}`;
}

async function shot(page: Page, name: string): Promise<void> {
  await mkdir(OUT, { recursive: true });
  await page.screenshot({ path: `${OUT}/${name}-${tagOf(page)}.png` });
}

/**
 * Where the mark was, measured inside the page.
 *
 * The flat clears `emote` a couple of seconds after it is raised, on purpose,
 * so the measurement cannot be a round trip per attempt: by the third one the
 * mark has gone and the test photographs an empty screen and passes. This
 * waits and measures in the one evaluation, in the page, between frames.
 */
async function markBox(page: Page): Promise<{ x: number; y: number; width: number } | null> {
  return page.evaluate(async () => {
    const deadline = performance.now() + 9_000;
    while (performance.now() < deadline) {
      const found = document.querySelector<HTMLElement>('[data-testid="reaction-local"]');
      if (found !== null) {
        const box = found.getBoundingClientRect();
        /*
         * `offsetWidth` rather than the rectangle's: the rectangle is the
         * drawn size, and a mark caught in the first frame of its pop-in is
         * drawn at six tenths of itself. What is being checked is how big
         * the mark is, not what the easing was doing at the shutter.
         */
        if (box.width > 0) return { x: box.x, y: box.y, width: found.offsetWidth };
      }
      await new Promise((settle) => {
        requestAnimationFrame(() => {
          settle(null);
        });
      });
    }
    return null;
  });
}

test('a reaction raised by the player lands over his own head', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  /* Past the welcome and the coach marks, with the sound off, the way the
     rest of the flat's specs open it. */
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(
      JSON.stringify({
        name: 'Proof',
        characterId: 'boss',
        settings: { muted: true },
        welcome: { done: [], skipped: true },
        coached: true,
      }),
    )})`,
  );
  await page.goto('/#play');
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
  /* The room draws, the roommates walk off and the cards animate in. Clicking
     into that settles nothing: the first tap was being eaten by the boot. */
  await page.waitForTimeout(4_000);

  /*
   * The emote button is a real control a player presses, and the mark it
   * raises is the flat's own `emote`. Nothing is injected: this is the
   * shortest real event that puts a reaction on the screen.
   */
  /*
   * The mark is held up for the camera by pressing the control over and over:
   * open the fan, tap the heart, open the fan again. Every one of those is a
   * real press of a real button, and the mark is what a real press raises.
   *
   * It has to be held because it is short-lived by design — the flat clears
   * `emote` after a couple of seconds — and this machine renders in software,
   * slowly enough on a tablet-sized viewport that a single tap had faded
   * before the measurement could be taken. The first version of this spec
   * passed with an empty room photographed and nothing in it, which is the
   * way a proof pack lies.
   */
  const hold = await page.evaluateHandle(() =>
    window.setInterval(() => {
      /* On a small phone React is in the wheel: whichever of the four is out is the next press. */
      const next = [
        'button[aria-label="Very happy"]',
        '[data-testid="emote-button"]',
        '[data-testid="radial-react"]',
        '[data-testid="radial-centre"]',
      ]
        .map((key) => document.querySelector<HTMLButtonElement>(key))
        .find((key) => key !== null);
      next?.click();
    }, 150),
  );

  const box = await markBox(page);
  expect(box, 'the mark was drawn and measurable').not.toBeNull();
  /* Readable, and not a 12px sticker: the plate is the thing the eye finds. */
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(24);
  /* Over his head, not over a thumb: in the upper two thirds of the screen. */
  const view = page.viewportSize();
  expect(box?.y ?? 0).toBeLessThan((view?.height ?? 390) * 0.7);

  await shot(page, 'own-reaction');
  /* Checked after the shutter: if it is still up now, it was up in the frame. */
  const up = await page.evaluate(
    () => document.querySelector('[data-testid="reaction-local"]') !== null,
  );
  await page.evaluate((timer: number) => {
    window.clearInterval(timer);
  }, hold);
  expect(up, 'the mark was still up after the shutter, so the frame has it').toBe(true);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('a reaction and a spoken line do not read as the same mark', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto(GALLERY);
  const row = page.getByTestId('gallery-reactions');
  await expect(row).toBeVisible();

  /* All four marks drawn, and the watcher's smaller one beside them. */
  for (const id of ['mark-heart', 'mark-alert', 'mark-question', 'mark-zzz', 'mark-small']) {
    await expect(page.getByTestId(id)).toBeVisible();
  }

  await mkdir(OUT, { recursive: true });
  await row.screenshot({ path: `${OUT}/marks-beside-a-bubble-${tagOf(page)}.png` });
  await shot(page, 'kit-over-their-heads');
  expect(errors, errors.join('\n')).toEqual([]);
});
