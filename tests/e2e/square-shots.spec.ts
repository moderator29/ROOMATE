/**
 * Proof shots of Fairlight Square and The Long Night.
 *
 * The square is a block of Market Row the district generator leaves
 * unbuilt, seventy metres west of the front door, and the venue is the one
 * building on it. Both are reached with `?at=`, the dev-only instrument the
 * shop shots already use: under software rendering a seventy-metre walk
 * takes minutes and proves nothing the walking tests do not already prove.
 *
 * Nothing here is faked. The square is the generated block, its furniture is
 * the square's own data, the venue is a real interior behind a real portal,
 * and the door between them is walked on the keys in `square.spec.ts`.
 */

import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/square';

/** A player past the welcome, with sound off. */
const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 400_000,
  level: 1,
  xp: 0,
  settings: {
    masterVolume: 0,
    soundVolume: 0,
    musicVolume: 0,
    muted: true,
    quality: 'low',
    reducedMotion: true,
    haptics: false,
    textSize: 'regular',
    stickSide: 'left',
    highContrast: false,
  },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
  build: { height: 1, girth: 1 },
};

async function standAt(page: Page, where: string, hour: number): Promise<void> {
  await page.goto(`/?at=${where}&debug=1&hour=${hour}#play`);
  await page.waitForSelector('canvas', { timeout: 120_000 });
  /* Two beats: the arrival transition, then the first merged draw. */
  await page.waitForTimeout(6000);
}

test('the square and the room on it, at every size', async ({ page }, info) => {
  test.setTimeout(300_000);
  const size = `${info.project.use.viewport?.width ?? 0}x${info.project.use.viewport?.height ?? 0}`;

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(
      JSON.stringify(PROFILE),
    )}); window.localStorage.removeItem('roomate.things.v1');`,
  );

  /* The square by day: the fountain, the bandstand and the venue's front. */
  await standAt(page, 'square', 13);
  await page.screenshot({ path: `${OUT}/square-day-${size}.png` });

  /* And after dark, when the lamps, the venue's windows and the stage are
     the only things lighting it. */
  await standAt(page, 'square', 21.5);
  await page.screenshot({ path: `${OUT}/square-night-${size}.png` });

  /* Inside: bar, stage, fireplace, and the games room behind the divide. */
  await standAt(page, 'the-long-night', 21.5);
  await page.screenshot({ path: `${OUT}/venue-${size}.png` });

  expect(errors, `console errors:\n${errors.join('\n')}`).toEqual([]);
});
