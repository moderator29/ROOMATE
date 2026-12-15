/**
 * Lane 29's library, heard in a real browser.
 *
 * Drives the game the way a phone does: Play unlocks the audio, then the
 * raccoon walks across Flat 3B. The bus's own probe (`?debug=1`) must name
 * a barefoot pad, and never a shoe, because barefoot is the default. The
 * sound files the catalogue added must all be served.
 *
 * What it cannot prove: that any of it sounds good. A test runner has no
 * speakers.
 */

import { test, expect, type Page } from '@playwright/test';
import { throughTheDoor } from './helpers/frontDoor.ts';

const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 50_000,
  xp: 0,
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  build: { height: 1, girth: 1 },
  coached: true,
  welcome: { done: [], skipped: true },
};

interface Probe {
  unlocked: boolean;
  playing: string[];
}

async function probe(page: Page): Promise<Probe> {
  await page.waitForFunction('typeof window.__roomateAudio === "function"', null, {
    timeout: 20_000,
  });
  const value: unknown = await page.evaluate('window.__roomateAudio()');
  if (typeof value !== 'object' || value === null) throw new Error('no audio probe');
  return value as Probe;
}

const NEW_FILES = [
  'pad-board-1',
  'pad-tile-2',
  'pad-rug-3',
  'pad-stone-1',
  'pad-grass-2',
  'glass-door-open',
  'front-door-knob',
  'door-unlock',
  'lift-ding',
  'lift-door-open',
  'fan-loop',
  'ac-hum',
  'wind-light',
  'wind-strong',
  'thunder',
  'tone-garden',
  'tone-fountain',
  'tone-row-night',
  'tone-square-night',
];

test('a barefoot raccoon pads across the flat, and the new files are served', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'One size is enough for a sound rule.');
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(`
    window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))});
    window.localStorage.removeItem('roomate.audio');
  `);
  await page.goto('/?debug=1#title');
  await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 60_000 });
  await throughTheDoor(page);
  await page.getByTestId('play-button').click();
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 90_000 });
  await expect.poll(async () => (await probe(page)).unlocked, { timeout: 20_000 }).toBe(true);

  const heard = new Set<string>();
  for (const key of ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft']) {
    await page.keyboard.down(key);
    for (let i = 0; i < 8; i += 1) {
      for (const sound of (await probe(page)).playing) heard.add(sound);
      await page.waitForTimeout(150);
    }
    await page.keyboard.up(key);
  }
  const pads = [...heard].filter((sound) => sound.startsWith('pad'));
  const shoes = [...heard].filter((sound) => sound.startsWith('step'));
  expect(pads.length, `heard: ${[...heard].join(', ')}`).toBeGreaterThan(0);
  expect(shoes, 'a barefoot raccoon made a shoe step').toEqual([]);

  for (const name of NEW_FILES) {
    const response = await page.request.get(`/assets/audio/${name}.mp3`);
    expect(response.status(), name).toBe(200);
    expect((await response.body()).byteLength, name).toBeGreaterThan(400);
  }
  expect(errors).toEqual([]);
});
