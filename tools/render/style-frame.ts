/**
 * Film a style frame one frame at a time on a controlled clock.
 *
 *   npx tsx tools/render/style-frame.ts --url http://127.0.0.1:5173/?frame=flat \
 *     --out docs/screens/style-frames/frame-1-flat.mp4 [--seconds 30] [--fps 30] \
 *     [--size 1280x592] [--stills 6,15,24] [--from 0] [--stills-only]
 *
 * Software GL cannot render the flat at 30 frames a second, so a live
 * recording stutters. Instead the page's `requestAnimationFrame` and
 * `performance.now` are replaced: each step advances the clock exactly one
 * frame and runs one render, and the frame is screenshotted. ffmpeg then
 * joins the frames into an H.264 MP4. This is an offline capture, never a
 * frame-rate claim. The page must expose `window.__styleFrame` with `ready`
 * and `reset()` (`apps/client/src/dev/styleFrame/StyleFrame.tsx`).
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { chromium } from '@playwright/test';

interface Options {
  readonly url: string;
  readonly out: string;
  readonly seconds: number;
  readonly fps: number;
  readonly width: number;
  readonly height: number;
  readonly stills: readonly number[];
  readonly from: number;
  /** Only the stills, each reached by setting the scene clock: for quick looks. */
  readonly stillsOnly: boolean;
}

function option(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : undefined;
}

function readOptions(args: readonly string[]): Options {
  const url = option(args, 'url');
  const out = option(args, 'out');
  if (url === undefined || out === undefined) throw new Error('--url and --out are required');
  const [width = 1280, height = 592] = (option(args, 'size') ?? '1280x592').split('x').map(Number);
  return {
    url,
    out,
    seconds: Number(option(args, 'seconds') ?? 30),
    fps: Number(option(args, 'fps') ?? 30),
    width,
    height,
    stills: (option(args, 'stills') ?? '')
      .split(',')
      .filter((part) => part !== '')
      .map(Number),
    from: Number(option(args, 'from') ?? 0),
    stillsOnly: args.includes('--stills-only'),
  };
}

/** The browser's frame callback, named here because tools build without the DOM types. */
type FrameCallback = (time: number) => void;

interface Stepper {
  __step?: (ms: number) => number;
  __styleFrame?: { ready: boolean; time: number; reset: () => void };
}

/** Takes the page's clock: from here on a frame happens only when stepped. */
function takeClock(): void {
  const page = globalThis as unknown as Stepper & {
    requestAnimationFrame: (callback: FrameCallback) => number;
    cancelAnimationFrame: (id: number) => void;
    performance: { now: () => number };
  };
  const queue: FrameCallback[] = [];
  let now = page.performance.now();
  page.requestAnimationFrame = (callback) => queue.push(callback);
  page.cancelAnimationFrame = () => undefined;
  page.performance.now = () => now;
  page.__step = (ms) => {
    now += ms;
    const due = queue.splice(0);
    for (const callback of due) callback(now);
    return due.length;
  };
}

async function main(): Promise<void> {
  const options = readOptions(process.argv.slice(2));
  const frames = mkdtempSync(join(tmpdir(), 'roomate-frames-'));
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
  try {
    const page = await browser.newPage({
      viewport: { width: options.width, height: options.height },
      deviceScaleFactor: 1,
    });
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    await page.goto(options.url);
    await page.waitForFunction(
      () => (globalThis as unknown as Stepper).__styleFrame?.ready === true,
      undefined,
      { timeout: 300_000, polling: 1000 },
    );
    // Textures and shaders finish on the real clock before it is taken.
    await page.waitForTimeout(8000);
    await page.evaluate(takeClock);
    await page.waitForTimeout(500);
    const ms = 1000 / options.fps;
    // A few frames to settle anything that eases in, then the scene starts.
    for (let i = 0; i < 20; i += 1)
      await page.evaluate((step) => (globalThis as unknown as Stepper).__step?.(step), ms);
    await page.evaluate((from) => {
      const control = (globalThis as unknown as Stepper).__styleFrame;
      if (control === undefined) return;
      control.reset();
      control.time = from;
    }, options.from);
    const stem = options.out.replace(/\.mp4$/, '');
    if (options.stillsOnly) {
      for (const second of options.stills) {
        await page.evaluate((at) => {
          const control = (globalThis as unknown as Stepper).__styleFrame;
          if (control !== undefined) control.time = at - 0.5;
        }, second);
        // Half a second of frames, so clips and seats have eased in.
        for (let i = 0; i < Math.round(options.fps / 2); i += 1) {
          await page.evaluate((step) => (globalThis as unknown as Stepper).__step?.(step), ms);
        }
        await page.screenshot({
          path: `${stem}-still-${String(second)}s.jpg`,
          type: 'jpeg',
          quality: 88,
        });
      }
      return;
    }
    const total = Math.round(options.seconds * options.fps);
    const stillFrames = new Set(
      options.stills.map((s) => Math.round((s - options.from) * options.fps)),
    );
    const stillsDir = dirname(options.out);
    for (let frame = 0; frame < total; frame += 1) {
      await page.evaluate((step) => (globalThis as unknown as Stepper).__step?.(step), ms);
      const path = join(frames, `${String(frame).padStart(5, '0')}.png`);
      await page.screenshot({ path });
      if (stillFrames.has(frame)) {
        const second = (options.from + frame / options.fps).toFixed(0);
        await page.screenshot({ path: `${stem}-still-${second}s.jpg`, type: 'jpeg', quality: 88 });
      }
      if (frame % 60 === 0) console.log(`frame ${String(frame)} of ${String(total)}`);
    }
    if (problems.length > 0) console.log(`page errors:\n${problems.join('\n')}`);
    mkdirSync(stillsDir, { recursive: true });
    execFileSync(
      '/usr/bin/ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-framerate',
        String(options.fps),
        '-i',
        join(frames, '%05d.png'),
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
    console.log(`${options.out}: ${String(total)} frames`);
  } finally {
    await browser.close();
    rmSync(frames, { recursive: true, force: true });
  }
}

await main();
