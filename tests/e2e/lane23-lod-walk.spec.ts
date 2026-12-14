/**
 * A walk down Market Row, by day and by night, through the levels of detail.
 *
 * The founder (14 December): LODs and stand-ins must never be visible as
 * pops or blobs in a frame. This walks a raccoon up the street on the keys
 * for about twenty seconds, photographing every second and reading how many
 * raccoons are drawn at each level (`perfStats.characterLods`), and keeps
 * the frames as one contact sheet per walk. The sheet is what a person
 * checks for a pop; the spec checks that the levels really did change
 * during the walk, so the sheet is proof of something, and that nothing
 * threw.
 *
 * Dev server only (`?at=` is a dev instrument):
 * `E2E_BASE_URL=http://localhost:<port> pnpm exec playwright test
 * lane23-lod-walk --project=phone --workers=1`.
 */

import { mkdirSync } from 'node:fs';
import sharp from 'sharp';
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/perf';

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 400_000,
  level: 1,
  xp: 0,
  settings: { masterVolume: 0, soundVolume: 0, musicVolume: 0, muted: true, quality: 'medium' },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
});

/**
 * How many raccoons are drawn at each level right now. `walk.ts` declares
 * the window field with only the fields it reads; this is the narrowing.
 */
async function levels(page: Page): Promise<[number, number, number]> {
  return page.evaluate(() => {
    const stats = window.__roomatePerf as unknown as
      { characterLods?: [number, number, number] } | undefined;
    return stats?.characterLods ?? [0, 0, 0];
  });
}

async function walk(page: Page, hour: number, name: string): Promise<void> {
  await page.goto(`/?at=corner-shop&hour=${hour}&debug=1#play`);
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await page.waitForTimeout(8000);
  const frames: Buffer[] = [];
  const seen: [number, number, number][] = [];
  for (const key of ['ArrowLeft', 'ArrowRight'] as const) {
    await page.keyboard.down(key);
    for (let second = 0; second < 10; second += 1) {
      await page.waitForTimeout(1000);
      frames.push(await page.screenshot());
      seen.push(await levels(page));
    }
    await page.keyboard.up(key);
  }
  /* The levels did change on the way: the sheet shows switches, not a still street. */
  expect(seen.some(([, one, two]) => one + two > 0)).toBe(true);
  expect(seen.some(([full]) => full > 0)).toBe(true);

  const width = 320;
  const height = Math.round((width * 390) / 844);
  const tiles = await Promise.all(
    frames.map((frame) => sharp(frame).resize(width, height).toBuffer()),
  );
  const columns = 4;
  const rows = Math.ceil(tiles.length / columns);
  await sharp({
    create: { width: width * columns, height: height * rows, channels: 3, background: '#000' },
  })
    .composite(
      tiles.map((input, index) => ({
        input,
        left: (index % columns) * width,
        top: Math.floor(index / columns) * height,
      })),
    )
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(`${OUT}/lod-walk-${name}.jpg`);
}

test.describe.configure({ timeout: 600_000 });
/* One pixel per pixel: a twenty-second walk on a software renderer. */
test.use({ deviceScaleFactor: 1 });

test('Market Row by day and by night, through the levels of detail', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'One walk at the main size is the proof.');
  mkdirSync(OUT, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await walk(page, 11, 'day');
  await walk(page, 22, 'night');
  expect(errors).toEqual([]);
});
