/**
 * Renders film 4, "The World" (`WORLD_SHOTS`), a take a shot, frame by
 * frame, each in its own browser so a crash loses one take, never a batch:
 *
 *   nice npx tsx tools/film4/render.ts --shots skyline,market-row [--all]
 *     [--url http://127.0.0.1:5377] [--size 1280x720] [--again] [--stills-only] [--fast]
 *
 * Each shot runs in its own process under the machine's one render lock
 * (`flock /tmp/roomate-render-film4.lock`, film 4's own slot), its browser opened and closed inside.
 *
 * Takes land in `docs/films/takes/film4/<id>.mp4` and are kept: a take on
 * disk is skipped unless `--again`. `--stills-only` writes three frames a
 * shot (start, middle, end) to `docs/films/takes/film4/scout/` for checking
 * the framing before the render.
 *
 * The page's clock, frames and random numbers are taken over before it loads
 * (`tools/film2/pageClock.ts`): a frame is drawn only when stepped, a
 * thirtieth of a second apart, so a take renders the same every time. The
 * world warms until nothing is in flight, then `roomateWorldStart` starts
 * the lens (`apps/client/src/film4/WorldLens.tsx`). Software GL, offline:
 * nothing here says anything about a frame rate on a device.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, type Page } from '@playwright/test';
import { WORLD_SHOTS, worldShot, type WorldShot } from '../../packages/content/src/index.ts';
import { isBlank } from './blank.ts';
import { takeClock } from './pageClock.ts';

/** Cinematic, natively drawn: every frame rendered, none made up between. */
const FPS = 24;
/** `--fast`: the take stops here, seconds, and a failed shot is skipped rather than tried again. */
const FAST_SECONDS = 3.6;
const FFMPEG = '/usr/bin/ffmpeg';
export const TAKES = resolve('docs/films/takes/film4');

type Stepped = typeof globalThis & {
  __filmStep?: (ms?: number) => void;
  roomateWorldStart?: (atSeconds?: number) => void;
};

function option(args: readonly string[], name: string): string | undefined {
  const at = args.indexOf(`--${name}`);
  return at >= 0 ? args[at + 1] : undefined;
}

export function worldUrl(base: string, shot: WorldShot): string {
  return `${base}/${shot.page}?${shot.query}&film=world&shot=${shot.id}`;
}

async function step(page: Page, ms = 1000 / FPS): Promise<void> {
  await page.evaluate((m) => (globalThis as Stepped).__filmStep?.(m), ms);
}

async function quiet(page: Page, inFlight: { count: number }, forMs: number): Promise<void> {
  const deadline = Date.now() + 60_000;
  let still = 0;
  while (Date.now() < deadline) {
    still = inFlight.count > 0 ? 0 : still + 100;
    if (still >= forMs) return;
    await page.waitForTimeout(100);
  }
}

/** Steps the page until no file has been in flight for three seconds, never fewer than 90 frames. */
async function warm(page: Page, inFlight: { count: number }): Promise<void> {
  const deadline = Date.now() + 300_000;
  let frames = 0;
  let still = 0;
  while (Date.now() < deadline) {
    await step(page);
    frames += 1;
    await page.waitForTimeout(60);
    still = inFlight.count > 0 ? 0 : still + 60;
    if (frames >= 90 && still >= 3000) return;
  }
  throw new Error('The shot did not finish loading in five minutes.');
}

async function take(
  shot: WorldShot,
  base: string,
  size: readonly [number, number],
  stillsOnly: boolean,
): Promise<void> {
  const out = join(TAKES, `${shot.id}.mp4`);
  const frames = mkdtempSync(join(tmpdir(), 'roomate-film4-'));
  const browser = await chromium.launch({
    executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',
    args: [
      '--no-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });
  try {
    const context = await browser.newContext({
      viewport: { width: size[0], height: size[1] },
      deviceScaleFactor: 1,
    });
    await context.addInitScript({ content: `var __name = (f) => f; (${takeClock.toString()})();` });
    /* Picture only: every overlay (the game's interface, a harness's read-out) is hidden; the canvas stays. */
    await context.addInitScript({
      content: `document.addEventListener('DOMContentLoaded', () => {
        const style = document.createElement('style');
        style.textContent = 'body *:not(:has(canvas)):not(canvas) { visibility: hidden !important; }';
        document.head.appendChild(style);
      });`,
    });
    const page = await context.newPage();
    /* The heaviest pages (the city, the hospital) can take a while over one frame when both slots run. */
    page.setDefaultTimeout(120_000);
    const problems: string[] = [];
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') problems.push(m.text());
    });
    const inFlight = { count: 0 };
    page.on('request', () => (inFlight.count += 1));
    page.on('requestfinished', () => (inFlight.count -= 1));
    page.on('requestfailed', () => (inFlight.count -= 1));

    await page.goto(worldUrl(base, shot));
    await warm(page, inFlight);
    /* A page that fell over (the game's own error screen, a stale module) is never filmed. */
    const broken = problems.find(
      (p) => p.includes('does not provide an export') || p.includes('Failed to fetch dynamically'),
    );
    if (broken !== undefined) throw new Error(`The page did not load: ${broken.slice(0, 200)}`);
    const canvases = await page.evaluate(() => document.querySelectorAll('canvas').length);
    if (canvases === 0) throw new Error('The page drew no canvas.');
    const stale = problems.find((p) => p.includes('Outdated Optimize Dep'));
    if (stale !== undefined) throw new Error(`The page did not load: ${stale}`);
    await page.evaluate(() => (globalThis as Stepped).roomateWorldStart?.(0));

    const length = process.argv.includes('--fast')
      ? Math.min(shot.seconds, FAST_SECONDS)
      : shot.seconds;
    const total = Math.round(length * FPS);
    if (stillsOnly) {
      /* A quick look: the first frame, the middle and the end, the move started part-way. */
      mkdirSync(join(TAKES, 'scout'), { recursive: true });
      for (const [mark, at] of [
        ['a', 0],
        ['b', shot.seconds / 2],
        ['c', shot.seconds],
      ] as const) {
        await page.evaluate((s) => (globalThis as Stepped).roomateWorldStart?.(s), at);
        for (let i = 0; i < 3; i += 1) await step(page);
        if (inFlight.count > 0) await quiet(page, inFlight, 500);
        await page.screenshot({
          path: join(TAKES, 'scout', `${shot.id}-${mark}.jpg`),
          type: 'jpeg',
          quality: 85,
        });
      }
      for (const p of [...new Set(problems)].slice(0, 6))
        console.log(`${shot.id} page:`, p.slice(0, 200));
      return;
    }
    for (let frame = 0; frame < total; frame += 1) {
      await step(page);
      if (inFlight.count > 0) await quiet(page, inFlight, 300);
      await page.screenshot({ path: join(frames, `${String(frame).padStart(5, '0')}.png`) });
      if (frame % 48 === 0) console.log(`${shot.id}: frame ${String(frame)} of ${String(total)}`);
    }
    for (const p of [...new Set(problems)].slice(0, 6))
      console.log(`${shot.id} page:`, p.slice(0, 200));
    if (stillsOnly) return;
    mkdirSync(TAKES, { recursive: true });
    execFileSync(FFMPEG, [
      ...['-v', 'error', '-y', '-framerate', String(FPS), '-i', join(frames, '%05d.png')],
      ...['-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p'],
      ...['-g', String(FPS), '-bf', '0', '-r', String(FPS), '-movflags', '+faststart'],
      out,
    ]);
    if (isBlank(out, length)) {
      rmSync(out, { force: true });
      throw new Error('The take came out blank.');
    }
    console.log(`wrote ${out}`);
  } finally {
    await browser.close();
    rmSync(frames, { recursive: true, force: true });
  }
}

/** `--all` renders these first, so a film cut short still has its best places. */
const STRONGEST = [
  'harbour',
  'yachts',
  'mall-atrium',
  'airport-hall',
  'check-in',
  'gate',
  'cabin',
  'mall-atrium',
  'platform',
  'train',
  'saloon',
  'beach',
  'airport-front',
  'club',
  'concourse',
  'mall-entrance',
  'skyline',
  'market-row',
  'ward',
  'restaurant',
  'flat',
  'car',
];

/** Film 4's browser slot: one browser at a time, opened and closed inside the lock. */
const FILM4_LOCK = '/tmp/roomate-render-film4.lock';

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const base = option(args, 'url') ?? 'http://127.0.0.1:5377';
  const sizeAsked = option(args, 'size') ?? '1280x720';
  const [w = 1280, h = 720] = sizeAsked.split('x').map(Number);
  const stillsOnly = args.includes('--stills-only');
  const one = option(args, 'one');
  if (one !== undefined) {
    /* Inside the lock: one shot, one browser, opened and closed here. */
    const shot = worldShot(one);
    if (shot === undefined) throw new Error(`no shot ${one}`);
    if (shot.film3 !== undefined) {
      execFileSync(
        'npx',
        [
          ...['tsx', 'tools/film3/render.ts', '--url', base, '--size', sizeAsked],
          ...['--from', String(Math.round(shot.film3.from * 30))],
          ...['--to', String(Math.round(shot.film3.to * 30))],
          ...['--out', join(TAKES, `${one}.mp4`), '--clean'],
        ],
        { stdio: 'inherit' },
      );
      return;
    }
    await take(shot, base, [w, h], stillsOnly);
    return;
  }
  const again = args.includes('--again');
  const fast = args.includes('--fast');
  /* A second browser may run under the machine's shared lock, working the list from the other end. */
  const lock = option(args, 'lock') ?? FILM4_LOCK;
  const places = WORLD_SHOTS.filter((s) => s.film3 === undefined).map((s) => s.id);
  const ids = args.includes('--all')
    ? [
        ...new Set([
          ...(args.includes('--reverse') ? [...places].reverse() : STRONGEST),
          /* The places first, then the character moments from film 3's sets. */
          ...places,
          ...WORLD_SHOTS.map((s) => s.id),
        ]),
      ]
    : (option(args, 'shots') ?? '').split(',').filter((s) => s !== '');
  for (const id of ids) {
    const shot = worldShot(id);
    if (shot === undefined) {
      console.log(`no shot ${id}`);
      continue;
    }
    if (stillsOnly && shot.film3 !== undefined) continue;
    if (!stillsOnly && !again && existsSync(join(TAKES, `${id}.mp4`))) continue;
    const started = Date.now();
    /* A crash or a dev server that re-bundles mid-load: once more, from cold. */
    for (let attempt = 1; attempt <= (fast ? 1 : 2); attempt += 1) {
      try {
        execFileSync(
          'flock',
          [
            lock,
            ...['nice', '-n', '10', 'npx', 'tsx', 'tools/film4/render.ts', '--one', id],
            ...[
              '--url',
              base,
              '--size',
              sizeAsked,
              ...(stillsOnly ? ['--stills-only'] : []),
              ...(fast ? ['--fast'] : []),
            ],
          ],
          { stdio: 'inherit' },
        );
        break;
      } catch {
        console.log(`${id} failed (${String(attempt)})`);
      }
    }
    console.log(`${id}: ${String(Math.round((Date.now() - started) / 1000))} s`);
  }
}

await main();
