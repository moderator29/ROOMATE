/**
 * One still of one dev page: `SHOT_URL` (path and query), stepped
 * `SHOT_STEP` seconds through `window.roomateStep` when the page has it,
 * saved to `SHOT_OUT` (a .jpg path; the viewport size is added before the
 * extension). For lookbooks and contact sheets: one page per run, so a
 * software renderer never runs out of memory across many loads.
 *
 * With `SHOT_FRAMES` set, after the step it saves that many frames a
 * thirtieth of a second apart into `SHOT_OUT` as a folder
 * (`frame-0001.jpg` on), for a clip of real motion.
 */

import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { test } from '@playwright/test';

/** The dev pages' stepped clock (`apps/client/src/dev/Stepper.tsx`). */
type Stepped = Window & { roomateStep?: (seconds: number) => void };

test('one still', async ({ page }, info) => {
  const url = process.env['SHOT_URL'];
  const out = process.env['SHOT_OUT'];
  test.skip(url === undefined || out === undefined, 'SHOT_URL and SHOT_OUT name the still');
  test.setTimeout(Number(process.env['SHOT_FRAMES'] ?? '0') > 0 ? 2_400_000 : 600_000);
  const size = `${String(info.project.use.viewport?.width ?? 0)}x${String(info.project.use.viewport?.height ?? 0)}`;
  const path = (out ?? '').replace(/\.jpg$/, `-${size}.jpg`);
  await mkdir(dirname(path), { recursive: true });
  await page.goto(url ?? '/');
  await page.waitForTimeout(Number(process.env['SHOT_WAIT'] ?? '8000'));
  const step = Number(process.env['SHOT_STEP'] ?? '0');
  if (step > 0) {
    await page.waitForFunction(() => typeof (window as Stepped).roomateStep === 'function', null, {
      timeout: 120_000,
    });
    await page.evaluate((seconds) => {
      (window as Stepped).roomateStep?.(seconds);
    }, step);
    await page.waitForTimeout(1500);
  }
  const frames = Number(process.env['SHOT_FRAMES'] ?? '0');
  if (frames <= 0) {
    await page.screenshot({ path, type: 'jpeg', quality: 92 });
    return;
  }
  const folder = (out ?? '').replace(/\.jpg$/, `-${size}`);
  await mkdir(folder, { recursive: true });
  for (let i = 1; i <= frames; i += 1) {
    await page.evaluate(() => {
      (window as Stepped).roomateStep?.(1 / 30);
    });
    await page.screenshot({
      path: `${folder}/frame-${String(i).padStart(4, '0')}.jpg`,
      type: 'jpeg',
      quality: 90,
    });
  }
});
