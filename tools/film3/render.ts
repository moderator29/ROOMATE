/**
 * Renders a stretch of pitch film 3, "Take Off", frame by frame, and
 * encodes it as one segment:
 *
 *   nice npx tsx tools/film3/render.ts --from 0 --to 180 --out seg-000.mp4 \
 *     [--url http://127.0.0.1:5173] [--size 1280x592] [--every 1] [--stills 90,120]
 *     [--stills-only] [--scout 900,2400] [--clean]
 *
 * `--from` and `--to` are frames at 30 a second, `--to` not included. The
 * page is opened at the first frame of the set `--from` falls in and stepped
 * from there, so a segment is the same frame for frame however the film is
 * split. `--every 2` renders every other frame (the 15 fps preview). Each
 * segment is H.264 with a key frame on its first frame and fixed settings,
 * so segments join with `tools/film3/join.ts` without re-encoding.
 *
 * The page's animation frames, clocks and random numbers are taken over
 * before it loads: a frame is drawn only when it is stepped, and time moves
 * a thirtieth of a second per frame. Rendering is software GL, offline:
 * nothing here says anything about a frame rate on a device.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { chromium, type Page } from '@playwright/test';

const FPS = 30;
const FFMPEG = '/usr/bin/ffmpeg';

interface Options {
  readonly url: string;
  readonly from: number;
  readonly to: number;
  readonly out: string;
  readonly width: number;
  readonly height: number;
  readonly every: number;
  readonly stills: readonly number[];
  readonly stillsOnly: boolean;
  /** Frames to look at quickly: each opened cold and stepped a few frames, never encoded. */
  readonly scout: readonly number[];
}

function option(args: readonly string[], name: string): string | undefined {
  const at = args.indexOf(`--${name}`);
  return at >= 0 ? args[at + 1] : undefined;
}

function readOptions(args: readonly string[]): Options {
  const out = option(args, 'out');
  const from = Number(option(args, 'from'));
  const to = Number(option(args, 'to'));
  if (out === undefined || !Number.isInteger(from) || !Number.isInteger(to) || to <= from) {
    throw new Error('--from <frame> --to <frame> --out <file.mp4> are required, from < to');
  }
  const [width = 1280, height = 592] = (option(args, 'size') ?? '1280x720').split('x').map(Number);
  return {
    url: option(args, 'url') ?? 'http://127.0.0.1:5173',
    from,
    to,
    out: resolve(out),
    width,
    height,
    every: Math.max(1, Number(option(args, 'every') ?? 1)),
    stills: (option(args, 'stills') ?? '')
      .split(',')
      .filter((s) => s !== '')
      .map(Number),
    stillsOnly: args.includes('--stills-only'),
    scout: (option(args, 'scout') ?? '')
      .split(',')
      .filter((x) => x !== '')
      .map(Number),
  };
}

/** The page's view of the film, as `apps/client/src/film3/FilmPage.tsx` offers it. */
interface FilmControl {
  readonly sets: readonly { readonly id: string; readonly from: number; readonly to: number }[];
  go: (frame: number) => void;
  busy: () => boolean;
}
type Stepped = typeof globalThis & {
  roomateFilm?: FilmControl;
  __filmStep?: () => void;
};

/**
 * Runs in the page before any of its scripts: a stepped clock, animation
 * frames only on a step, and a seeded random, so every run is the same.
 */
function takeClock(): void {
  type Callback = (time: number) => void;
  const page = globalThis as unknown as {
    requestAnimationFrame: (cb: Callback) => number;
    cancelAnimationFrame: (id: number) => void;
    performance: { now: () => number };
    Date: DateConstructor;
    Math: Math;
    __filmStep?: () => void;
  };
  let now = 1000;
  const start = Date.UTC(2026, 11, 18, 9, 0, 0);
  let queue: { id: number; cb: Callback }[] = [];
  let next = 1;
  page.requestAnimationFrame = (cb) => {
    next += 1;
    queue.push({ id: next, cb });
    return next;
  };
  page.cancelAnimationFrame = (id) => {
    queue = queue.filter((q) => q.id !== id);
  };
  page.performance.now = () => now;
  const RealDate = page.Date;
  const Fixed = function (this: unknown, ...args: unknown[]): Date | string {
    if (!(this instanceof Fixed)) return new RealDate(start + now).toString();
    return args.length === 0 ? new RealDate(start + now) : new RealDate(...(args as [number]));
  } as unknown as DateConstructor;
  Object.setPrototypeOf(Fixed, RealDate);
  Object.defineProperty(Fixed, 'prototype', { value: RealDate.prototype });
  Fixed.now = () => start + now;
  page.Date = Fixed;
  let seed = 0x2f6e2b1;
  page.Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  /*
   * The pre-roll before a stretch only has to run the scene, not draw it:
   * while `__skipDraw` is set, WebGL's draw calls do nothing, so stepping
   * from the set's start to a late chunk costs the logic and not the pixels.
   */
  const gl2 = (
    page as unknown as { WebGL2RenderingContext?: { prototype: Record<string, unknown> } }
  ).WebGL2RenderingContext;
  if (gl2 !== undefined) {
    for (const name of [
      'drawArrays',
      'drawElements',
      'drawArraysInstanced',
      'drawElementsInstanced',
    ]) {
      const real = gl2.prototype[name] as (...a: unknown[]) => void;
      gl2.prototype[name] = function (this: unknown, ...a: unknown[]): void {
        if ((page as unknown as { __skipDraw?: boolean }).__skipDraw === true) return;
        real.apply(this, a);
      };
    }
  }
  page.__filmStep = () => {
    now += 1000 / 30;
    const due = queue;
    queue = [];
    for (const { cb } of due) cb(now);
  };
}

/** Waits, on the real clock, until the set has loaded and the network is quiet. */
async function settle(page: Page, inFlight: { count: number }): Promise<void> {
  const deadline = Date.now() + 240_000;
  let quiet = 0;
  while (Date.now() < deadline) {
    const busy = await page.evaluate(() => (globalThis as Stepped).roomateFilm?.busy() ?? true);
    quiet = busy || inFlight.count > 0 ? 0 : quiet + 1;
    if (quiet >= 6) return;
    await page.waitForTimeout(250);
  }
  throw new Error('The set did not finish loading in four minutes.');
}

/** One frame on: the film's frame, then the page's animation frames. */
async function step(page: Page, frame: number): Promise<void> {
  await page.evaluate((f) => {
    const g = globalThis as Stepped;
    g.roomateFilm?.go(f);
    g.__filmStep?.();
  }, frame);
}

function setOf(sets: FilmControl['sets'], frame: number): { from: number; to: number; id: string } {
  const s = frame / FPS;
  const found = sets.find((x) => s >= x.from && s < x.to) ?? sets[sets.length - 1];
  if (found === undefined) throw new Error('The film has no sets.');
  return found;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.includes('--scout') && !args.includes('--from')) args.push('--from', '0', '--to', '1');
  const options = readOptions(args);
  const frames = mkdtempSync(join(tmpdir(), 'roomate-film3-'));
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
    });
    /* tsx names functions with a helper the page does not have: give it one. */
    await context.addInitScript({
      content: `var __name = (f) => f; (${takeClock.toString()})();`,
    });
    if (process.argv.includes('--clean')) {
      /* Picture only, for film 4's character moments: no captions, titles or card over it. */
      await context.addInitScript({
        content: `document.addEventListener('DOMContentLoaded', () => {
          const style = document.createElement('style');
          style.textContent = 'body *:not(:has(canvas)):not(canvas) { visibility: hidden !important; }';
          document.head.appendChild(style);
        });`,
      });
    }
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

    /* Open the page at the first frame of the set the stretch starts in. */
    /* The home city in sleet (`weatherNow.ts`): the flat's windows and the Row. */
    const probe = `${options.url}/film3.html?step&weather=${process.env.FILM3_WEATHER ?? 'sleet'}&at=${String(options.from)}`;
    await page.goto(probe);
    await page.waitForFunction(() => (globalThis as Stepped).roomateFilm !== undefined, null, {
      timeout: 120_000,
    });
    const sets = await page.evaluate(() => (globalThis as Stepped).roomateFilm?.sets ?? []);
    const first = Math.round(setOf(sets, options.from).from * FPS);
    await page.evaluate((f) => (globalThis as Stepped).roomateFilm?.go(f), first);
    await settle(page, inFlight);

    if (options.scout.length > 0) {
      for (const at of options.scout) {
        await page.evaluate((f) => (globalThis as Stepped).roomateFilm?.go(f), Math.max(0, at - 3));
        await settle(page, inFlight);
        for (let f = Math.max(0, at - 3); f <= at; f += 1) await step(page, f);
        await page.screenshot({
          path: options.out.replace(/\.mp4$/, `-s${String(at).padStart(5, '0')}.jpg`),
          type: 'jpeg',
          quality: 88,
        });
      }
      for (const p of problems.slice(0, 10)) console.log('page:', p.slice(0, 300));
      return;
    }

    const wanted = new Set(options.stills);
    let shot = 0;
    let currentSet = setOf(sets, first).id;
    for (let frame = first; frame < options.to; frame += 1) {
      const set = setOf(sets, frame).id;
      if (set !== currentSet) {
        currentSet = set;
        await page.evaluate((f) => (globalThis as Stepped).roomateFilm?.go(f), frame);
        await settle(page, inFlight);
      }
      /* Draw the set's first frames (lazy maps are made then) and the last second before the stretch. */
      const skip = frame > first + 15 && frame < options.from - 30;
      await page.evaluate((v) => {
        (globalThis as { __skipDraw?: boolean }).__skipDraw = v;
      }, skip);
      await step(page, frame);
      if (frame < options.from) continue;
      if (wanted.has(frame)) {
        await page.screenshot({
          path: options.out.replace(/\.mp4$/, `-f${String(frame).padStart(5, '0')}.jpg`),
          type: 'jpeg',
          quality: 90,
        });
      }
      if (options.stillsOnly) {
        if (frame >= Math.max(...options.stills)) break;
        continue;
      }
      if ((frame - options.from) % options.every !== 0) continue;
      await page.screenshot({ path: join(frames, `${String(shot).padStart(5, '0')}.png`) });
      shot += 1;
      if (shot % 30 === 0) console.log(`frame ${String(frame)} (${String(shot)} shot)`);
    }
    for (const p of problems.slice(0, 10)) console.log('page:', p.slice(0, 300));
    if (options.stillsOnly) return;

    mkdirSync(dirname(options.out), { recursive: true });
    const rate = FPS / options.every;
    execFileSync(FFMPEG, [
      '-v',
      'error',
      '-y',
      '-framerate',
      String(rate),
      '-i',
      join(frames, '%05d.png'),
      '-c:v',
      'libx264',
      '-preset',
      'slow',
      '-crf',
      '18',
      '-pix_fmt',
      'yuv420p',
      '-g',
      String(rate),
      '-keyint_min',
      String(rate),
      '-sc_threshold',
      '0',
      '-bf',
      '0',
      '-r',
      String(rate),
      '-video_track_timescale',
      '15360',
      '-movflags',
      '+faststart',
      options.out,
    ]);
    console.log(`wrote ${options.out}: ${String(shot)} frames at ${String(rate)} fps`);
  } finally {
    await browser.close();
    rmSync(frames, { recursive: true, force: true });
  }
}

await main();
