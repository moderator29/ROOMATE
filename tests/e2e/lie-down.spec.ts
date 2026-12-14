/**
 * Into bed means lying down: measured off the skeleton, not described.
 *
 * The founder reported it three times on 14 December: put to bed, his
 * raccoon knelt, and in the Mend the Boss stood on a ward bed. The `lie`
 * clip is a sleep on the knees, and the rig drew whatever it played. Now
 * the rig stages the lie itself (`restFit.ts`, `lieStage`): sit on the edge,
 * then lie back flat about the feet. This reads the angle from the hips to
 * the head off the posed skeleton — upright is 0, flat is 90 — while he is
 * in bed and again once he is up.
 *
 * It runs on the dev room preview, cued from here through
 * `window.__roomateRest`, so it measures the rig and the bed and nothing
 * about walking across the flat.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/sleep';
/** The shots go in the repository as JPEG; anything wider than 1280 is resized after. */
const JPEG = { type: 'jpeg', quality: 72 } as const;

/** Flat out on the back, give or take the curve of a raccoon. */
const LYING_DEG = 65;
/** Up again: standing straight. */
const UPRIGHT_DEG = 25;
/** Bed A's quilt is at 0.56 m; the hips must be on it, not under or over. */
const QUILT_Y = 0.56;

interface Read {
  readonly tilt: number;
  readonly hipY: number;
  readonly pose: string;
}

async function read(page: Page): Promise<Read> {
  return page.evaluate(() => {
    const s = window.__roomatePerf as
      { bodyTiltDeg?: number; bodyHipY?: number; bodyPose?: string } | undefined;
    return { tilt: s?.bodyTiltDeg ?? -1, hipY: s?.bodyHipY ?? -1, pose: s?.bodyPose ?? '' };
  });
}

async function cue(page: Page, to: 'down' | 'up'): Promise<void> {
  await page.evaluate((value) => {
    (globalThis as unknown as Record<string, unknown>)['__roomateRest'] = value;
  }, to);
}

test('a raccoon put to bed lies flat on it, and gets up again', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'The rig is the same at every size.');
  test.setTimeout(600_000);
  await mkdir(OUT, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.addInitScript(`window.__roomateRest = 'wait'`);
  await page.goto('/?room&debug=1&rest=bed-a&anim=lie');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await expect
    .poll(async () => (await read(page)).tilt, { timeout: 120_000 })
    .toBeGreaterThanOrEqual(0);
  expect((await read(page)).tilt, 'standing before bed').toBeLessThan(UPRIGHT_DEG);

  await cue(page, 'down');
  await expect
    .poll(async () => (await read(page)).tilt, { timeout: 120_000, intervals: [250] })
    .toBeGreaterThan(LYING_DEG);
  /* Settled, however slowly a cold page draws the last of the lie-back. */
  await expect
    .poll(async () => (await read(page)).hipY, { timeout: 30_000, intervals: [250] })
    .toBeLessThan(QUILT_Y + 0.35);
  await page.waitForTimeout(1500);
  const lying = await read(page);
  await page.screenshot({ path: `${OUT}/lying-${info.project.name}.jpg`, ...JPEG });
  expect(lying.tilt, 'flat on the bed').toBeGreaterThan(LYING_DEG);
  expect(lying.hipY, 'hips on the quilt, not through it').toBeGreaterThan(QUILT_Y - 0.05);
  expect(lying.hipY, 'hips on the quilt, not floating over it').toBeLessThan(QUILT_Y + 0.35);

  await cue(page, 'up');
  await expect
    .poll(async () => (await read(page)).tilt, { timeout: 120_000, intervals: [250] })
    .toBeLessThan(UPRIGHT_DEG);
  await page.waitForTimeout(1000);
  const up = await read(page);
  expect(up.hipY, 'back on the floor').toBeLessThan(QUILT_Y + 0.4);
  await page.screenshot({ path: `${OUT}/up-again-${info.project.name}.jpg`, ...JPEG });
  expect(errors, errors.join('\n')).toEqual([]);
});

/** Copied, not imported: a spec does not resolve the workspace packages. */
const MEND = 'mainland/riverside/market-row/block-i/the-mend';

/*
 * A patient placed on a ward bed — how `MendPeople` draws one — is born
 * lying, never stood on the pillow. The founder's photo of the Boss upright
 * on a Mend bed was exactly this case.
 */
/** Somebody born in a bed, shot whole and as a close crop round the bed. */
async function bornInBed(page: Page, url: string, name: string, size: string): Promise<void> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await expect
    .poll(async () => (await read(page)).tilt, { timeout: 120_000, intervals: [250] })
    .toBeGreaterThan(LYING_DEG);
  /* Past the duvet's reads and its pull up from the feet. */
  await page.waitForTimeout(4500);
  await page.screenshot({ path: `${OUT}/${name}-${size}.jpg`, ...JPEG });
  const viewport = page.viewportSize();
  if (viewport) {
    const width = Math.round(viewport.width * 0.5);
    const height = Math.round(viewport.height * 0.6);
    await page.screenshot({
      path: `${OUT}/${name}-crop-${size}.jpg`,
      ...JPEG,
      clip: {
        x: Math.round((viewport.width - width) / 2),
        y: Math.round((viewport.height - height) / 2),
        width,
        height,
      },
    });
  }
  expect(errors, errors.join('\n')).toEqual([]);
}

test('somebody placed on a ward bed starts lying on it, under the duvet', async ({
  page,
}, info) => {
  test.setTimeout(300_000);
  await mkdir(OUT, { recursive: true });
  await bornInBed(
    page,
    `/?room&debug=1&character=boss&rest=mend-bed-2&anim=lie&settled&place=${encodeURIComponent(MEND)}`,
    'mend-bed-2',
    info.project.name,
  );
});

test('asleep in the Flat 3B bed: the duvet over him, the room in the frame', async ({
  page,
}, info) => {
  test.setTimeout(300_000);
  await mkdir(OUT, { recursive: true });
  await bornInBed(
    page,
    '/?room&debug=1&rest=bed-a&anim=lie&settled',
    'flat-bed-a',
    info.project.name,
  );
});
