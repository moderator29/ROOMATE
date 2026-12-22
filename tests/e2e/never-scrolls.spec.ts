/**
 * The game screen never scrolls, whatever takes the focus.
 *
 * A box that hides its overflow still scrolls to something in it that is
 * focused or tapped. Once a late stylesheet put the pause key back in the
 * flow, under the picture, and a tap on the wheel lifted the whole game by
 * 60 px and left it there (22 December). So the boxes round the game are
 * cut, not hidden, and this tries to scroll them the ways a player could.
 */

import { expect, test, type Page } from '@playwright/test';
import { answerAnyBeat } from './helpers/comedy.ts';

const SIZES = [
  { width: 390, height: 844 },
  { width: 360, height: 740 },
  { width: 844, height: 390 },
] as const;

/** Every box from the page down to the game that is not where it started. */
async function moved(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = [];
    let box: Element | null = document.querySelector('[data-testid="hud"]');
    while (box !== null) {
      if (box.scrollTop !== 0 || box.scrollLeft !== 0) {
        found.push(`${box.tagName} ${box.className}: ${String(box.scrollTop)} down`);
      }
      box = box.parentElement;
    }
    const top = document.querySelector('[data-testid="play-screen"]')?.getBoundingClientRect().top;
    if (top !== 0) found.push(`the game stands ${String(top)} px down`);
    return found;
  });
}

/** The wheel's petals and the pause key that are not wholly in the picture. */
async function outside(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll('[data-testid^="radial-"], [data-testid="pause-button"]')]
      .filter((key) => key.tagName === 'BUTTON')
      .flatMap((key) => {
        const { left, top, right, bottom } = key.getBoundingClientRect();
        const whole =
          left >= 0 && top >= 0 && right <= window.innerWidth && bottom <= window.innerHeight;
        return whole
          ? []
          : [`${key.getAttribute('data-testid') ?? ''} at ${String(left)},${String(top)}`];
      }),
  );
}

test('nothing scrolls when the wheel opens or a key takes the focus', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-upright', 'Sizes are set here, once.');
  test.setTimeout(170_000);
  await page.addInitScript(() => {
    window.localStorage.setItem(
      'roomate.profile.v2',
      JSON.stringify({
        name: 'Maple',
        characterId: 'boss',
        created: true,
        coinsMinor: 25_000,
        settings: { muted: true, reducedMotion: true, quality: 'low' },
        welcome: { done: [], skipped: true },
        coached: true,
      }),
    );
  });
  await page.goto('/?debug=1#play');
  const wheel = page.getByTestId('radial-centre');
  await expect(wheel).toBeVisible({ timeout: 120_000 });
  await answerAnyBeat(page);

  /* The control sheet lands again, last, as it does when a place is fetched on the way. */
  await page.evaluate(() => {
    const names = new Set(
      [...document.querySelectorAll('[data-testid="radial-centre"], [data-testid="pause-button"]')]
        .flatMap((key) => [...key.classList])
        .filter((name) => /iconKey|control|reach/.test(name)),
    );
    const late = document.createElement('style');
    late.textContent = [...names].map((name) => `.${name} { position: relative; }`).join('\n');
    document.head.append(late);
  });

  const petals = page.locator('button[data-testid^="radial-"]:not([data-testid="radial-centre"])');
  for (const size of SIZES) {
    const at = `${String(size.width)}x${String(size.height)}`;
    await test.step(at, async () => {
      await page.setViewportSize(size);
      await wheel.click();
      await expect(petals.first()).toBeVisible();
      await expect.poll(() => outside(page)).toEqual([]);
      await petals.evaluateAll((keys) => {
        for (const key of keys) if (key instanceof HTMLElement) key.focus();
      });
      expect(await moved(page)).toEqual([]);
      await wheel.click();
    });
  }

  /* And if something ever does hang outside again, the picture stays where it is. */
  await page.evaluate(() => {
    const game = document.querySelector('[data-testid="play-screen"]');
    for (const box of [game, game?.parentElement, document.body]) {
      const lost = document.createElement('button');
      /* In the flow, as the pause key was: under a box already as tall as the screen. */
      lost.style.cssText = 'position:relative;display:block;height:60px';
      box?.append(lost);
      lost.focus();
      lost.scrollIntoView();
    }
  });
  expect(await moved(page)).toEqual([]);
});
