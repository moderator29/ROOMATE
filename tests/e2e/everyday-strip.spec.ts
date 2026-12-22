/**
 * An everyday action, proved in frames: the founder's complaint of
 * 22 December is how raccoons do things, and one still cannot show a paw
 * closing on a bottle and the bottle reaching a mouth.
 *
 * Each raccoon in turn on the bench (`/everyday.html`), one clip each, stepped on the
 * page's own held clock to the seconds asked for, from a camera aimed at his
 * head and paw. Frames go to `docs/screens/everyday/` at the upright phone
 * size, to be laid side by side and looked at.
 *
 *   EVERYDAY_JOBS='drink-bottle-grand|boss|0.5,2.4,5.1;drink-bottle-nervy|student|0.6,3.9' \
 *     pnpm exec playwright test tests/e2e/everyday-strip.spec.ts --project=phone-upright
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

/** The bench's own handle (`apps/client/src/everyday/main.tsx`), as this file needs it. */
interface Bench {
  play: (clip: string | null) => void;
  cast: (who: string) => void;
  line: (line: string) => void;
  ready: () => boolean;
  find: () => { head: number[]; paw: number[]; top: number };
  look: (from: readonly number[], at: readonly number[], fov?: number) => void;
}
declare global {
  interface Window {
    roomateEveryday?: Bench;
  }
}

const OUT = process.env['EVERYDAY_OUT'] ?? 'docs/screens/everyday';
/** `clip|who|seconds,seconds;...`: every raccoon asked for, on the one page load. */
const JOBS = (process.env['EVERYDAY_JOBS'] ?? 'drink-bottle|boss|0.4,0.9,2.3,3.4,4.6,5.6,7.9,9.3')
  .split(';')
  .map((job) => {
    const [clip = '', who = '', at = ''] = job.split('|');
    return { clip, who, at: at.split(',').map(Number) };
  });
/** Where the camera stands from his head, metres: to his left, level, in front. */
const FROM = (process.env['EVERYDAY_FROM'] ?? '1.05,0.22,2.9').split(',').map(Number);
/** What it looks at, off his head, and how wide: whole upper body by default, a paw when asked. */
const LOOK = (process.env['EVERYDAY_LOOK'] ?? '0.02,-0.15,0.12').split(',').map(Number);
const FOV = Number(process.env['EVERYDAY_FOV'] ?? '26.5');
const TAG = process.env['EVERYDAY_TAG'] ?? '';

test('an everyday action, frame by frame', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone-upright', 'a strip, shot once at the main size');
  test.setTimeout(170_000);
  await mkdir(OUT, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.clock.install();
  await page.goto(`/everyday.html?who=${JOBS[0]?.who ?? 'boss'}`);
  for (const [turn, { clip, who, at }] of JOBS.entries()) {
    if (turn > 0) {
      await page.evaluate((id) => window.roomateEveryday?.cast(id), who);
      await page.clock.resume();
    }
    await page.waitForFunction(() => window.roomateEveryday?.ready() === true, null, {
      timeout: 120_000,
      polling: 500,
    });
    await strip(page, clip, who, at);
  }
  expect(errors).toEqual([]);
});

/** Plays his clip on the held clock and shoots him at each of `seconds`. */
async function strip(
  page: Page,
  clip: string,
  who: string,
  seconds: readonly number[],
): Promise<void> {
  /* A second of his idle, so the pose under the clip is a standing one. */
  await page.clock.runFor(600);
  const { head } = await page.evaluate(
    () => window.roomateEveryday?.find() ?? { head: [0, 0.8, 0] },
  );
  const at = head.map((v, i) => v + (LOOK[i] ?? 0));
  await page.evaluate(({ from, to, fov }) => window.roomateEveryday?.look(from, to, fov), {
    from: at.map((v, i) => v + (FROM[i] ?? 0)),
    to: at,
    fov: FOV,
  });
  /* Well ahead of the page's clock: on a slow machine the round trip alone takes seconds. */
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 20_000));
  await page.evaluate((id) => window.roomateEveryday?.play(id), clip);
  /* The frame with no clip, then the frame that starts it. */
  await page.clock.runFor(50);
  let now = 0;
  for (const [i, second] of seconds.entries()) {
    const ahead = Math.max(0, Math.round((second - now) * 1000));
    if (ahead > 68) await page.clock.fastForward(ahead - 68);
    await page.clock.runFor(Math.min(68, ahead));
    now = second;
    await page.screenshot({
      path: `${OUT}/${clip}-${who}${TAG}-${String(i + 1)}-${second.toFixed(1)}s.jpg`,
      type: 'jpeg',
      quality: 82,
    });
  }
}
