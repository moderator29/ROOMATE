/**
 * Renders a stretch of pitch film 1, "Meet the Roommates", frame by frame,
 * and encodes it as one segment:
 *
 *   nice npx tsx tools/film1/render.ts --from 0 --to 300 --out seg-00.mp4 \
 *     [--url http://127.0.0.1:5341] [--size 1280x720] [--dpr 1.5] [--every 1] [--query k=v]
 *
 *   nice npx tsx tools/film1/render.ts --peek 120,900,2400 --out stills/peek.jpg
 *
 * `--from` and `--to` are frames at 30 a second, `--to` not included. The
 * page is opened at the first frame of the set `--from` falls in and stepped
 * from there, so a segment is the same frame for frame however the film is
 * split. `--every 2` renders every other frame (the 15 fps preview). Each
 * segment is H.264 with a key frame every second and fixed settings, so the
 * segments join with `tools/film1/join.ts` without re-encoding.
 *
 * On a shared machine, `--lock <file>` works in turns (`tools/film/turns.ts`)
 * and keeps the page open between them. `--chunk 100` ends a turn after that
 * many kept frames and writes them as a part: `--out part-{at}.mp4`, `{at}`
 * being the part's first frame plus `--parts-from`.
 *
 * `--peek` is for looking, not for the film: it jumps to each frame, lets
 * the set settle and steps a few frames in, then takes a still. Anything
 * that carries state from frame to frame (a walk cycle's phase) can differ
 * from the full render there.
 *
 * The page's animation frames, clocks, CSS animations and random numbers
 * are taken over before it loads: a frame is drawn only when it is stepped,
 * and time moves a thirtieth of a second per frame. Rendering is software
 * GL, offline: nothing here says anything about a frame rate on a device.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { chromium, type Browser, type Page } from '@playwright/test';
import { blindDraws, mayGoBlind } from '../film/blind.ts';
import { Turns } from '../film/turns.ts';

const FPS = 30;
const FFMPEG = '/usr/bin/ffmpeg';

interface Options {
  readonly url: string;
  readonly from: number;
  readonly to: number;
  readonly out: string;
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
  readonly every: number;
  readonly peek: readonly number[];
  /** Extra page query, e.g. `weather=sleet`. */
  readonly query: string;
  /** The page and its query, without `step` and `at`: the main cut, or a slot take. */
  readonly page: string;
  /** Frames a peek steps through before its still: enough for a once-clip to reach its pose. */
  readonly lead: number;
  /** Draw every frame on the way to `from`, to check the undrawn way against. */
  readonly sighted: boolean;
  /** Turns on the shared render lock (`tools/film/turns.ts`), or null to run straight through. */
  readonly turns: Turns | null;
  /** Kept frames after which a turn ends and the frames so far are written as a part of their own. */
  readonly chunk: number;
  /** The number the first kept frame has within its set, for the parts' names. */
  readonly partsFrom: number;
}

function option(args: readonly string[], name: string): string | undefined {
  const at = args.indexOf(`--${name}`);
  return at >= 0 ? args[at + 1] : undefined;
}

function readOptions(args: readonly string[]): Options {
  const out = option(args, 'out');
  const peek = (option(args, 'peek') ?? '')
    .split(',')
    .filter((s) => s !== '')
    .map(Number);
  const from = Number(option(args, 'from') ?? 0);
  const to = Number(option(args, 'to') ?? 0);
  if (out === undefined || (peek.length === 0 && (!Number.isInteger(from) || to <= from))) {
    throw new Error('--out and either --from/--to (from < to) or --peek are required');
  }
  const lock = option(args, 'lock');
  const [width = 1280, height = 720] = (option(args, 'size') ?? '1280x720').split('x').map(Number);
  return {
    url: option(args, 'url') ?? 'http://127.0.0.1:5341',
    from,
    to,
    out: resolve(out),
    width,
    height,
    dpr: Number(option(args, 'dpr') ?? 1),
    every: Math.max(1, Number(option(args, 'every') ?? 1)),
    peek,
    query: option(args, 'query') ?? '',
    page: option(args, 'page') ?? 'film1.html',
    lead: Math.max(1, Number(option(args, 'lead') ?? 6)),
    sighted: args.includes('--sighted'),
    turns:
      lock === undefined ? null : new Turns({ lock, seconds: 420, hardSeconds: 480, rest: 300 }),
    partsFrom: Number(option(args, 'parts-from') ?? 0),
    chunk: Number(option(args, 'chunk') ?? Infinity),
  };
}

interface FilmControl {
  readonly sets: readonly { readonly id: string; readonly from: number; readonly to: number }[];
  go: (frame: number) => void;
  busy: () => boolean;
}
type Stepped = typeof globalThis & {
  roomateFilm?: FilmControl;
  __filmStep?: (count?: number) => void;
  __filmBlind?: boolean;
};

/**
 * Runs in the page before any of its scripts: a stepped clock, animation
 * frames only on a step, CSS animations moved by the step, and a seeded
 * random, so every run is the same. Timers stay real: loaders need them.
 */
function takeClock(): void {
  type Callback = (time: number) => void;
  const page = globalThis as unknown as {
    requestAnimationFrame: (cb: Callback) => number;
    cancelAnimationFrame: (id: number) => void;
    performance: { now: () => number };
    Date: DateConstructor;
    Math: Math;
    document: {
      getAnimations: () => { pause: () => void; currentTime: number | null; playState: string }[];
    };
    __filmStep?: (count?: number) => void;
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
  let seed = 0x1f1e2b1;
  page.Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const played = new WeakMap<object, number>();
  const ms = 1000 / 30;
  page.__filmStep = (count = 1) => {
    now += ms * count;
    const due = queue;
    queue = [];
    for (const { cb } of due) cb(now);
    for (const animation of page.document.getAnimations()) {
      if (animation.playState === 'finished') continue;
      animation.pause();
      const at = (played.get(animation) ?? -ms) + ms * count;
      played.set(animation, at);
      animation.currentTime = at;
    }
  };
}

/** Waits, on the real clock, until the set has loaded and the network is quiet. */
async function settle(page: Page, inFlight: { count: number }, turns: Turns | null): Promise<void> {
  let left = 300;
  let quiet = 0;
  while (left > 0) {
    await turns?.breathe();
    const began = Date.now();
    const busy = await page.evaluate(() => {
      const g = globalThis as Stepped;
      /* Suspended pieces only resolve on a drawn frame: keep the page drawing while it loads. */
      g.__filmStep?.();
      return g.roomateFilm?.busy() ?? true;
    });
    quiet = busy || inFlight.count > 0 ? 0 : quiet + 1;
    if (quiet >= 8) return;
    await page.waitForTimeout(250);
    left -= (Date.now() - began) / 1000;
  }
  throw new Error('The set did not finish loading in five minutes.');
}

/** One frame on: the film's frame, then the page's animation frames. */
async function step(page: Page, frame: number, count = 1, blind = false): Promise<void> {
  await page.evaluate(
    ([f, n, unseen]) => {
      const g = globalThis as Stepped;
      g.__filmBlind = unseen;
      g.roomateFilm?.go(f);
      g.__filmStep?.(n);
      g.__filmBlind = false;
    },
    [frame, count, blind] as const,
  );
}

function setOf(sets: FilmControl['sets'], frame: number): { from: number; to: number; id: string } {
  const s = frame / FPS;
  const found = sets.find((x) => s >= x.from && s < x.to) ?? sets[sets.length - 1];
  if (found === undefined) throw new Error('The film has no sets.');
  return found;
}

interface Opened {
  readonly browser: Browser;
  readonly page: Page;
  readonly inFlight: { count: number };
  readonly problems: string[];
  readonly sets: FilmControl['sets'];
  readonly turns: Turns | null;
}

/** A fresh browser on the film page, opened at `frame`, its clock taken over. */
async function open(options: Options, frame: number): Promise<Opened> {
  await options.turns?.take();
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
  const context = await browser.newContext({
    viewport: { width: options.width, height: options.height },
    deviceScaleFactor: options.dpr,
  });
  /* tsx names functions with a helper the page does not have: give it one. */
  await context.addInitScript({
    content: `var __name = (f) => f; (${takeClock.toString()})(); (${blindDraws.toString()})();`,
  });
  const page = await context.newPage();
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`);
  });
  const inFlight = { count: 0 };
  page.on('request', () => (inFlight.count += 1));
  page.on('requestfinished', () => (inFlight.count -= 1));
  page.on('requestfailed', () => (inFlight.count -= 1));
  const extra = options.query === '' ? '' : `&${options.query}`;
  const joiner = options.page.includes('?') ? '&' : '?';
  await page.goto(`${options.url}/${options.page}${joiner}step&at=${String(frame)}${extra}`);
  await page.waitForFunction(() => (globalThis as Stepped).roomateFilm !== undefined, null, {
    timeout: 120_000,
  });
  const sets = await page.evaluate(() => (globalThis as Stepped).roomateFilm?.sets ?? []);
  return { browser, page, inFlight, problems, sets, turns: options.turns };
}

/** One step, then a wait on the real clock if something started loading mid-set. */
async function advance(at: Opened, frame: number, count: number, blind = false): Promise<void> {
  await at.turns?.breathe();
  await step(at.page, frame, count, blind);
  if (
    at.inFlight.count > 0 ||
    (await at.page.evaluate(() => (globalThis as Stepped).roomateFilm?.busy() ?? false))
  ) {
    await settle(at.page, at.inFlight, at.turns);
  }
}

async function peek(options: Options): Promise<void> {
  const at = await open(options, options.peek[0] ?? 0);
  try {
    mkdirSync(dirname(options.out), { recursive: true });
    for (const frame of options.peek) {
      const lead = options.lead;
      await at.page.evaluate(
        (f) => (globalThis as Stepped).roomateFilm?.go(f),
        Math.max(0, frame - lead),
      );
      await settle(at.page, at.inFlight, at.turns);
      for (let f = Math.max(0, frame - lead); f <= frame; f += 1)
        await advance(at, f, 1, f < frame - 1);
      const path = options.out.replace(/\.jpg$/, `-${String(frame).padStart(5, '0')}.jpg`);
      await at.page.screenshot({ path, type: 'jpeg', quality: 88 });
      console.log(
        `peek ${String(frame)} (${(frame / FPS).toFixed(2)} s, ${setOf(at.sets, frame).id})`,
      );
    }
    for (const p of [...new Set(at.problems)].slice(0, 20)) console.log('page:', p.slice(0, 300));
  } finally {
    await at.browser.close();
  }
}

function seconds(since: number): string {
  return ((Date.now() - since) / 1000).toFixed(0);
}

/**
 * Renders frames `from` to `to` into `frames`. The page opens at the first
 * frame of the set `from` falls in and is stepped from there. If the browser
 * dies (a shared machine runs out of memory), a fresh one opens a second
 * before the lost frame, steps up to it, and the stretch carries on.
 */
async function renderFrames(options: Options, frames: string): Promise<number> {
  let shot = 0;
  let resume = -1;
  const started = Date.now();
  let written = 0;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const probe = await open(options, options.from);
    const setStart = Math.round(setOf(probe.sets, options.from).from * FPS);
    const first = resume < 0 ? setStart : Math.max(setStart, resume - FPS);
    let currentSet = setOf(probe.sets, first).id;
    try {
      await probe.page.evaluate((f) => (globalThis as Stepped).roomateFilm?.go(f), first);
      await settle(probe.page, probe.inFlight, probe.turns);
      const begin = resume < 0 ? options.from : resume;
      /* The preview steps only the frames it keeps, time moving their whole span at once. */
      const stride = options.every;
      for (let frame = first; frame < options.to; frame += frame < begin ? 1 : stride) {
        const set = setOf(probe.sets, frame).id;
        if (set !== currentSet) {
          currentSet = set;
          await probe.page.evaluate((f) => (globalThis as Stepped).roomateFilm?.go(f), frame);
          await settle(probe.page, probe.inFlight, probe.turns);
        }
        const blind = !options.sighted && mayGoBlind(frame, first, begin);
        await advance(probe, frame, frame < begin ? 1 : stride, blind);
        if (frame < begin) continue;
        await probe.page.screenshot({ path: join(frames, `${String(shot).padStart(5, '0')}.png`) });
        shot += 1;
        if (shot === 1) console.log(`first frame after ${seconds(started)} s`);
        resume = frame + stride;
        if (shot % 60 === 0) console.log(`frame ${String(frame)} (${String(shot)} shot)`);
        if (shot - written >= options.chunk || (options.turns?.spent() ?? false)) {
          /* The turn is over: the machine goes to the next in line before anything is encoded. */
          await options.turns?.give();
          if (Number.isFinite(options.chunk)) {
            encode(options, frames, written, shot);
            written = shot;
          }
          if (resume < options.to) await options.turns?.take();
        }
      }
      for (const p of [...new Set(probe.problems)].slice(0, 20))
        console.log('page:', p.slice(0, 300));
      console.log(`${String(shot)} frames shot in ${seconds(started)} s`);
      await options.turns?.give();
      if (shot > written) encode(options, frames, written, shot);
      return shot;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!/crash|closed|Target/i.test(message)) throw error;
      console.log(
        `browser lost at frame ${String(resume)}: reopening (${message.split('\n')[0] ?? ''})`,
      );
      if (resume < 0) resume = options.from;
    } finally {
      await probe.browser.close().catch(() => undefined);
    }
  }
  throw new Error('The browser kept dying: stopped after six tries.');
}

/**
 * Writes kept frames `from` to `to` as one file. In parts, each is named by
 * its first frame, counted from the frame its set starts at: `--out` holds
 * `{at}` where the number goes.
 */
function encode(options: Options, frames: string, from: number, to: number): void {
  const rate = FPS / options.every;
  const scale =
    options.dpr === 1
      ? []
      : ['-vf', `scale=${String(Math.round(options.width * options.dpr))}:-2:flags=lanczos`];
  const at = String(options.partsFrom + from).padStart(5, '0');
  const out = options.out.replace('{at}', at);
  const making = out.replace(/(\.\w+)$/, '.making$1');
  mkdirSync(dirname(out), { recursive: true });
  execFileSync(FFMPEG, [
    ...['-v', 'error', '-y', '-framerate', String(rate), '-start_number', String(from)],
    ...['-i', join(frames, '%05d.png'), '-frames:v', String(to - from), ...scale],
    ...['-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '17'],
    ...['-pix_fmt', 'yuv420p', '-g', String(rate), '-keyint_min', String(rate)],
    ...['-sc_threshold', '0', '-bf', '0', '-r', String(rate)],
    ...['-video_track_timescale', '15360', '-movflags', '+faststart', making],
  ]);
  /* Named only once it is whole, so a part on disk is always a good one. */
  renameSync(making, out);
  for (let f = from; f < to; f += 1) rmSync(join(frames, `${String(f).padStart(5, '0')}.png`));
  console.log(`wrote ${out}: ${String(to - from)} frames at ${String(rate)} fps`);
}

async function main(): Promise<void> {
  const options = readOptions(process.argv.slice(2));
  if (options.peek.length > 0) {
    await peek(options);
  } else {
    const frames = mkdtempSync(join(tmpdir(), 'roomate-film1-'));
    try {
      await renderFrames(options, frames);
    } finally {
      rmSync(frames, { recursive: true, force: true });
    }
  }
  await options.turns?.give();
}

await main();
