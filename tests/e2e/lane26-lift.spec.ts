/**
 * Coming home to Tern House, in the running game (Lane 26, "Every building
 * works"): from Flat 3B, Go to Tern House; arrive in the lobby; through the
 * gates to the lifts; call the lift, ride it to twelve; along the corridor;
 * in at 12A's own door. Shots of each step go to `docs/screens/lane26/`.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { takeWay } from './helpers/go';
import { asJpeg } from './helpers/jpeg';
import { walkTo } from './helpers/walk.ts';

const OUT = 'docs/screens/lane26';

const TOWER = 'mainland/riverside/tower-quay/block-a/tern-house';
const TWELFTH = `${TOWER}/f12`;
const STUDIO = `${TWELFTH}/12a`;

const PROFILE = {
  name: 'Maple',
  characterId: 'nightowl',
  personality: 'chill',
  created: true,
  coinsMinor: 32_000,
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

function placeOf(page: Page): Promise<string | null> {
  return page.getByTestId('play-screen').getAttribute('data-place');
}

async function shoot(page: Page, name: string, size: string): Promise<void> {
  await writeFile(`${OUT}/lift-${name}-${size}.jpg`, await asJpeg(page, await page.screenshot()));
}

test('home to Studio 12A: the lobby, the lift to twelve, the corridor, the door', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'phone-upright', 'Upright shows the rotate card.');
  test.setTimeout(600_000);
  await mkdir(OUT, { recursive: true });
  const size = info.project.name;
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );
  await page.goto('/?debug=1#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });

  // Go to Tern House, from the Go sheet, the way a player does.
  await page.getByTestId('go-key').click();
  await page.getByTestId('go-to-tern-house').click();
  await expect.poll(() => placeOf(page), { timeout: 240_000, intervals: [1000] }).toBe(TOWER);
  await page.waitForTimeout(4000);
  await shoot(page, 'lobby', size);

  // Through the gates to the lifts, and call one.
  await walkTo(page, { x: 4.8, z: 5.0 }, 0.6);
  await walkTo(page, { x: 3.2, z: 1.4 }, 1.2);
  await page.getByTestId('lift-call').click();
  await expect(page.getByTestId('lift-panel')).toBeVisible();
  await expect(page.getByTestId('lift-floor-G')).toHaveAttribute('data-state', 'here');
  await expect(page.getByTestId('lift-floor-12')).toHaveAttribute('data-state', 'open');
  await shoot(page, 'panel', size);
  await page.getByTestId('lift-floor-12').dispatchEvent('click');
  await expect.poll(() => placeOf(page), { timeout: 60_000 }).toBe(TWELFTH);
  await page.waitForTimeout(4000);
  await shoot(page, 'twelfth', size);

  // Along the corridor and in at 12A's door.
  await walkTo(page, { x: 6.0, z: 1.0 }, 0.9);
  await takeWay(page, 'tern-12-into-12a');
  await expect.poll(() => placeOf(page), { timeout: 60_000 }).toBe(STUDIO);
  await page.waitForTimeout(4000);
  await shoot(page, 'home', size);
  expect(errors, errors.join('\n')).toEqual([]);
});
