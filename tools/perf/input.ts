/**
 * Does the game answer the thumb, and does anything hold it up?
 *
 *     pnpm perf:input --base-url http://127.0.0.1:5299 --scenes flat
 *
 * On an upright phone with the processor slowed four times, it puts a real
 * touch on the stick, pushes it one way and then another, and times each
 * push from the moment the browser had the touch to the moment the game
 * turned the raccoon, in milliseconds and in game frames. Then it walks,
 * and reports the script a frame costs and every task over 50 ms, which is
 * what a player feels as a stall.
 *
 * Draws are not made, because a software renderer would drown the script,
 * so this says nothing of the graphics chip and is never a frame rate.
 * Options: `--tier`, `--scenes`, `--throttle <n>`, `--pushes <n>`,
 * `--seconds <n>` of walking, `--json <file>`.
 */

import { writeFileSync } from 'node:fs';
import type { CDPSession, Page } from '@playwright/test';
import { TIER_QUALITY, type DeviceTier } from '../../packages/content/src/perf/budgets.ts';
import { watchArrivals } from './arrivals.ts';
import { flag, launch, seedScript } from './browser.ts';
import {
  spreadOf,
  stallsIn,
  summariseProfile,
  type CpuProfile,
  type ProfileRow,
  type Spread,
  type Stall,
} from './frameProfile.ts';
import { PERF_SCENES, type PerfScene } from './scenes.ts';

/** Nothing is drawn; frames that would have been are counted, and pushes and long tasks noted. */
const WATCH = `(() => {
  const c = window.__frameCost = { drew: 0 };
  const w = window.__input = { push: null, answers: [], long: [] };
  let drawing = false;
  const skip = () => { drawing = true; };
  const P = WebGL2RenderingContext.prototype;
  for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) P[name] = skip;
  const ext = P.getExtension;
  P.getExtension = function (name) {
    const got = ext.call(this, name);
    if (name === 'WEBGL_multi_draw' && got) { got.multiDrawElementsWEBGL = skip; got.multiDrawArraysWEBGL = skip; }
    return got;
  };
  const tick = () => { if (drawing) c.drew++; drawing = false; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  new PerformanceObserver((list) => { for (const e of list.getEntries()) w.long.push([e.startTime, e.duration]); }).observe({ type: 'longtask' });
  window.addEventListener('pointermove', (e) => {
    if (w.push === null) w.push = { at: e.timeStamp, frame: window.__roomatePerf.frames };
  }, true);
  w.arm = () => {
    const stats = window.__roomatePerf; let facing = stats.facing;
    Object.defineProperty(stats, 'facing', { configurable: true, enumerable: true, get: () => facing, set: (next) => {
      if (w.push && Math.abs(next - facing) > 1e-4) {
        w.answers.push([performance.now() - w.push.at, stats.frames - w.push.frame]); w.push = undefined;
      }
      facing = next;
    } });
  };
})()`;

interface Answered {
  readonly answers: readonly (readonly [ms: number, frames: number])[];
  readonly long: readonly (readonly [start: number, ms: number])[];
}

interface InputCost {
  readonly id: string;
  readonly throttle: number;
  readonly steady: boolean;
  readonly pushes: number;
  readonly answered: number;
  readonly answerMs: Spread;
  readonly answerFrames: Spread;
  readonly walkedFrames: number;
  readonly scriptMs: number;
  readonly longTasks: readonly number[];
  readonly profile: readonly ProfileRow[];
  /** The worst of them, and what they were spent in. */
  readonly stalls: readonly Stall[];
}

/** The stick's own directions, each well clear of the one before. */
const WAYS = [
  [30, 0],
  [-30, 0],
  [0, 30],
  [0, -30],
] as const;

async function touch(cdp: CDPSession, type: string, x?: number, y?: number): Promise<void> {
  await cdp.send('Input.dispatchTouchEvent', {
    type: type as 'touchStart',
    touchPoints: x === undefined || y === undefined ? [] : [{ x, y }],
  });
}

async function measure(page: Page, base: string, scene: PerfScene, tier: DeviceTier) {
  const arrived = watchArrivals(page);
  await page.addInitScript(WATCH);
  await page.addInitScript(seedScript(TIER_QUALITY[tier]));
  const query = scene.query === '' ? 'debug=1' : `${scene.query}&debug=1`;
  await page.goto(`${base}/?${query}#play`, { timeout: 120_000 });
  await page.waitForFunction('window.__roomateBudget !== undefined', undefined, {
    timeout: 120_000,
  });
  const steady = await arrived();
  const zone = await page.getByTestId('joystick').boundingBox();
  if (zone === null) throw new Error(`${scene.id}: no stick on the screen.`);
  const x = zone.x + zone.width / 2;
  const y = zone.y + zone.height / 2;

  const cdp = await page.context().newCDPSession(page);
  const throttle = Number(flag('throttle') ?? '4');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await page.evaluate('window.__input.arm()');

  const pushes = Number(flag('pushes') ?? '24');
  for (let i = 0; i < pushes; i += 1) {
    const [dx, dy] = WAYS[i % WAYS.length] ?? WAYS[0];
    await touch(cdp, 'touchStart', x, y);
    await page.waitForTimeout(60);
    await page.evaluate('window.__input.push = null');
    await touch(cdp, 'touchMove', x + dx, y + dy);
    /* Held until the game answers, as a thumb is. Two seconds without is a push lost. */
    await page
      .waitForFunction('window.__input.push === undefined', undefined, { timeout: 2_000 })
      .catch(() => undefined);
    /* Uneven on purpose, so pushes land at every point of a frame. */
    await page.waitForTimeout((i * 37) % 50);
    await touch(cdp, 'touchEnd');
    await page.waitForTimeout(250);
  }
  const pushed = await page.evaluate<Answered>(
    '({ answers: window.__input.answers, long: window.__input.long })',
  );

  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  const from = await page.evaluate<number>('performance.now()');
  const before = await page.evaluate<number>('window.__roomatePerf.frames');
  await cdp.send('Profiler.start');
  await touch(cdp, 'touchStart', x, y);
  const until = Date.now() + Number(flag('seconds') ?? '12') * 1000;
  for (let i = 0; Date.now() < until; i += 1) {
    const [dx, dy] = WAYS[i % WAYS.length] ?? WAYS[0];
    await touch(cdp, 'touchMove', x + dx, y + dy);
    await page.waitForTimeout(700);
  }
  await touch(cdp, 'touchEnd');
  const { profile } = (await cdp.send('Profiler.stop')) as unknown as { profile: CpuProfile };
  const walkedFrames = (await page.evaluate<number>('window.__roomatePerf.frames')) - before;
  const walked = await page.evaluate<Answered>('({ answers: [], long: window.__input.long })');

  const summary = summariseProfile(profile, Math.max(1, walkedFrames), 90);
  const cost: InputCost = {
    id: scene.id,
    throttle,
    steady,
    pushes,
    answered: pushed.answers.length,
    answerMs: spreadOf(pushed.answers.map(([ms]) => ms)),
    answerFrames: spreadOf(pushed.answers.map(([, frames]) => frames)),
    walkedFrames,
    scriptMs: summary.scriptMs,
    profile: summary.rows,
    longTasks: walked.long.filter(([start]) => start > from).map(([, ms]) => Math.round(ms)),
    stalls: stallsIn(profile, 50).slice(0, 8),
  };
  return cost;
}

function print(cost: InputCost): void {
  const range = ({ low, middle, high }: Spread): string => `${low} to ${high}, middle ${middle}`;
  console.log(
    `${cost.id} at ${cost.throttle}x: ${cost.answered} of ${cost.pushes} pushes answered, ` +
      `ms ${range(cost.answerMs)}; frames ${range(cost.answerFrames)}` +
      (cost.steady ? '' : '  NOT STEADY'),
  );
  const worst = Math.max(0, ...cost.longTasks);
  console.log(
    `  walking: ${cost.scriptMs} ms script a frame over ${cost.walkedFrames} frames, ` +
      `${cost.longTasks.length} tasks over 50 ms, worst ${worst} ms`,
  );
  for (const stall of cost.stalls.slice(0, 3)) {
    console.log(`  held up ${stall.ms} ms in`);
    for (const { where, ms } of stall.in) console.log(`    ${ms} ms  ${where}`);
  }
}

async function main(): Promise<void> {
  const base = flag('base-url');
  if (base === undefined) throw new Error('Say which server to measure: --base-url.');
  const ids = flag('scenes')?.split(',') ?? ['flat'];
  const tier = (flag('tier') ?? 'mid') as DeviceTier;
  const browser = await launch();
  const costs: InputCost[] = [];
  try {
    for (const scene of PERF_SCENES.filter((one) => ids.includes(one.id))) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 1,
      });
      const cost = await measure(await context.newPage(), base, scene, tier);
      print(cost);
      costs.push(cost);
      await context.close();
    }
  } finally {
    await browser.close();
  }
  const json = flag('json');
  if (json !== undefined) writeFileSync(json, `${JSON.stringify(costs, null, 2)}\n`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
