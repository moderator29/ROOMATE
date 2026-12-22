/**
 * Where one frame goes, while the player walks.
 *
 *   flock -w 1500 /tmp/roomate-render.lock pnpm perf:frame --base-url http://127.0.0.1:5201 --scenes flat
 *
 * `perf:budgets` says how much a scene costs; this says which part of the
 * frame costs it. It opens a scene on an upright phone, walks the raccoon
 * back and forth, and reports:
 * - every render pass (by framebuffer and size): draw calls, triangles and
 *   the pixels full-screen passes cover, counted at the WebGL calls
 * - draws and triangles by the React component that owns the mesh
 * - bytes sent to the GPU each frame
 * - React commits, which components rendered in them and which set them off
 * - main-thread script per frame, and the functions it went to, from a CPU
 *   profile taken under a 4x slowdown (`--throttle`)
 *
 * It waits until the place has stopped arriving (no download for three
 * seconds), then averages 120 frames and prints the least and the most, so
 * two people measuring one build get one number. Draws are counted and not
 * made, which leaves the script as it is and lets frames run fast here.
 *
 * No frame rate: the machine it runs on has no GPU. Options: `--tier`,
 * `--scenes`, `--frames <n>`, `--throttle <n>`, `--port`, `--base-url`,
 * `--still <dir>` to save a picture, `--json <file>` to keep the numbers,
 * `--arriving <ms>` to measure that long after the card instead, `--check` to
 * fail (exit 1) when a scene is over its budget.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { TIER_QUALITY, type DeviceTier } from '../../packages/content/src/perf/budgets.ts';
import { watchArrivals } from './arrivals.ts';
import { flag, has, launch, seedScript, serve, type Served } from './browser.ts';
import { overBudget } from './frameCheck.ts';
import {
  spreadOf,
  summariseProfile,
  type CpuProfile,
  type ProfileRow,
  type Spread,
} from './frameProfile.ts';
import { COUNTER } from './glCounter.ts';
import { OWNERS } from './owners.ts';
import { PERF_SCENES, type PerfScene } from './scenes.ts';

const PHONE = { width: 390, height: 844 } as const;

interface Pass {
  readonly calls: number;
  readonly tris: number;
  readonly full: number;
}

interface Drawn {
  readonly calls: number;
  readonly tris: number;
}

interface Counted {
  readonly passes: Readonly<Record<string, Pass>>;
  readonly upload: number;
  readonly commits: number;
  readonly blits: number;
  readonly rendered: Readonly<Record<string, number>>;
  readonly began: Readonly<Record<string, number>>;
  readonly log: readonly (readonly [calls: number, triangles: number])[];
}

const FRAMES = 'window.__roomatePerf?.frames ?? 0';

/** Walks up and down the screen, a second each way, until `count` frames are drawn. */
async function walkFrames(page: Page, count: number): Promise<number> {
  const from = await page.evaluate<number>(FRAMES);
  const until = Date.now() + 60_000;
  let drawn = 0;
  let key = 'KeyS';
  while (drawn < count && Date.now() < until) {
    await page.keyboard.down(key);
    await page
      .waitForFunction(`(${FRAMES}) >= ${from + count}`, undefined, { timeout: 1000 })
      .catch(() => undefined);
    await page.keyboard.up(key);
    key = key === 'KeyS' ? 'KeyW' : 'KeyS';
    drawn = (await page.evaluate<number>(FRAMES)) - from;
  }
  return Math.max(1, drawn);
}

export interface FrameCost {
  readonly id: string;
  readonly tier: DeviceTier;
  readonly frames: number;
  readonly calls: number;
  readonly triangles: number;
  /** Between one frame and the next: a wide spread is a scene still changing. */
  readonly callSpread: Spread;
  readonly triangleSpread: Spread;
  /** False when the place never stopped arriving: the numbers will not repeat. */
  readonly steady: boolean;
  readonly passes: Readonly<Record<string, Pass>>;
  readonly uploadBytes: number;
  readonly commits: number;
  readonly rendered: readonly (readonly [string, number])[];
  /** The components whose own state or store set a render off. */
  readonly began: readonly (readonly [string, number])[];
  /** Draws and triangles by the component that owns the mesh, most triangles first. */
  readonly owners: readonly (Drawn & { readonly who: string })[];
  readonly scriptMs: number;
  readonly profile: readonly ProfileRow[];
  readonly errors: readonly string[];
}

async function measure(page: Page, base: string, scene: PerfScene, tier: DeviceTier) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const arrived = watchArrivals(page);
  await page.addInitScript(COUNTER);
  await page.addInitScript(seedScript(TIER_QUALITY[tier]));
  const query = scene.query === '' ? 'debug=1' : `${scene.query}&debug=1`;
  await page.goto(`${base}/?${query}#play`, { timeout: 120_000 });
  await page.waitForFunction('window.__roomateBudget !== undefined', undefined, {
    timeout: 120_000,
  });
  const arriving = flag('arriving');
  let steady = false;
  if (arriving === undefined) {
    await page.evaluate('window.__frameCost.dry = true');
    steady = await arrived();
  } else await page.waitForTimeout(Number(arriving));

  const stills = flag('still');
  if (stills !== undefined) {
    mkdirSync(stills, { recursive: true });
    await page.evaluate('window.__frameCost.dry = false');
    await page.waitForTimeout(3000);
    await page.screenshot({ path: join(stills, `${scene.id}-${tier}.png`), timeout: 60_000 });
  }

  await page.evaluate(`window.__frameCost.dry = ${arriving === undefined}`);
  const count = Number(flag('frames') ?? '120');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(flag('throttle') ?? '4') });
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 500 });

  /* The counters cost script of their own, so the two are taken apart. */
  await cdp.send('Profiler.start');
  const drawn = await walkFrames(page, count);
  const { profile } = (await cdp.send('Profiler.stop')) as unknown as { profile: CpuProfile };
  const summary = summariseProfile(profile, drawn);

  await page.evaluate('window.__frameCost.on = true');
  const frames = await walkFrames(page, count);
  const counted = await page.evaluate<Counted>('window.__frameCost.on = false, window.__frameCost');

  /* Who drew it, from a few frames of their own: the wrapping costs script too. */
  await page.evaluate(OWNERS);
  const ownedFrames = await walkFrames(page, Math.ceil(count / 6));
  const owned = await page.evaluate<Readonly<Record<string, Drawn>>>(
    'window.__owned?.stop() ?? {}',
  );

  const per = (value: number): number => Math.round((value / frames) * 10) / 10;
  const ranked = (counts: Readonly<Record<string, number>>) =>
    Object.entries(counts)
      .map(([name, n]) => [name, per(n)] as const)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 25);
  const passes = Object.fromEntries(
    Object.entries(counted.passes)
      .filter(([, p]) => p.calls / frames > 0.05)
      .map(([key, p]) => [key, { calls: per(p.calls), tris: per(p.tris), full: per(p.full) }]),
  );
  /* A tick of the clock in which the game drew nothing is not a frame. */
  const log = counted.log.filter(([, triangles]) => triangles > 0);
  const cost: FrameCost = {
    steady,
    callSpread: spreadOf(log.map(([calls]) => calls)),
    triangleSpread: spreadOf(log.map(([, triangles]) => triangles)),
    id: scene.id,
    tier,
    frames,
    calls: per(Object.values(counted.passes).reduce((sum, p) => sum + p.calls, 0)),
    triangles: per(Object.values(counted.passes).reduce((sum, p) => sum + p.tris, 0)),
    passes,
    uploadBytes: per(counted.upload),
    commits: per(counted.commits),
    rendered: ranked(counted.rendered),
    began: ranked(counted.began),
    owners: Object.entries(owned)
      .map(([who, d]) => ({
        who,
        calls: Math.round((d.calls / ownedFrames) * 10) / 10,
        tris: Math.round(d.tris / ownedFrames),
      }))
      .sort((a, b) => b.tris - a.tris),
    scriptMs: summary.scriptMs,
    profile: summary.rows,
    errors,
  };
  return cost;
}

function print(cost: FrameCost): void {
  console.log(
    `\n${cost.id} (${cost.tier}): ${cost.calls} calls, ${cost.triangles} triangles, ` +
      `${Math.round(cost.uploadBytes / 1024)} KB uploaded, ${cost.commits} React commits, ` +
      `${cost.scriptMs} ms script a frame, over ${cost.frames} frames`,
  );
  const range = ({ low, middle, high }: Spread): string => `${low} to ${high}, middle ${middle}`;
  console.log(
    `  spread: calls ${range(cost.callSpread)}; triangles ${range(cost.triangleSpread)}` +
      (cost.steady ? '' : '  NOT STEADY: these numbers will not repeat'),
  );
  for (const [key, p] of Object.entries(cost.passes).sort((a, b) => b[1].tris - a[1].tris))
    console.log(`  pass ${key.padEnd(18)} ${p.calls} calls  ${p.tris} tris  ${p.full} full-screen`);
  console.log(`  rendered: ${cost.rendered.map(([n, k]) => `${n} ${k}`).join(', ')}`);
  console.log(`  set off by: ${cost.began.map(([n, k]) => `${n} ${k}`).join(', ')}`);
  for (const row of cost.owners.slice(0, 30))
    console.log(
      `  drawn ${String(row.calls).padStart(6)} calls ${String(row.tris).padStart(8)} tris  ${row.who}`,
    );
  for (const row of cost.profile)
    console.log(`  ${row.totalMs.toFixed(2)} ms (self ${row.selfMs.toFixed(2)})  ${row.where}`);
  for (const error of cost.errors) console.log(`  ERROR ${error}`);
}

async function main(): Promise<void> {
  const ids = flag('scenes')?.split(',') ?? PERF_SCENES.map((scene) => scene.id);
  const tier = (flag('tier') ?? 'mid') as DeviceTier;
  const given = flag('base-url');
  const served: Served =
    given === undefined
      ? await serve('dev', Number(flag('port') ?? '51823'))
      : { baseUrl: given, stop: () => undefined };
  const browser = await launch();
  const costs: FrameCost[] = [];
  try {
    for (const scene of PERF_SCENES.filter((one) => ids.includes(one.id))) {
      const context = await browser.newContext({
        viewport: PHONE,
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: Number(flag('dsf') ?? '1'),
      });
      const cost = await measure(await context.newPage(), served.baseUrl, scene, tier);
      print(cost);
      const over = has('check') ? overBudget(cost, scene.kind) : [];
      for (const what of over) console.log(`  OVER BUDGET: ${what}`);
      if (over.length > 0) process.exitCode = 1;
      costs.push(cost);
      await context.close();
    }
  } finally {
    await browser.close();
    served.stop();
  }
  const json = flag('json');
  if (json !== undefined) writeFileSync(json, `${JSON.stringify(costs, null, 2)}\n`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
