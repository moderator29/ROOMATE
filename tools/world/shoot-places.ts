/**
 * One place, photographed where the game stands you.
 *
 *   flock -w 1800 /tmp/roomate-render.lock tsx tools/world/shoot-places.ts \
 *     --base-url http://localhost:5377 --at the-mend,the-mend-ward --out docs/screens/d22-places/audit
 *
 * Opens `?at=<vantage>` (the dev-only instrument in `world/venue/stands.ts`)
 * at one screen size, waits until the place has stopped arriving and the
 * game has gone on drawing, and saves two pictures: the camera the player
 * gets, and the same spot with the wheel rolled back to the room stop so
 * the whole place can be read. It prints what the renderer counted for the
 * last frame of each. Nothing is retouched. A place that never arrives is a
 * failure: exit code 1, and its picture is named `NOT-ARRIVED-`.
 *
 * Options: `--size 390x844` (default), `--suffix <-after>`, `--yaw <drag px>`
 * to orbit before the wide picture, `--wide-only`, `--near-only`, `--tier mid`,
 * `--cold` to load the page again for every vantage.
 */

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Browser, Page, Request } from '@playwright/test';
import { TIER_QUALITY, type DeviceTier } from '../../packages/content/src/perf/budgets.ts';
import { mustBeFresh } from './servedFresh.ts';
import { flag, has, launch, seedScript } from '../perf/browser.ts';

const FRAMES = 'window.__roomatePerf?.frames ?? 0';
/**
 * How far the world has got, asked of the copy the game itself loaded: a dev
 * server that has seen the file change serves it under a stamped address,
 * and the plain one is a second copy that never leaves its first stage.
 */
const STAGE = `(async () => {
  const loaded = performance.getEntriesByType('resource').map((entry) => entry.name);
  const url = loaded.findLast((name) => name.includes('/src/perf/worldLoad.ts'));
  return url === undefined ? 'not loaded' : (await import(url)).useWorldLoad.getState().stage;
})()`;
const QUIET_MS = 2500;
const PATIENCE_MS = Number(flag('patience') ?? '100') * 1000;
/** Fewer triangles than this is the loading card, not a place. */
const DRAWN_TRIANGLES = 20_000;

interface Counted {
  readonly drawCalls: number;
  readonly triangles: number;
  readonly x: number;
  readonly z: number;
  /** How far back the lens is, and where his body is drawn: a picture without him in it says why. */
  readonly lensM: number;
  readonly body: readonly number[];
  readonly arriving: number;
}

async function counted(page: Page): Promise<Counted> {
  return page.evaluate(() => {
    const perf = (window as unknown as { __roomatePerf?: Record<string, number> }).__roomatePerf;
    return {
      drawCalls: perf?.['drawCalls'] ?? -1,
      triangles: perf?.['triangles'] ?? -1,
      x: Math.round((perf?.['x'] ?? 0) * 100) / 100,
      z: Math.round((perf?.['z'] ?? 0) * 100) / 100,
      lensM: Math.round((perf?.['cameraDistance'] ?? -1) * 100) / 100,
      body: ['bodyX', 'bodyY', 'bodyZ'].map((k) => Math.round((perf?.[k] ?? 0) * 100) / 100),
      arriving: perf?.['raccoonsArriving'] ?? -1,
    };
  });
}

/** Waits for the page to draw `more` frames, so a picture is never of a half-moved camera. */
async function frames(page: Page, more: number, timeout: number): Promise<void> {
  const from = await page.evaluate<number>(FRAMES);
  await page
    .waitForFunction(`(${FRAMES}) >= ${from + more}`, undefined, { timeout })
    .catch(() => undefined);
}

/**
 * The game's own word that the world is drawn (`perf/worldLoad.ts`, stage
 * `ready`), then nothing left to fetch, then more frames: a picture is
 * never taken of a place that is still arriving.
 */
/** Nothing when the place arrived, or what it was still waiting for. */
async function arrived(page: Page): Promise<string | null> {
  const open = new Set<Request>();
  let stage = '';
  let last = Date.now();
  page.on('request', (request) => {
    open.add(request);
    last = Date.now();
  });
  for (const over of ['requestfinished', 'requestfailed'] as const)
    page.on(over as 'requestfinished', (request) => {
      open.delete(request);
      last = Date.now();
    });
  const from = Date.now();
  let drawn = 0;
  while (Date.now() - from < PATIENCE_MS) {
    await page.waitForTimeout(250);
    stage = await page.evaluate<string>(STAGE);
    const { triangles } = await counted(page);
    drawn = stage === 'ready' && triangles > DRAWN_TRIANGLES ? drawn + 1 : 0;
    if (open.size === 0 && Date.now() - last > QUIET_MS && drawn > 8) {
      console.log(`  ready after ${String(Math.round((Date.now() - from) / 1000))} s`);
      return null;
    }
  }
  const asked = [...open].slice(0, 4).map((request) => request.url());
  return `stage ${stage}, ${String(open.size)} files open ${asked.join(' ')}`;
}

interface Shot {
  readonly base: string;
  readonly out: string;
  readonly width: number;
  readonly height: number;
  readonly tier: DeviceTier;
  readonly suffix: string;
}

/** The address the game itself loaded a module from; see `STAGE`. */
const loadedFrom = (path: string): string =>
  `performance.getEntriesByType('resource').map((entry) => entry.name).findLast((name) => name.includes('${path}'))`;

/** Moves him to another vantage in the page already open, as the map does. */
async function moveTo(page: Page, at: string): Promise<void> {
  await page.evaluate(`(async () => {
    const { usePlace } = await import(${loadedFrom('/src/world/place/placeStore.ts')});
    const { standingAt } = await import(${loadedFrom('/src/world/venue/stands.ts')});
    const stand = standingAt({ buildings: [], lots: [] }, ${JSON.stringify(at)});
    if (stand === null) throw new Error('No vantage called ' + ${JSON.stringify(at)});
    usePlace.getState().placeAt(stand.place, stand.landing);
  })()`);
  /* The bar starts again for a new place; a moment for the old one to go. */
  await page.waitForTimeout(500);
}

/** `vantages`: the first is opened by address, the rest walked to in the same page. */
async function shoot(browser: Browser, vantages: readonly string[], shot: Shot): Promise<void> {
  const [first = ''] = vantages;
  const { width, height } = shot;
  const errors: string[] = [];
  const phone = width < 700 || height < 500;
  const context = await browser.newContext({
    /* Loaded small: the software renderer fills a quarter of the pixels while the place arrives. */
    viewport: { width: Math.round(width / 2), height: Math.round(height / 2) },
    hasTouch: phone,
    isMobile: phone,
    deviceScaleFactor: 1,
  });
  try {
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning')
        errors.push(`${message.type()}: ${message.text().slice(0, 240)}`);
    });
    /* The browser keeps 250 of these unless told otherwise, and the game asks for more. */
    await page.addInitScript('performance.setResourceTimingBufferSize(20000)');
    await page.addInitScript(seedScript(TIER_QUALITY[shot.tier]));
    const query = [first === '' ? '' : `at=${first}`, flag('query') ?? '', 'debug=1']
      .filter((part) => part !== '')
      .join('&');
    await page.goto(`${shot.base}/?${query}#play`, { timeout: 120_000 });
    await page.waitForFunction('window.__roomateBudget !== undefined', undefined, {
      timeout: 120_000,
    });
    for (const [turn, at] of vantages.entries()) {
      if (turn > 0) {
        await page.setViewportSize({
          width: Math.round(width / 2),
          height: Math.round(height / 2),
        });
        await moveTo(page, at);
      }
      await view(page, at, shot, errors).catch((error: unknown) => {
        console.log(
          `${at}: FAILED ${(error instanceof Error ? error.message : String(error)).slice(0, 700)}`,
        );
        process.exitCode = 1;
      });
    }
  } finally {
    await context.close();
  }
}

/** One vantage, once the page is going there: waited for, photographed and counted. */
async function view(page: Page, at: string, shot: Shot, errors: string[]): Promise<void> {
  const { width, height } = shot;
  const waitingFor = await arrived(page);
  await page.setViewportSize({ width, height });
  await frames(page, 6, 30_000);
  const stem = `${at === '' ? 'flat' : at.replaceAll(':', '-')}${shot.suffix}-${width}x${height}`;

  if (waitingFor !== null) {
    /* Never saved under a place's name: a picture of the loading card is not a picture of a place. */
    const seen = await page.evaluate(
      `({ frames: ${FRAMES}, place: document.querySelector('[data-testid=play-screen]')?.getAttribute('data-place') ?? null, canvases: document.querySelectorAll('canvas').length })`,
    );
    await page.screenshot({ path: join(shot.out, `NOT-ARRIVED-${stem}.png`), timeout: 60_000 });
    for (const error of [...new Set(errors)].slice(0, 12)) console.log(`  ERROR ${error}`);
    throw new Error(
      `never arrived in ${String(PATIENCE_MS / 1000)} s (${waitingFor}): ${JSON.stringify({ ...(await counted(page)), ...(seen as object) })}`,
    );
  }
  /* Of the code on the disk, or no picture at all. */
  await mustBeFresh(page);
  if (!has('wide-only')) {
    await page.screenshot({ path: join(shot.out, `${stem}.png`), timeout: 60_000 });
    console.log(`${stem}: ${JSON.stringify(await counted(page))}`);
  }
  if (has('near-only')) {
    for (const error of [...new Set(errors)].slice(0, 12)) console.log(`  ERROR ${error}`);
    return;
  }

  /* The wheel, rolled back: the room stop, where the whole place reads. */
  await page.mouse.move(width / 2, height / 2);
  const yaw = Number(flag('yaw') ?? '0');
  if (yaw !== 0) {
    await page.mouse.down();
    await page.mouse.move(width / 2 + yaw, height / 2, { steps: 6 });
    await page.mouse.up();
  }
  for (let roll = 0; roll < 6; roll++) {
    await page.mouse.wheel(0, 400);
    await frames(page, 1, 5000);
  }
  await frames(page, 14, 45_000);
  await page.screenshot({ path: join(shot.out, `${stem}-wide.png`), timeout: 60_000 });
  console.log(`${stem}-wide: ${JSON.stringify(await counted(page))}`);
  for (const error of [...new Set(errors)].slice(0, 8)) console.log(`  ERROR ${error}`);
}

async function main(): Promise<void> {
  const [width, height] = (flag('size') ?? '390x844').split('x').map(Number);
  if (width === undefined || height === undefined) throw new Error('Bad --size');
  const shot: Shot = {
    base: flag('base-url') ?? 'http://localhost:5377',
    out: flag('out') ?? 'docs/screens/d22-places/audit',
    width,
    height,
    tier: (flag('tier') ?? 'mid') as DeviceTier,
    suffix: flag('suffix') ?? '',
  };
  mkdirSync(shot.out, { recursive: true });
  const browser = await launch();
  try {
    const all = (flag('at') ?? '').split(',');
    /* One page load for them all unless each has to be opened cold. */
    for (const vantages of has('cold') ? all.map((at) => [at]) : [all]) {
      await shoot(browser, vantages, shot).catch((error: unknown) => {
        console.log(
          `${vantages.join(',')}: FAILED ${(error instanceof Error ? error.message : String(error)).slice(0, 700)}`,
        );
        process.exitCode = 1;
      });
    }
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
