/**
 * Renders one shot of pitch film 2, "The City Never Sleeps"
 * (`PITCH2_SHOTS`), frame by frame, and encodes it as one segment:
 *
 *   nice npx tsx tools/film2/render.ts --shot hero-corner --out seg/hero-corner.mp4 \
 *     [--url http://127.0.0.1:5173] [--size 1280x592] [--every 1] [--stills 2,7.5]
 *     [--stills-only] [--cut-only] [--frames 330:660]
 *
 * `--frames a:b` draws only frames a to b - 1 into the segment, running the
 * page on unseen up to a: a long shot is rendered in chunks, one short
 * browser run each, and the chunks joined (`chunks.ts`).
 *
 * `--cut-only` draws every frame only where the cut (`edit.ts`) uses the
 * shot, with a little to spare; elsewhere the page runs on in steps of seven
 * frames (under the quarter second a ride's clock will take in one go) and
 * the segment holds its last picture, so it keeps the shot's timing.
 *
 * The shot's page is opened with its own query and `&filmhold=1`, so the
 * shot's clock waits on its first frame while the world loads. The page's
 * animation frames, clocks and random numbers are taken over before it
 * loads (`pageClock.ts`): a frame is drawn only when it is stepped, and time
 * moves a thirtieth of a second per frame, so a shot renders the same every
 * time. Before each frame is shot the renderer waits for any file still in
 * flight, so a building that streams in mid-move is never caught half drawn.
 *
 * Over the picture: the shot's location title (`titles.ts`) and, in a
 * gameplay shot, the thumb on the stick (`thumb.ts`), drawn in the page in
 * the game's own type and colours. Stills are named by second:
 * `<out>-t007.5.jpg`. Rendering is software GL, offline: nothing here says
 * anything about a frame rate on a device.
 */

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { chromium, type Page } from '@playwright/test';
import { pitch2Shot, type Pitch2Shot } from '../../packages/content/src/index.ts';
import { shotLines } from '../../apps/client/src/film/lines.ts';
import { takeClock } from './pageClock.ts';
import { drawOverlay, overlayScript } from './overlay.ts';
import { EDIT } from './edit.ts';
import { momentsOf, titleOf } from './titles.ts';

const FPS = 30;
const FFMPEG = '/usr/bin/ffmpeg';

interface Options {
  readonly url: string;
  readonly shot: Pitch2Shot;
  readonly out: string;
  readonly width: number;
  readonly height: number;
  readonly every: number;
  readonly stills: readonly number[];
  readonly stillsOnly: boolean;
  readonly cutOnly: boolean;
  /** The frames drawn, `[from, to)`; the whole shot when not asked. */
  readonly frames: readonly [number, number] | null;
}

function option(args: readonly string[], name: string): string | undefined {
  const at = args.indexOf(`--${name}`);
  return at >= 0 ? args[at + 1] : undefined;
}

function readOptions(args: readonly string[]): Options {
  const out = option(args, 'out');
  const id = option(args, 'shot');
  const shot = id === undefined ? undefined : pitch2Shot(id);
  if (out === undefined || shot === undefined) {
    throw new Error('--shot <id from PITCH2_SHOTS> --out <file.mp4> are required');
  }
  const [width = 1280, height = 592] = (option(args, 'size') ?? '1280x720').split('x').map(Number);
  return {
    url: option(args, 'url') ?? 'http://127.0.0.1:5173',
    shot,
    out: resolve(out),
    width,
    height,
    every: Math.max(1, Number(option(args, 'every') ?? 1)),
    stills: (option(args, 'stills') ?? '')
      .split(',')
      .filter((s) => s !== '')
      .map(Number),
    stillsOnly: args.includes('--stills-only'),
    cutOnly: args.includes('--cut-only'),
    frames: framesOption(option(args, 'frames')),
  };
}

function framesOption(text: string | undefined): readonly [number, number] | null {
  if (text === undefined) return null;
  const [a, b] = text.split(':').map(Number);
  if (a === undefined || b === undefined || !Number.isInteger(a) || !Number.isInteger(b) || b <= a)
    throw new Error('--frames wants from:to, whole frames, to after from');
  return [a, b];
}

/** The shot's page and query: the place, the hour, the season, held on frame one. */
export function shotUrl(base: string, shot: Pitch2Shot): string {
  if (shot.stage === 'card') return `${base}/${shot.page}?shot=${shot.id}&${shot.query}`;
  /* The game's own page goes straight into play (`app/App.tsx`), never the title screen. */
  const play = shot.page === 'index.html' ? 'play&' : '';
  const film = shot.stage === 'play' ? '' : `film=pitch2&shot=${shot.id}&filmhold=1&`;
  return `${base}/${shot.page}?${play}${film}${shot.query}`;
}

type Stepped = typeof globalThis & {
  __filmStep?: (ms?: number) => void;
  roomateFilmStart?: (fromMs?: number) => void;
};

async function step(page: Page, frames = 1): Promise<void> {
  await page.evaluate((ms) => (globalThis as Stepped).__filmStep?.(ms), (frames * 1000) / FPS);
}

/** Frames run on unseen at once outside the cut: 0.23 s, under a ride clock's quarter second. */
const RUN_ON = 7;
/** Seconds drawn either side of a piece the cut uses. */
const SPARE_S = 0.6;

/** Whether the cut uses this moment of the shot (or no cut was asked for). */
function inCut(shotId: string, t: number, cutOnly: boolean): boolean {
  if (!cutOnly) return true;
  return EDIT.some((p) => p.shot === shotId && t >= p.from - SPARE_S && t <= p.to + SPARE_S);
}

/** Waits, on the real clock, for every file in flight; at most a minute. */
async function quiet(page: Page, inFlight: { count: number }, forMs: number): Promise<void> {
  const deadline = Date.now() + 60_000;
  let still = 0;
  while (Date.now() < deadline) {
    still = inFlight.count > 0 ? 0 : still + 100;
    if (still >= forMs) return;
    await page.waitForTimeout(100);
  }
}

/**
 * Lets the world load with the shot held on its first frame: steps the
 * page (traffic, snow and loaders need frames) until no file has been in
 * flight for three seconds, and never fewer than 90 frames.
 */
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

function stillName(out: string, seconds: number): string {
  return out.replace(/\.mp4$/, `-t${seconds.toFixed(1).padStart(5, '0')}.jpg`);
}

async function main(): Promise<void> {
  const options = readOptions(process.argv.slice(2));
  const { shot } = options;
  const frames = mkdtempSync(join(tmpdir(), 'roomate-film2-'));
  const bundled = '/opt/pw-browsers/chromium';
  const browser = await chromium.launch({
    ...(existsSync(bundled) ? { executablePath: bundled } : {}),
    args: [
      '--no-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });
  try {
    const context = await browser.newContext({
      viewport: { width: options.width, height: options.height },
      deviceScaleFactor: 1,
      hasTouch: shot.stage === 'play',
    });
    /* tsx names functions with a helper the page does not have: give it one. */
    await context.addInitScript({ content: `var __name = (f) => f; (${takeClock.toString()})();` });
    await context.addInitScript({
      content: `var __name = (f) => f; (${overlayScript.toString()})();`,
    });
    const page = await context.newPage();
    const problems: string[] = [];
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') problems.push(m.text());
    });
    const inFlight = { count: 0 };
    page.on('request', () => (inFlight.count += 1));
    page.on('requestfinished', () => (inFlight.count -= 1));
    page.on('requestfailed', () => (inFlight.count -= 1));

    await page.goto(shotUrl(options.url, shot));
    /* A card's clock starts when it mounts: it is not stepped until its first frame. */
    if (shot.stage === 'card') await quiet(page, inFlight, 3000);
    else await warm(page, inFlight);
    /*
     * A dev server that re-bundles its dependencies mid-load answers 504 and
     * the page never mounts: a black segment. Fail, so the shot is retried.
     */
    const stale = problems.find((p) => p.includes('Outdated Optimize Dep'));
    if (stale !== undefined) throw new Error(`The page did not load: ${stale}`);
    await page.evaluate(() => (globalThis as Stepped).roomateFilmStart?.(0));

    const total = Math.round(shot.seconds * FPS);
    const wanted = new Map(options.stills.map((s) => [Math.round(s * FPS), s]));
    const last = Math.max(...wanted.keys(), 0);
    const title = titleOf(shot.id);
    const lines = shotLines(shot);
    let shotCount = 0;
    let held: string | null = null;
    const [first, end] = options.frames ?? [0, total];
    /* Up to the chunk: the page runs on unseen, in steps under a ride clock's quarter second. */
    let start = 0;
    while (start < first) {
      const ahead = Math.min(RUN_ON, first - start);
      await step(page, ahead);
      start += ahead;
    }
    if (inFlight.count > 0) await quiet(page, inFlight, 1000);
    for (let frame = first; frame < Math.min(total, end); frame += 1) {
      const t = (frame + 1) / FPS;
      const ahead = Math.min(RUN_ON, Math.min(total, end) - frame);
      if (
        held !== null &&
        !wanted.has(frame) &&
        !inCut(shot.id, t, options.cutOnly) &&
        !inCut(shot.id, (frame + ahead) / FPS, options.cutOnly)
      ) {
        /* Outside the cut: run on unseen, and hold the last picture for the timing. */
        await step(page, ahead);
        if (inFlight.count > 0) await quiet(page, inFlight, 300);
        for (let k = 0; k < ahead; k += 1) {
          if ((frame + k) % options.every !== 0) continue;
          copyFileSync(held, join(frames, `${String(shotCount).padStart(5, '0')}.png`));
          shotCount += 1;
        }
        frame += ahead - 1;
        continue;
      }
      await drawOverlay(page, shot, title, lines, momentsOf(shot.id), t, options.height);
      await step(page);
      if (inFlight.count > 0) await quiet(page, inFlight, 300);
      const still = wanted.get(frame);
      if (still !== undefined) {
        await page.screenshot({ path: stillName(options.out, still), type: 'jpeg', quality: 90 });
      }
      if (options.stillsOnly) {
        if (frame >= last) break;
        continue;
      }
      if (frame % options.every !== 0) continue;
      held = join(frames, `${String(shotCount).padStart(5, '0')}.png`);
      await page.screenshot({ path: held });
      shotCount += 1;
      if (shotCount % 60 === 0)
        console.log(`${shot.id}: frame ${String(frame)} of ${String(total)}`);
    }
    for (const p of [...new Set(problems)].slice(0, 10)) console.log('page:', p.slice(0, 300));
    if (options.stillsOnly) return;

    mkdirSync(dirname(options.out), { recursive: true });
    const rate = FPS / options.every;
    execFileSync(FFMPEG, [
      ...['-v', 'error', '-y', '-framerate', String(rate), '-i', join(frames, '%05d.png')],
      ...['-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p'],
      ...['-g', String(rate), '-bf', '0', '-r', String(rate), '-movflags', '+faststart'],
      options.out,
    ]);
    console.log(`wrote ${options.out}: ${String(shotCount)} frames at ${String(rate)} fps`);
  } finally {
    await browser.close();
    rmSync(frames, { recursive: true, force: true });
  }
}

await main();
