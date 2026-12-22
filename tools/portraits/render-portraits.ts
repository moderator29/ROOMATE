/**
 * Render a real portrait of every raccoon, from the real models.
 *
 * `pnpm portraits`. One command, no credits, no new art: it drives the
 * portrait booth at `apps/client/portrait.html` — see
 * `apps/client/src/portrait/main.ts` for the camera, the lights and the pose
 * — and writes two PNGs per raccoon into
 * `apps/client/public/assets/portraits/`.
 *
 * Why offline and not in the game: the interface shows a raccoon's face in a
 * dozen places, at 40 to 88 pixels, in rows that scroll. Twenty live WebGL
 * canvases on a phone is not a trade anybody would make, and a picture that
 * was rendered once is the same picture on every device.
 *
 * It is deterministic. Nothing here samples a clock or a random number: the
 * booth poses the idle clip at fixed times and renders the tallest sample, so
 * re-running the tool on an unchanged model rewrites the same bytes. That is
 * what makes the committed PNGs reviewable — a diff means a model changed.
 *
 * `pnpm portraits --moods` draws the other set: every head again in each of
 * `MOOD_FACES`, with the game's own face on it, into `portraits/moods/`.
 *
 * Add a raccoon by giving him a `model` in `packages/content/characters.ts`
 * and running this again; the booth reports the cast, so there is no second
 * list to keep.
 */

import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from '@playwright/test';
import sharp from 'sharp';

/** A port of our own, so a dev server somebody else is using is left alone. */
const PORT = 5181;
/** `PORTRAIT_BOOTH=<origin>` reuses a dev server already running instead of starting one. */
const BOOTH = process.env['PORTRAIT_BOOTH'];
const PAGE_URL = `${BOOTH ?? `http://localhost:${String(PORT)}`}/portrait.html`;
/** `pnpm portraits <id> ...` renders only those raccoons; none named renders the cast. */
const ASKED = process.argv.slice(2);
const MOODS = ASKED.includes('--moods');
const ONLY = ASKED.filter((one) => one !== '--moods');

const OUT_DIR = fileURLToPath(
  new URL('../../apps/client/public/assets/portraits/', import.meta.url),
);
const REPO = fileURLToPath(new URL('../../', import.meta.url));

/**
 * Software rendering, because nothing we run this on has a GPU, and the one
 * Chromium this image ships rather than a second download — the same choice
 * `playwright.config.ts` makes, for the same reasons.
 */
const CHROMIUM_ARGS = [
  '--no-sandbox',
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
];

function chromiumPath(): string | undefined {
  const named = process.env['PLAYWRIGHT_CHROMIUM'];
  if (named !== undefined && named !== '') return named;
  const bundled = '/opt/pw-browsers/chromium';
  return existsSync(bundled) ? bundled : undefined;
}

interface Plan {
  readonly characters: readonly string[];
  readonly variants: readonly {
    readonly name: string;
    readonly width: number;
    readonly height: number;
  }[];
  readonly moods: readonly string[];
  readonly supersample: number;
}

/** What `apps/client/src/portrait/main.ts` puts on the page's global. */
interface Booth {
  readonly roomatePortraitPlan?: () => Plan;
  readonly roomatePortrait?: (id: string, variant: string) => Promise<string>;
  readonly roomateMood?: (id: string, mood: string) => Promise<string>;
}

/** Starts the client's dev server and waits for the booth to answer. */
async function startServer(): Promise<ChildProcess> {
  const child = spawn(
    'pnpm',
    [
      '--filter',
      '@roomate/client',
      'exec',
      'vite',
      '--port',
      String(PORT),
      '--strictPort',
      // Vite refuses a second dev server for the same project and tells you
      // to pass this. Here it is the difference between the tool running
      // while somebody is working and the tool failing before it starts.
      '--bypass-lock',
    ],
    { cwd: REPO, stdio: ['ignore', 'ignore', 'inherit'] },
  );
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(PAGE_URL);
      if (response.ok) return child;
    } catch {
      // Not up yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  child.kill();
  throw new Error(`The portrait booth never came up on port ${String(PORT)}.`);
}

/** Everything the page logged, so a WebGL failure is not a silent blank PNG. */
function watchConsole(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  return problems;
}

/**
 * Downsamples the supersampled render and writes it.
 *
 * `sharp` resizes in linear light with a Lanczos kernel, which is better
 * antialiasing than the renderer's own on a software card, and it writes a
 * palette-free PNG at maximum compression — these are small images with large
 * flat transparent margins, so the compression is nearly free.
 */
async function write(
  name: string,
  dataUrl: string,
  width: number,
  height: number,
): Promise<number> {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const png = await sharp(Buffer.from(base64, 'base64'))
    .resize({ width, height, fit: 'fill', kernel: 'lanczos3' })
    .png({ compressionLevel: 9, effort: 10 })
    .toBuffer();
  await writeFile(`${OUT_DIR}${name}.png`, png);
  return png.byteLength;
}

/** One raccoon's head in every mood. Returns the bytes written. */
async function moods(page: Page, plan: Plan, id: string): Promise<number> {
  const head = plan.variants.find((variant) => variant.name === 'head');
  if (head === undefined) throw new Error('No head shot to take the moods at.');
  let total = 0;
  for (const mood of plan.moods) {
    const url = await page.evaluate(
      async ([character = '', name = '']) =>
        (globalThis as unknown as Booth).roomateMood?.(character, name) ?? '',
      [id, mood],
    );
    const picture = await sharp(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))
      .resize({ width: head.width, height: head.height, fit: 'fill', kernel: 'lanczos3' })
      .webp({ quality: 86, effort: 6 })
      .toBuffer();
    await writeFile(`${OUT_DIR}moods/${id}-${mood}.webp`, picture);
    total += picture.byteLength;
  }
  return total;
}

async function run(): Promise<void> {
  await mkdir(`${OUT_DIR}moods`, { recursive: true });
  const server = BOOTH === undefined ? await startServer() : null;
  let browser: Browser | undefined;
  try {
    const launchPath = chromiumPath();
    browser = await chromium.launch({
      ...(launchPath === undefined ? {} : { executablePath: launchPath }),
      args: CHROMIUM_ARGS,
    });
    const page = await browser.newPage();
    const problems = watchConsole(page);
    await page.goto(PAGE_URL, { waitUntil: 'load' });
    await page.waitForFunction(
      () => (globalThis as unknown as Booth).roomatePortraitPlan !== undefined,
    );

    const plan: Plan = await page.evaluate(() => {
      // The booth's two functions, as the page hangs them on the global. Read
      // through a cast rather than through the client's own `Window`
      // declaration: this file compiles in the tools program, which has no
      // DOM and does not see `apps/client`.
      const { roomatePortraitPlan } = globalThis as unknown as Booth;
      if (roomatePortraitPlan === undefined) throw new Error('The booth did not open.');
      return roomatePortraitPlan();
    });

    let total = 0;
    for (const id of plan.characters.filter((c) => ONLY.length === 0 || ONLY.includes(c))) {
      if (MOODS) {
        const bytes = await moods(page, plan, id);
        total += bytes;
        console.log(`  ${id.padEnd(13)} moods ${kb(bytes)}`);
        continue;
      }
      const sizes: string[] = [];
      for (const variant of plan.variants) {
        const dataUrl = await page.evaluate(
          async ([character, name]) => {
            const { roomatePortrait } = globalThis as unknown as Booth;
            if (roomatePortrait === undefined) throw new Error('The booth did not open.');
            if (character === undefined || name === undefined)
              throw new Error('No shot asked for.');
            return roomatePortrait(character, name);
          },
          [id, variant.name],
        );
        const bytes = await write(`${id}-${variant.name}`, dataUrl, variant.width, variant.height);
        total += bytes;
        sizes.push(`${variant.name} ${kb(bytes)}`);
      }
      console.log(`  ${id.padEnd(13)} ${sizes.join('   ')}`);
    }

    if (problems.length > 0) {
      throw new Error(`The booth logged errors:\n${problems.join('\n')}`);
    }

    console.log(
      `\n${String(plan.characters.length)} raccoons, ${String(plan.variants.length)} shots each, ${kb(total)} in all.`,
    );
    console.log(`Written to apps/client/public/assets/portraits/ at ${render(plan)}.`);
  } finally {
    await browser?.close();
    server?.kill();
  }
}

function kb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} kB`;
}

function render(plan: Plan): string {
  return plan.variants.map((v) => `${v.name} ${String(v.width)}x${String(v.height)}`).join(', ');
}

/** What is on disk now, so the tool can say what it replaced. */
async function existing(): Promise<number> {
  if (!existsSync(OUT_DIR)) return 0;
  const names = await readdir(OUT_DIR);
  let total = 0;
  for (const name of names) total += (await stat(`${OUT_DIR}${name}`)).size;
  return total;
}

const before = await existing();
console.log(`Portraits before: ${kb(before)}\n`);
await run();
