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
 * `--arriving <ms>` to measure that long after the card instead.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { LATE_DRESSING } from '../../packages/content/src/furniture/models.ts';
import { TIER_QUALITY, type DeviceTier } from '../../packages/content/src/perf/budgets.ts';
import { flag, launch, seedScript, serve, type Served } from './browser.ts';
import {
  spreadOf,
  summariseProfile,
  type CpuProfile,
  type ProfileRow,
  type Spread,
} from './frameProfile.ts';
import { CHANGED, OWNERS } from './owners.ts';
import { PERF_SCENES, type PerfScene } from './scenes.ts';

const PHONE = { width: 390, height: 844 } as const;

/** Counts at the WebGL calls themselves, so no pass can hide from it. */
const COUNTER = `(() => {
  const P = WebGL2RenderingContext.prototype;
  const ids = new WeakMap(); let next = 1; let bound = null; let view = [0, 0];
  const c = window.__frameCost = { on: false, passes: {}, upload: 0, commits: 0, rendered: {}, began: {}, blits: 0, dry: false, log: [], drew: 0 };
  const pass = () => {
    const id = bound === null ? 'screen' : (ids.get(bound) ?? (ids.set(bound, next), next++));
    const key = id + ' ' + view[0] + 'x' + view[1];
    return c.passes[key] ??= { calls: 0, tris: 0, full: 0 };
  };
  const wrap = (name, before) => { const was = P[name]; P[name] = function (...a) { before(a); return was.apply(this, a); }; };
  /* Dry, a draw is counted and not made: the script is all there, and frames come fast without a GPU. */
  const wrapDraw = (name, before) => { const was = P[name]; P[name] = function (...a) { before(a); return c.dry ? undefined : was.apply(this, a); }; };
  wrap('bindFramebuffer', (a) => { if (a[0] !== 0x8CA8) bound = a[1]; });
  wrap('viewport', (a) => { view = [a[2], a[3]]; });
  let calls = 0, tris = 0;
  /* What each frame drew, for the spread. */
  const tick = () => { if (calls > 0) c.drew++; if (c.on) c.log.push([calls, tris]); calls = 0; tris = 0; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  const draw = (mode, count, copies) => {
    calls++;
    if (!c.on) return;
    const p = pass(); p.calls++;
    if (mode !== 4) return;
    tris += (count / 3) * copies;
    p.tris += (count / 3) * copies;
    if (count === 3 && copies === 1) p.full++;
  };
  wrapDraw('drawElements', (a) => draw(a[0], a[1], 1));
  wrapDraw('drawArrays', (a) => draw(a[0], a[2], 1));
  wrapDraw('drawElementsInstanced', (a) => draw(a[0], a[1], a[4]));
  wrapDraw('drawArraysInstanced', (a) => draw(a[0], a[2], a[3]));
  /* Batched meshes draw through an extension of their own: one call, many ranges. */
  const ext = P.getExtension; const seenExt = new WeakSet();
  P.getExtension = function (name) {
    const got = ext.call(this, name);
    if (name !== 'WEBGL_multi_draw' || !got || seenExt.has(got)) return got;
    seenExt.add(got);
    for (const method of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL']) {
      const real = got[method].bind(got); const elements = method === 'multiDrawElementsWEBGL';
      got[method] = (...a) => {
        const counts = a[elements ? 1 : 3], from = a[elements ? 2 : 4], many = a[elements ? 6 : 5];
        let sum = 0; for (let i = 0; i < many; i++) sum += counts[from + i];
        draw(a[0], sum, 1);
        return c.dry ? undefined : real(...a);
      };
    }
    return got;
  };
  wrap('blitFramebuffer', () => { if (c.on) c.blits++; });
  const size = (x) => (x && x.byteLength) || 0;
  wrap('bufferSubData', (a) => { if (c.on) c.upload += a[4] ? a[4] * (a[2].BYTES_PER_ELEMENT || 1) : size(a[2]); });
  wrap('bufferData', (a) => { if (c.on) c.upload += size(a[1]); });
  wrap('texSubImage2D', (a) => { if (c.on) c.upload += size(a[8]); });
  const nameOf = (t) => t && (t.displayName || t.name || (t.type && nameOf(t.type)) || (t.render && nameOf(t.render)));
${CHANGED}
  const walk = (f) => {
    for (; f; f = f.sibling) {
      const old = f.alternate;
      if (old === f) continue;
      if ((f.flags & 1) && (f.tag === 0 || f.tag === 11 || f.tag === 15 || f.tag === 14)) {
        const n = nameOf(f.type) || '?'; c.rendered[n] = (c.rendered[n] || 0) + 1;
        /* Same props as last time: it rendered for a hook of its own, so the render began here. */
        if (old !== null && old.memoizedProps === f.memoizedProps) {
          const why = n + changed(old, f);
          c.began[why] = (c.began[why] || 0) + 1;
        }
      }
      if (old === null || f.child !== old.child) walk(f.child);
    }
  };
  const hook = window.__REACT_DEVTOOLS_GLOBAL_HOOK__ ??= { renderers: new Map(), supportsFiber: true, inject: () => 1, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {} };
  const roots = window.__fiberRoots = new Set();
  hook.onCommitFiberRoot = (_, root) => { roots.add(root); if (!c.on) return; c.commits++; try { walk(root.current); } catch {} };
})()`;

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

/** How long nothing may have been fetched for the place to count as arrived. */
const QUIET_MS = 3000;
/** Stop waiting after this: a scene that never goes quiet is measured as it is, and says so. */
const PATIENCE_MS = 90_000;

/** Frames the game has to have drawn while it was quiet: a card over an undrawn world is quiet too. */
const DRAWN_WHILE_QUIET = 30;
const DREW = 'window.__frameCost.drew';

/** Watches the page's downloads from its first; the answer is whether it went quiet in time. */
function watchArrivals(page: Page): () => Promise<boolean> {
  const open = new Set<unknown>();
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
  return async () => {
    const from = Date.now();
    /* The home's dressing is only asked for this long after the player is in. */
    const earliest = from + LATE_DRESSING.afterSeconds * 1000 + QUIET_MS;
    let quietFrom: number | null = null;
    while (Date.now() - from < PATIENCE_MS) {
      await page.waitForTimeout(250);
      const drew = await page.evaluate<number>(DREW);
      if (open.size > 0 || Date.now() - last < 500) quietFrom = null;
      else quietFrom ??= drew;
      if (quietFrom === null || Date.now() < earliest || Date.now() - last < QUIET_MS) continue;
      if (drew - quietFrom >= DRAWN_WHILE_QUIET) return true;
    }
    return false;
  };
}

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
