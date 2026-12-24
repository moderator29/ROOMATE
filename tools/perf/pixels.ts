/**
 * What a phone's graphics chip is asked for in a frame: how many times each
 * point of the picture is worked out, by whom, and how much picture is moved
 * in and out of memory (`pixelCounter.ts`). Neither depends on the machine it
 * runs on.
 *
 *   flock -w 1500 /tmp/roomate-render.lock pnpm perf:pixels --base-url http://127.0.0.1:5201 --scenes flat
 *
 * Options: `--scenes`, `--dsf <n>` the screen's own pixel ratio (the game
 * caps it by tier), `--eyes` to look through his own eyes, `--quality`,
 * `--heat <dir>` to save a picture of where the work is, `--json <file>`.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Browser, Page } from '@playwright/test';
import { watchArrivals } from './arrivals.ts';
import { flag, has, launch, seedScript, serve, type Served } from './browser.ts';
import { COUNTER } from './glCounter.ts';
import { OWNER_OF } from './owners.ts';
import { BUFFERS, COUNT_FRAGMENTS, fragmentsOf } from './pixelCounter.ts';
import { PERF_SCENES, type PerfScene } from './scenes.ts';

const FRAMES = 6;

interface BufferPass {
  readonly id: number;
  readonly size: string;
  readonly draws: number;
  readonly clears: number;
  readonly read: number;
  readonly written: number;
}

interface Row {
  readonly solid: number;
  readonly through: number;
  readonly draws: number;
  readonly type: string;
}

interface Fragments {
  readonly rows: Readonly<Record<string, Row>>;
  readonly solid: number;
  readonly through: number;
  readonly w: number;
  readonly h: number;
  readonly heat: readonly number[];
}

async function open(
  browser: Browser,
  base: string,
  scene: PerfScene,
  scripts: readonly string[],
): Promise<Page> {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: Number(flag('dsf') ?? '1'),
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => {
    console.log(`  ERROR ${error.message}`);
  });
  const arrived = watchArrivals(page);
  for (const script of [COUNTER, ...scripts]) await page.addInitScript(script);
  const quality = (flag('quality') ?? 'medium') as 'low' | 'medium' | 'high';
  await page.addInitScript(seedScript(quality));
  const query = scene.query === '' ? 'debug=1' : `${scene.query}&debug=1`;
  await page.goto(`${base}/?${query}#play`, { timeout: 120_000 });
  await page.waitForFunction('window.__roomateBudget !== undefined', undefined, {
    timeout: 120_000,
  });
  await page.evaluate('window.__frameCost.dry = true');
  await arrived();
  if (has('eyes')) {
    await page.getByTestId('hud-eyes').click();
    await page.waitForTimeout(3000);
  }
  return page;
}

/** Runs `from` and `to` just before the game's own frame, `frames` apart. */
const between = (from: string, to: string, frames: number): string => `new Promise((done) => {
  requestAnimationFrame(() => {
    ${from};
    let left = ${String(frames)};
    const next = () => { left -= 1; if (left > 0) requestAnimationFrame(next); else done(${to}); };
    requestAnimationFrame(next);
  });
})`;

const mb = (bytes: number): string => (bytes / FRAMES / 1e6).toFixed(1);

async function buffers(browser: Browser, base: string, scene: PerfScene): Promise<unknown> {
  const page = await open(browser, base, scene, [BUFFERS]);
  const seen = await page.evaluate<{
    readonly passes: readonly BufferPass[];
    readonly resolved: number;
  }>(between('window.__buffers.start()', 'window.__buffers.stop()', FRAMES));
  const read = seen.passes.reduce((sum, pass) => sum + pass.read, 0);
  const written = seen.passes.reduce((sum, pass) => sum + pass.written, 0);
  console.log(
    `  moved: ${mb(read)} MB read in, ${mb(written)} MB written out, ` +
      `${mb(seen.resolved)} MB of it samples read down, over ${String(FRAMES)} frames`,
  );
  const kinds = new Map<string, { times: number; draws: number; read: number; written: number }>();
  for (const pass of seen.passes) {
    const key = `${String(pass.id)} ${pass.size}${pass.draws === 0 ? ' cleared and left' : ''}`;
    const row = kinds.get(key) ?? { times: 0, draws: 0, read: 0, written: 0 };
    row.times += 1;
    row.draws += pass.draws;
    row.read += pass.read;
    row.written += pass.written;
    kinds.set(key, row);
  }
  for (const [key, row] of kinds)
    console.log(
      `    ${key.padEnd(34)} ${(row.times / FRAMES).toFixed(1)} times  ` +
        `${(row.draws / FRAMES).toFixed(1)} draws  in ${mb(row.read)}  out ${mb(row.written)}`,
    );
  await page.context().close();
  return seen;
}

async function fragments(browser: Browser, base: string, scene: PerfScene): Promise<unknown> {
  const page = await open(browser, base, scene, [COUNT_FRAGMENTS]);
  await page.evaluate(fragmentsOf(OWNER_OF));
  await page.evaluate('window.__frameCost.dry = false');
  const seen = await page.evaluate<Fragments>(
    between('window.__fragments.begin()', 'window.__fragments.end()', 1),
  );
  console.log(
    `  each point worked out ${seen.solid.toFixed(2)} times for what is solid, ` +
      `${seen.through.toFixed(2)} for what is seen through (${String(seen.w)}x${String(seen.h)})`,
  );
  const rows = Object.entries(seen.rows)
    .map(([who, row]) => ({ who, ...row, all: row.solid + row.through }))
    .sort((a, b) => b.all - a.all);
  for (const row of rows.slice(0, 24))
    console.log(
      `    ${row.all.toFixed(3)}  ${String(row.draws).padStart(3)} draws  ${row.who}  ${row.type}`,
    );
  const heat = flag('heat');
  if (heat !== undefined) {
    mkdirSync(heat, { recursive: true });
    const head = Buffer.from(`P5\n${String(seen.w)} ${String(seen.h)}\n255\n`);
    writeFileSync(
      join(heat, `${scene.id}${has('eyes') ? '-eyes' : ''}.pgm`),
      Buffer.concat([head, Buffer.from(seen.heat)]),
    );
  }
  await page.context().close();
  return { solid: seen.solid, through: seen.through, rows };
}

async function main(): Promise<void> {
  const ids = (flag('scenes') ?? 'row-day,flat,airport').split(',');
  const given = flag('base-url');
  const served: Served =
    given === undefined
      ? await serve('dev', Number(flag('port') ?? '51824'))
      : { baseUrl: given, stop: () => undefined };
  const browser = await launch();
  const all: Record<string, unknown> = {};
  try {
    for (const scene of PERF_SCENES.filter((one) => ids.includes(one.id))) {
      console.log(`\n${scene.id}${has('eyes') ? ', through his own eyes' : ''}`);
      all[scene.id] = {
        buffers: await buffers(browser, served.baseUrl, scene),
        fragments: await fragments(browser, served.baseUrl, scene),
      };
    }
  } finally {
    await browser.close();
    served.stop();
  }
  const json = flag('json');
  if (json !== undefined) writeFileSync(json, `${JSON.stringify(all, null, 2)}\n`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
