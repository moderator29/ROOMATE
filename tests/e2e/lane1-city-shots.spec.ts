/**
 * Lane 1's proof stills: streets, banners, lit signs, towers, trees, snow.
 *
 * Each shot stands the raccoon on the Row with `?at=`, holds the clock with
 * `&hour=` and, where it names one, holds the lens at a fixed eye and target
 * with the dev-only `&eye=&look=` (`StreetLevelView`), so the same banner or
 * tower can be photographed again after a change. `LANE1_SHOTS=a,b` narrows
 * a run to named shots; `LANE1_OUT` chooses the folder. Run one size at a
 * time (`--project=phone`): software rendering is slow and memory is shared.
 * No frame rate is claimed: this machine renders in software.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { LANE1_SHOTS } from './lane1Shots.ts';

const OUT = process.env['LANE1_OUT'] ?? 'docs/screens/lane1-city-2026-12-16';

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 400_000,
  level: 1,
  xp: 0,
  settings: { masterVolume: 0, soundVolume: 0, musicVolume: 0, muted: true, reducedMotion: false },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
});

function wanted(name: string): boolean {
  const ask = process.env['LANE1_SHOTS'];
  if (ask === undefined || ask === '') return true;
  return ask.split(',').includes(name);
}

test('Lane 1 city stills', async ({ context }, info) => {
  test.setTimeout(1_800_000);
  const size = `${info.project.use.viewport?.width ?? 0}x${info.project.use.viewport?.height ?? 0}`;
  await mkdir(OUT, { recursive: true });
  const errors: string[] = [];
  await context.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  let shots = 0;
  for (const shot of LANE1_SHOTS) {
    if (!wanted(shot.name)) continue;
    /* A fresh page per shot: software WebGL runs out of memory across many loads. */
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      const text = message.text();
      if (message.type() === 'error' && !text.includes('ERR_CONNECTION_REFUSED')) errors.push(text);
    });
    const lens =
      shot.eye === undefined
        ? `&face=${String(shot.face ?? 0)}`
        : `&eye=${shot.eye}&look=${shot.look}`;
    const season = shot.season === undefined ? '' : `&season=${shot.season}`;
    await page.goto(
      `/?at=${shot.at}&debug=1&view=street${lens}&hour=${String(shot.hour)}${season}#play`,
    );
    await page.waitForSelector('canvas', { timeout: 180_000 });
    await expect
      .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
        timeout: 120_000,
      })
      .toBe('mainland/riverside/market-row');
    /* The sky, the signs, the crowd and the textures stream in. */
    await page.waitForTimeout(shot.settle ?? 22_000);
    await page.screenshot({
      path: `${OUT}/${shot.name}-${size}.jpg`,
      type: 'jpeg',
      quality: 78,
      scale: 'css',
    });
    await page.close();
    shots += 1;
  }
  expect(shots).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});
