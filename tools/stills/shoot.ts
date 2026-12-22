/**
 * The site's photographer: opens a page of the running client, stands its
 * camera and its raccoons where a plan asks, and writes PNGs.
 *
 *   flock -w 1500 /tmp/roomate-render.lock npx tsx tools/stills/shoot.ts <plan.json> \
 *     [--only a,b] [--size 960x540] [--live 400] [--out <dir>] [--url http://127.0.0.1:5207]
 *
 * A plan is one page and many frames of it, so a place loads once. The
 * page's clock is taken over (`tools/film4/pageClock.ts`), so a plan gives
 * the same picture every time. The interface is hidden; what is left is the
 * game's own canvas on its high quality setting. Software GL, offline:
 * nothing here says anything about a frame rate on a device.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { takeClock } from '../film4/pageClock.ts';
import { flag, launch, seedScript } from '../perf/browser.ts';
import type { StillSpec } from '../../apps/client/src/stills/stillStage.ts';

interface PlanShot {
  readonly name: string;
  readonly spec: StillSpec;
  /** `[width, height]` over `--size`'s height; absent, `--size` itself. */
  readonly aspect?: readonly [number, number];
  /** Steps of 60 ms before the shutter, for a clip to reach its pose; 20 when absent. */
  readonly steps?: number;
  /** The PNG's exact size, over `--size` and `aspect`. */
  readonly size?: readonly [number, number];
  /** Also write `<name>-matte.png`, and print where each raccoon stands. */
  readonly matte?: boolean;
}
interface Plan {
  readonly page: string;
  readonly query: string;
  readonly shots: readonly PlanShot[];
  /** Print what is standing in the scene. */
  readonly find?: boolean;
  /** Pages with no still stage of their own: leave the camera alone. */
  readonly own?: boolean;
}
type Stage = typeof globalThis & {
  __filmStep?: (ms?: number) => void;
  roomateStill?: {
    set: (spec: StillSpec) => void;
    find: () => unknown;
    matte: () => string;
    boxes: () => unknown;
    parts: () => string[];
    floor: (x: number, y: number, z: number) => number | null;
  };
};

const FRAME_MS = 1000 / 60;
/** While a pose settles, time runs in longer steps: each one costs a drawn frame. */
const SETTLE_MS = 60;
const SMALL = { width: 320, height: 180 } as const;

async function step(page: Page, count: number, frame = FRAME_MS): Promise<void> {
  for (let i = 0; i < count; i += 1) {
    await page.evaluate((ms) => (globalThis as Stage).__filmStep?.(ms), frame);
  }
}

async function main(): Promise<void> {
  const planPath = process.argv[2];
  if (planPath === undefined) throw new Error('shoot.ts <plan.json>');
  const planText = readFileSync(planPath, 'utf8');
  const plan = JSON.parse(planText) as Plan;
  const only = flag('only')?.split(',');
  const out = resolve(flag('out') ?? 'docs/screens/d21-media/raw');
  const url = flag('url') ?? 'http://127.0.0.1:5207';
  const [w = 960, h = 540] = (flag('size') ?? '960x540').split('x').map(Number);
  mkdirSync(out, { recursive: true });
  const began = Date.now();
  const since = (): string => `${((Date.now() - began) / 1000).toFixed(0)}s`;

  const browser = await launch();
  try {
    /* The scene loads and settles small; only the shutter's own frames are drawn full size. */
    const context = await browser.newContext({
      viewport: SMALL,
      deviceScaleFactor: 1,
    });
    await context.addInitScript({ content: `var __name = (f) => f; (${takeClock.toString()})();` });
    await context.addInitScript({ content: seedScript('high') });
    await context.addInitScript({
      content: `document.addEventListener('DOMContentLoaded', () => {
        const style = document.createElement('style');
        style.textContent = 'body *:not(:has(canvas)):not(canvas) { visibility: hidden !important; } html, body, body * { background-color: transparent !important; }';
        document.head.appendChild(style);
      });`,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(170_000);
    const problems = new Set<string>();
    page.on('pageerror', (e) => problems.add(e.message.slice(0, 200)));
    page.on('console', (m) => {
      if (m.type() === 'error') problems.add(m.text().slice(0, 200));
    });
    /* A file saved while the shutter is open must not reload the set. */
    let loading = true;
    await page.routeWebSocket(/.*/, (socket) => {
      const server = socket.connectToServer();
      server.onMessage((message) => {
        if (loading && String(message).includes('full-reload')) socket.send(message);
        if (String(message).includes('"connected"')) socket.send(message);
      });
    });
    let inFlight = 0;
    page.on('request', () => (inFlight += 1));
    page.on('requestfinished', () => (inFlight -= 1));
    page.on('requestfailed', () => (inFlight -= 1));
    await page.goto(`${url}/${plan.page}?film=still&${plan.query}`);

    const shots = plan.shots.filter((s) => only === undefined || only.includes(s.name));
    const first = shots[0];
    let quiet = 0;
    let waiting = -1;
    let same = 0;
    let frames = 0;
    let staged = false;
    while (frames < 24 || quiet < 8) {
      if ((Date.now() - began) / 1000 > (flag('live') === undefined ? 150 : 270)) {
        for (const p of [...problems].slice(0, 6)) console.log('page:', p);
        throw new Error(
          `Never finished loading: ${String(inFlight)} in flight, staged ${String(staged)}.`,
        );
      }
      try {
        await step(page, 1);
        if (!staged && first !== undefined) {
          staged = await page.evaluate((spec) => {
            const still = (globalThis as Stage).roomateStill;
            still?.set(spec);
            return still !== undefined;
          }, first.spec);
        }
      } catch (error) {
        /* The dev server reloads the page the first time it bundles a library. */
        if (!String(error).includes('Execution context')) throw error;
        staged = false;
        quiet = 0;
        inFlight = 0;
        await page.waitForLoadState('domcontentloaded');
      }
      frames += 1;
      await page.waitForTimeout(50);
      if (inFlight !== waiting) {
        waiting = inFlight;
        same = 0;
      } else same += 1;
      if (frames % 20 === 0)
        console.log(`frame ${String(frames)} ${since()}, ${String(inFlight)} in flight`);
      /* A few requests never end (a game server that is not there): a count that
         has stood still this long is as loaded as it will be. */
      const loadingStill = inFlight > 0 && same < 30;
      quiet = loadingStill || (!staged && plan.own !== true) ? 0 : quiet + 1;
    }
    loading = false;
    console.log(`loaded ${since()}, ${String(frames)} frames`);
    if (plan.find === true)
      console.log(
        JSON.stringify(await page.evaluate(() => (globalThis as Stage).roomateStill?.parts())),
      );
    if (plan.find === true)
      console.log(
        JSON.stringify(await page.evaluate(() => (globalThis as Stage).roomateStill?.find())),
      );
    const take = async (shot: PlanShot): Promise<void> => {
      await page.setViewportSize(SMALL);
      await page.evaluate((spec) => (globalThis as Stage).roomateStill?.set(spec), shot.spec);
      await step(page, shot.steps ?? 20, SETTLE_MS);
      for (let i = 0; i < 60 && inFlight > 0; i += 1) {
        await page.waitForTimeout(100);
        await step(page, 1);
      }
      const size =
        shot.size !== undefined
          ? { width: shot.size[0], height: shot.size[1] }
          : shot.aspect === undefined
            ? { width: w, height: h }
            : { width: Math.round((h * shot.aspect[0]) / shot.aspect[1]), height: h };
      await page.setViewportSize(size);
      await page.waitForTimeout(400);
      await step(page, 3);
      await page.screenshot({
        path: join(out, `${shot.name}.png`),
        omitBackground: plan.query.includes('set=studio'),
      });
      if (shot.matte === true) {
        const png = await page.evaluate(() => (globalThis as Stage).roomateStill?.matte() ?? '');
        writeFileSync(
          join(out, `${shot.name}-matte.png`),
          Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'),
        );
        console.log(
          JSON.stringify(await page.evaluate(() => (globalThis as Stage).roomateStill?.boxes())),
        );
      }
      console.log(`${shot.name} ${since()}`);
    };
    for (const shot of shots) await take(shot);
    /* Held open, the plan is read again each time it is saved: framing by eye,
       on a page that has already loaded, until the time is up or `stop` is set. */
    const until = began + Number(flag('live') ?? '0') * 1000;
    let last = planText;
    while (Date.now() < until) {
      await page.waitForTimeout(500);
      const next = readFileSync(planPath, 'utf8');
      if (next === last) continue;
      last = next;
      const again = JSON.parse(next) as Plan & { readonly stop?: boolean };
      if (again.stop === true) break;
      for (const shot of again.shots) await take(shot);
      console.log(`round done ${since()}`);
    }
    for (const p of [...problems].slice(0, 6)) console.log('page:', p);
  } finally {
    await browser.close();
  }
}

await main();
