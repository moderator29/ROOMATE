/**
 * Render pitch film 1, or any range of its frames, one frame at a time.
 *
 *   npx tsx tools/render/film.ts --out docs/pitch/film-1.mp4 \
 *     [--from 0] [--to <frame>] [--fps 30] [--size 1280x592] \
 *     [--base http://127.0.0.1:5291] [--stills 12.5,40] [--stills-only] [--reel morning]
 *
 * `--from` and `--to` are frames of the whole film at `--fps`, the end left
 * out. Each reel the range touches is opened on its own page and always
 * played from its own first frame, the frames before the range stepped but
 * not kept, so any split renders the same pixels: run ranges on separate
 * machines and join them with ffmpeg's concat demuxer (`-c copy`).
 *
 * The page's clocks are taken: `requestAnimationFrame`, `performance.now`,
 * `Date.now`, timers and CSS animations all move exactly one frame per step.
 * This is an offline capture, never a frame-rate claim.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { chromium, type Page } from '@playwright/test';
import { FILM_1, reelStarts } from '../../packages/content/src/index.ts';
import { takeClocks, type Stepper } from './pageClock.ts';

interface Options {
  readonly out: string;
  readonly base: string;
  readonly fps: number;
  readonly width: number;
  readonly height: number;
  readonly from: number;
  readonly to: number;
  readonly stills: readonly number[];
  readonly stillsOnly: boolean;
  /** With `--reel`, `--stills` are seconds into that reel rather than the film. */
  readonly reel: string | undefined;
}

function option(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : undefined;
}

function readOptions(args: readonly string[]): Options {
  const out = option(args, 'out');
  if (out === undefined) throw new Error('--out is required');
  const fps = Number(option(args, 'fps') ?? 30);
  const [width = 1280, height = 592] = (option(args, 'size') ?? '1280x592').split('x').map(Number);
  const total = Math.round(FILM_1.reels.reduce((sum, reel) => sum + reel.seconds, 0) * fps);
  return {
    out,
    base: option(args, 'base') ?? 'http://127.0.0.1:5291',
    fps,
    width,
    height,
    from: Number(option(args, 'from') ?? 0),
    to: Math.min(total, Number(option(args, 'to') ?? total)),
    stills: (option(args, 'stills') ?? '')
      .split(',')
      .filter((part) => part !== '')
      .map(Number),
    stillsOnly: args.includes('--stills-only'),
    reel: option(args, 'reel'),
  };
}

async function step(page: Page, ms: number): Promise<void> {
  await page.evaluate((by) => (globalThis as unknown as Stepper).__step?.(by), ms);
}

async function openReel(page: Page, base: string, id: string): Promise<void> {
  await page.goto(`${base}/?film=1&reel=${id}`);
  await page.waitForFunction(
    () => (globalThis as unknown as Stepper).__styleFrame?.ready === true,
    undefined,
    { timeout: 300_000, polling: 1000 },
  );
  /* Textures and shaders finish on the real clock before it is taken. */
  await page.waitForTimeout(8000);
  await page.evaluate(takeClocks);
}

async function main(): Promise<void> {
  const options = readOptions(process.argv.slice(2));
  const ms = 1000 / options.fps;
  const starts = reelStarts(FILM_1).map((s) => Math.round(s * options.fps));
  const frames = mkdtempSync(join(tmpdir(), 'roomate-film-'));
  const stem = options.out.replace(/\.mp4$/, '');
  mkdirSync(dirname(options.out), { recursive: true });
  const browser = await chromium.launch({
    ...(existsSync('/opt/pw-browsers/chromium')
      ? { executablePath: '/opt/pw-browsers/chromium' }
      : {}),
    args: [
      '--no-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });
  const problems: string[] = [];
  try {
    const page = await browser.newPage({
      viewport: { width: options.width, height: options.height },
      deviceScaleFactor: 1,
    });
    page.on('pageerror', (error) => problems.push(error.message));
    const reelAt =
      options.reel === undefined ? -1 : FILM_1.reels.findIndex((r) => r.id === options.reel);
    const offset = reelAt < 0 ? 0 : (starts[reelAt] ?? 0);
    const stillFrames = new Set(options.stills.map((s) => Math.round(s * options.fps) + offset));
    for (const [index, reel] of FILM_1.reels.entries()) {
      const first = starts[index] ?? 0;
      const count = Math.round(reel.seconds * options.fps);
      const wanted = options.stillsOnly
        ? [...stillFrames].filter((f) => f >= first && f < first + count)
        : [];
      if (
        options.stillsOnly
          ? wanted.length === 0
          : first + count <= options.from || first >= options.to
      ) {
        continue;
      }
      await openReel(page, options.base, reel.id);
      for (let i = 0; i < 20; i += 1) await step(page, ms);
      await page.evaluate(() => {
        (globalThis as unknown as Stepper).__styleFrame?.reset();
      });
      if (options.stillsOnly) {
        /* A quick look: jump near each still and settle, rather than play the reel. */
        for (const frame of wanted.sort((a, b) => a - b)) {
          const local = (frame - first) / options.fps;
          await page.evaluate((at) => {
            const clock = (globalThis as unknown as Stepper).__styleFrame;
            if (clock !== undefined) clock.time = Math.max(0, at - 0.5);
          }, local);
          for (let i = 0; i < Math.round(options.fps / 2); i += 1) await step(page, ms);
          await page.screenshot({
            path: `${stem}-${reel.id}-${local.toFixed(1)}s.jpg`,
            type: 'jpeg',
            quality: 88,
          });
          console.log(`still ${reel.id} ${local.toFixed(1)}s`);
        }
        continue;
      }
      const last = Math.min(first + count, options.to);
      for (let frame = first; frame < last; frame += 1) {
        await step(page, ms);
        if (frame < options.from) continue;
        await page.screenshot({
          path: join(frames, `${String(frame - options.from).padStart(6, '0')}.png`),
        });
        if (stillFrames.has(frame)) {
          await page.screenshot({
            path: `${stem}-still-${(frame / options.fps).toFixed(1)}s.jpg`,
            type: 'jpeg',
            quality: 88,
          });
        }
        if ((frame - first) % 60 === 0) {
          console.log(
            `${reel.id}: frame ${String(frame)} (${String(options.from)} to ${String(options.to)})`,
          );
        }
      }
    }
    if (problems.length > 0) console.log(`page errors:\n${problems.join('\n')}`);
    if (options.stillsOnly) return;
    execFileSync(
      '/usr/bin/ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-framerate',
        String(options.fps),
        '-i',
        join(frames, '%06d.png'),
        '-c:v',
        'libx264',
        '-preset',
        'slow',
        '-crf',
        '20',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        options.out,
      ],
      { stdio: 'inherit' },
    );
    console.log(`${options.out}: frames ${String(options.from)} to ${String(options.to)}`);
  } finally {
    await browser.close();
    rmSync(frames, { recursive: true, force: true });
  }
}

await main();
