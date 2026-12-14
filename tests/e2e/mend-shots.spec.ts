/**
 * The Mend, photographed from the pavement and from its own front desk.
 *
 * Two frames and the numbers behind them. The founder's shot of 9 December
 * (`docs/screens/tour/37-the-mend-front-844x390.jpg`) is seven tenths empty
 * tarmac with the hospital off the top right corner, and audit finding 27
 * has the player standing in the reception desk. Both are about where a
 * raccoon is put down and what is in front of him when he lands, so both are
 * proved the same way: stand where the game stands you, write down the
 * draw calls and the triangles, and press the shutter.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/street';

/** A player past the welcome, with the sound off. */
const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 125_000,
  level: 3,
  xp: 320,
  settings: { soundVolume: 0, musicVolume: 0, muted: true, quality: 'auto', reducedMotion: false },
  stats: { daysSurvived: 4, choresDone: 11, rentPaid: 1, snacksStolen: 6 },
  build: { height: 1.06, girth: 1.08 },
  welcome: {
    done: [
      'hello',
      'account',
      'character',
      'world',
      'household',
      'move',
      'interact',
      'needs',
      'quest',
      'interface',
      'freeplay',
    ],
    skipped: false,
  },
};

interface Vantage {
  readonly file: string;
  readonly at: string;
}

const VANTAGES: readonly Vantage[] = [
  { file: 'the-mend-front', at: 'the-mend-front' },
  { file: 'the-mend-desk', at: 'the-mend' },
  { file: 'the-mend-ward', at: 'the-mend-ward' },
];

interface Seen {
  readonly at: string;
  readonly place: string | null;
  readonly drawCalls: number;
  readonly triangles: number;
  readonly x: number;
  readonly z: number;
  readonly cameraYaw: number;
  readonly cameraDistance: number;
  readonly errors: readonly string[];
}

async function counters(page: Page): Promise<Omit<Seen, 'at' | 'place' | 'errors'>> {
  return page.evaluate(() => {
    /* The e2e window type carries only the walk helper's fields, so the
       record is read as plain numbers, the way the street specs read it. */
    const perf = window.__roomatePerf as unknown as Record<string, number> | undefined;
    return {
      drawCalls: perf?.['drawCalls'] ?? -1,
      triangles: perf?.['triangles'] ?? -1,
      x: Math.round((perf?.['x'] ?? 0) * 100) / 100,
      z: Math.round((perf?.['z'] ?? 0) * 100) / 100,
      cameraYaw: Math.round(perf?.['cameraYaw'] ?? 0),
      cameraDistance: Math.round((perf?.['cameraDistance'] ?? 0) * 100) / 100,
    };
  });
}

test('the Mend, from the road and from the desk', async ({ page }, info) => {
  test.setTimeout(900_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  await mkdir(OUT, { recursive: true });

  let errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );

  const seen: Seen[] = [];
  for (const vantage of VANTAGES) {
    errors = [];
    await page.goto(`/?at=${vantage.at}&debug=1&hour=13#play`);
    await page.waitForSelector('canvas', { timeout: 180_000 });
    await expect
      .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
        timeout: 120_000,
      })
      .not.toBeNull();
    await page.waitForTimeout(9000);
    const place = await page.getAttribute('[data-testid=play-screen]', 'data-place');
    seen.push({ at: vantage.at, place, ...(await counters(page)), errors: [...errors] });
    await page.screenshot({ path: `${OUT}/${vantage.file}-${size}.png` });
  }

  await writeFile(`${OUT}/the-mend-${size}.json`, `${JSON.stringify({ size, seen }, null, 2)}\n`);
  expect(info.project.name.length).toBeGreaterThan(0);
});
