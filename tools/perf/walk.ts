/**
 * Walks a player round a place and says what every long frame was spent on.
 *
 *   tools/dev/heavy.sh pnpm perf:walk --keep /tmp/walk --only-build
 *   flock /tmp/roomate-render.lock pnpm perf:walk --keep /tmp/walk --place flat
 *
 * What a phone pays for in the middle of a walk is work left for the first
 * time something is seen: a shader built, a picture or a shape sent to the
 * card, a model unpacked. So this counts those from the moment the door
 * opens, frame by frame, with where he stood, and names the shaders. The
 * budget (`walkBudget.ts`) allows no new shader at all: on the founder's
 * phone the picture stood for up to 3.9 s while they were built (23 December).
 *
 * `--sideways` holds the phone on its side. `--garbage` also counts what was thrown away.
 *
 * Draws are counted and not made (`--drawn` makes them), so the script's time
 * is the game's own on this machine. No frame rate, and never a phone's time.
 */

import { writeFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { flag, has, launch, seedScript } from './browser.ts';
import { readKey } from './shaderKeys.ts';
import { tripBuild } from './tripBuild.ts';
import { walkFaults, type WalkFrame } from './walkBudget.ts';

interface Spot {
  readonly name: string;
  readonly x: number;
  readonly z: number;
}

/** Round flat 3B as the founder went: the table, the kitchen, the back rooms, and home. */
const FLAT_WALK: readonly Spot[] = [
  { name: 'the front door', x: 1.3, z: 2.6 },
  { name: 'the living room', x: 5.2, z: 3.2 },
  { name: 'the dining table', x: 7, z: 2.1 },
  { name: 'the kitchen', x: 10.2, z: 2.2 },
  { name: 'the corridor', x: 7, z: 5.5 },
  { name: 'bedroom A', x: 2.4, z: 7.8 },
  { name: 'the bathroom', x: 10.5, z: 7.4 },
  { name: 'the study', x: 13.6, z: 2.6 },
  { name: 'the living room again', x: 5.2, z: 3.2 },
];

const ROW = 'mainland/riverside/market-row';
/** Every other place: walked by the stick alone, out and back. */
const PLACES: Readonly<Record<string, string | null>> = {
  flat: null,
  row: ROW,
  shop: `${ROW}/block-d/green-crate`,
  beach: 'beach',
  '12a': 'mainland/riverside/tower-quay/block-a/tern-house/f12/12a',
  'number-4': 'mainland/riverside/larkhill/fern-close/number-4/f0',
  lobby: `${ROW}/block-j/the-overnight/f0`,
  airport: 'mainland/riverside/airport-edge/terminal-block/riverside-international',
};

/** Counts at the WebGL calls themselves, a frame at a time. */
const WATCH = `(() => {
  const P = WebGL2RenderingContext.prototype;
  const names = new WeakMap(), shaders = new WeakMap();
  const w = window.__walk = { frames: [], dry: false, at: 'behind the door', open: false };
  const fresh = () => ({ t: performance.now(), ms: 0, at: w.at, open: w.open, programs: [], pictures: 0, pictureBytes: 0, shapeBytes: 0, waited: 0, task: 0 });
  let now = fresh();
  const wrap = (name, f) => { const was = P[name]; if (was) P[name] = function (...a) { return f.call(this, was, a); }; };
  wrap('shaderSource', function (was, a) { shaders.set(a[0], a[1]); return was.apply(this, a); });
  wrap('attachShader', function (was, a) { const s = shaders.get(a[1]) ?? ''; const m = /#define SHADER_NAME (\\S+)/.exec(s); names.set(a[0], (m && m[1]) || names.get(a[0]) || 'unnamed'); return was.apply(this, a); });
  wrap('linkProgram', function (was, a) { now.programs.push(names.get(a[0]) ?? '?'); return was.apply(this, a); });
  const size = (x) => (x && x.byteLength) || (x && x.width ? x.width * x.height * 4 : 0);
  for (const name of ['texImage2D', 'texSubImage2D', 'texSubImage3D', 'compressedTexSubImage2D', 'compressedTexImage2D', 'compressedTexSubImage3D'])
    wrap(name, function (was, a) { const bytes = size(a.findLast((x) => x && typeof x === 'object')); if (bytes > 4096) { now.pictures++; now.pictureBytes += bytes; } return was.apply(this, a); });
  for (const name of ['bufferData', 'bufferSubData'])
    wrap(name, function (was, a) { const x = a.find((one) => one && one.byteLength); now.shapeBytes += size(x); return was.apply(this, a); });
  /* Asked for an answer, the page waits for the driver to have one. */
  for (const name of ['getProgramParameter', 'getUniformLocation', 'getActiveUniform', 'getActiveAttrib', 'getProgramInfoLog', 'getShaderInfoLog', 'readPixels'])
    wrap(name, function (was, a) { const from = performance.now(); const got = was.apply(this, a); now.waited += performance.now() - from; return got; });
  for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'])
    wrap(name, function (was, a) { return w.dry ? undefined : was.apply(this, a); });
  const ext = P.getExtension, seen = new WeakSet();
  P.getExtension = function (name) {
    const got = ext.call(this, name);
    if (name !== 'WEBGL_multi_draw' || !got || seen.has(got)) return got;
    seen.add(got);
    for (const method of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL']) { const real = got[method].bind(got); got[method] = (...a) => (w.dry ? undefined : real(...a)); }
    return got;
  };
  new PerformanceObserver((list) => { for (const e of list.getEntries()) { const f = w.frames.findLast((one) => one.t <= e.startTime + 1) ?? now; f.task = Math.max(f.task, e.duration); } }).observe({ entryTypes: ['longtask'] });
  const tick = () => { now.ms = performance.now() - now.t; w.frames.push(now); now = fresh(); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
})()`;

const READY =
  "window.__trip?.load.getState().stage === 'ready' && !window.__trip.usePlace.getState().placing";
const OPEN = `${READY} && !window.__trip.load.getState().veilUp && !window.__trip.load.getState().curtainUp`;

const KEYS = [
  ['KeyW', 0, -1],
  ['KeyS', 0, 1],
  ['KeyA', -1, 0],
  ['KeyD', 1, 0],
] as const;

/** Holds the keys that take him towards a point, re-read against the camera as he goes. True if he got there. */
async function walkTo(page: Page, to: Spot, patienceMs: number): Promise<boolean> {
  const held = new Set<string>();
  const until = Date.now() + patienceMs;
  try {
    while (Date.now() < until) {
      const at = await page.evaluate<{ x: number; z: number; yaw: number }>(
        '({ x: window.__trip.body.x, z: window.__trip.body.z, yaw: window.__trip.view.yaw })',
      );
      const dx = to.x - at.x;
      const dz = to.z - at.z;
      const far = Math.hypot(dx, dz);
      if (far < 0.45) return true;
      const yaw = (at.yaw * Math.PI) / 180;
      /* The way back from `toWorld` (client `input/useInput.ts`). */
      const sx = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / far;
      const sz = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / far;
      for (const [key, kx, kz] of KEYS) {
        const want = kx * sx + kz * sz > 0.38;
        if (want === held.has(key)) continue;
        if (want) await page.keyboard.down(key);
        else await page.keyboard.up(key);
        if (want) held.add(key);
        else held.delete(key);
      }
      await page.waitForTimeout(60);
    }
    return false;
  } finally {
    for (const key of held) await page.keyboard.up(key);
  }
}

interface TraceEvent {
  readonly name: string;
  readonly dur?: number;
  readonly args?: { readonly usedHeapSizeBefore?: number; readonly usedHeapSizeAfter?: number };
}

/** What the page threw away on the walk, and how long it stood still to clear it up. */
function sayGarbage(trace: Buffer, seconds: number): void {
  const { traceEvents } = JSON.parse(trace.toString()) as { traceEvents: readonly TraceEvent[] };
  const sweeps = traceEvents.filter(({ name, dur }) => /^M(ajor|inor)GC$/.test(name) && dur);
  const freed = sweeps.map(({ args }) =>
    Math.max(0, (args?.usedHeapSizeBefore ?? 0) - (args?.usedHeapSizeAfter ?? 0)),
  );
  const ms = sweeps.map(({ dur = 0 }) => dur / 1000);
  const sum = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0);
  console.log(
    `  garbage: ${(sum(freed) / 1e6 / seconds).toFixed(1)} MB a second over ${seconds.toFixed(0)} s, cleared ${String(sweeps.length)} times in ${sum(ms).toFixed(0)} ms in all, the longest ${Math.max(0, ...ms).toFixed(1)} ms`,
  );
}

interface Made {
  readonly callFrame: {
    readonly functionName: string;
    readonly url: string;
    readonly lineNumber: number;
  };
  readonly selfSize: number;
  readonly children: readonly Made[];
}

/** Who asked for the memory, by the function that made it and the two it was called by. */
function sayWhoMadeIt(head: Made, seconds: number): void {
  const by = new Map<string, number>();
  const nameOf = ({ callFrame }: Made): string =>
    `${callFrame.functionName || 'unnamed'} ${callFrame.url.split('/').at(-1) ?? ''}:${String(callFrame.lineNumber + 1)}`;
  const visit = (node: Made, callers: readonly string[]): void => {
    const here = [nameOf(node), ...callers].slice(0, 4);
    if (node.selfSize > 0)
      by.set(here.join(' < '), (by.get(here.join(' < ')) ?? 0) + node.selfSize);
    for (const child of node.children) visit(child, here);
  };
  visit(head, []);
  console.log('  who made it, MB a second:');
  for (const [who, bytes] of [...by].sort((a, b) => b[1] - a[1]).slice(0, 25))
    console.log(`    ${(bytes / 1e6 / seconds).toFixed(2).padStart(6)}  ${who}`);
}

async function main(): Promise<void> {
  const served = await tripBuild(flag('keep'), has('only-build'));
  const name = flag('place') ?? 'flat';
  const place = PLACES[name];
  if (place === undefined) throw new Error(`No place called ${name}.`);
  const seconds = Number(flag('seconds') ?? '110');
  const until = Date.now() + seconds * 1000;
  const browser = await launch();
  try {
    const context = await browser.newContext({
      viewport: has('sideways') ? { width: 844, height: 390 } : { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 1,
      serviceWorkers: 'block',
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => {
      console.log(`  ERROR ${error.message}`);
    });
    await page.addInitScript(WATCH);
    await page.addInitScript(seedScript('medium'));
    await page.goto(`${served.url}?debug=1&hour=15#play`);
    await page.waitForFunction('window.__trip !== undefined', undefined, { timeout: 60_000 });
    if (!has('drawn')) await page.evaluate('window.__walk.dry = true');
    await page.waitForFunction(OPEN, undefined, { timeout: 90_000 });
    if (place !== null) {
      await page.evaluate("window.__walk.at = 'behind the next door'");
      await page.evaluate(
        name === 'beach'
          ? "window.__trip.ride('beach')"
          : `window.__trip.usePlace.getState().placeAt(${JSON.stringify(place)}, window.__trip.arrival(${JSON.stringify(place)}))`,
      );
      await page.waitForTimeout(500);
      await page.waitForFunction(OPEN, undefined, { timeout: 90_000 });
    }
    const programs = 'window.__trip.canvas()?.gl.info.programs ?? []';
    const before = await page.evaluate<string[]>(`(${programs}).map((one) => one.cacheKey)`);
    const heap = await context.newCDPSession(page);
    if (has('garbage')) {
      await browser.startTracing(page, { categories: ['devtools.timeline'] });
      await heap.send('HeapProfiler.startSampling', {
        samplingInterval: 8192,
        includeObjectsCollectedByMajorGC: true,
        includeObjectsCollectedByMinorGC: true,
      });
    }
    const openedAt = Date.now();
    await page.evaluate("window.__walk.open = true; window.__walk.at = 'the door opens'");

    if (place === null) {
      for (const spot of FLAT_WALK) {
        if (Date.now() > until) break;
        await page.evaluate(`window.__walk.at = ${JSON.stringify(`to ${spot.name}`)}`);
        let there = true;
        const steps = await page.evaluate<{ x: number; z: number }[]>(
          `window.__trip.route({ x: window.__trip.body.x, z: window.__trip.body.z }, ${JSON.stringify(spot)})`,
        );
        for (const step of [...steps, spot])
          there = await walkTo(page, { ...spot, x: step.x, z: step.z }, 5000);
        const from = await page.evaluate<{ x: number; z: number }>(
          '({ x: window.__trip.body.x, z: window.__trip.body.z })',
        );
        console.log(
          `  ${there ? 'at' : 'not quite at'} ${spot.name} (${from.x.toFixed(1)}, ${from.z.toFixed(1)})`,
        );
      }
    } else {
      for (let turn = 0; Date.now() < until; turn += 1) {
        const key = ['KeyW', 'KeyD', 'KeyS', 'KeyA'][turn % 4] ?? 'KeyW';
        await page.evaluate(`window.__walk.at = 'walk ${String(turn + 1)}'`);
        await page.keyboard.down(key);
        await page.waitForTimeout(3500);
        await page.keyboard.up(key);
      }
    }

    const frames = (await page.evaluate<WalkFrame[]>('window.__walk.frames')).filter(
      (one) => one.open,
    );
    const after = await page.evaluate<string[]>(`(${programs}).map((one) => one.cacheKey)`);
    const first = frames[0]?.t ?? 0;
    console.log(
      `${name}: ${String(before.length)} shaders when the door opened, ${String(frames.length)} frames`,
    );
    console.log('  at s   frame   task  waited  shaders  pictures (MB)  shapes MB  where');
    for (const one of frames) {
      if (
        one.task < 50 &&
        one.programs.length === 0 &&
        one.pictureBytes < 1e6 &&
        one.shapeBytes < 1e6
      )
        continue;
      console.log(
        `${((one.t - first) / 1000).toFixed(1).padStart(6)} ${one.ms.toFixed(0).padStart(7)} ${one.task.toFixed(0).padStart(6)} ${one.waited.toFixed(0).padStart(7)} ${String(one.programs.length).padStart(8)} ${`${String(one.pictures)} (${(one.pictureBytes / 1e6).toFixed(1)})`.padStart(14)} ${(one.shapeBytes / 1e6).toFixed(1).padStart(10)}  ${one.at}  ${[...new Set(one.programs)].join(' ')}`,
      );
    }
    const known = new Set(before);
    const added = after.filter((key) => !known.has(key));
    console.log(
      `  ${String(added.length)} shaders in the renderer that were not there at the door:`,
    );
    for (const key of added) {
      const read = readKey(key);
      console.log(
        `    ${read.shader} | ${read.added} | ${read.switches.join(' ')} | ${JSON.stringify(read.counts)}`,
      );
    }
    if (has('garbage')) {
      const { profile } = await heap.send('HeapProfiler.stopSampling');
      const passed = (Date.now() - openedAt) / 1000;
      sayGarbage(await browser.stopTracing(), passed);
      sayWhoMadeIt(profile.head, passed);
    }
    const json = flag('json');
    if (json !== undefined) writeFileSync(json, JSON.stringify({ before, after, frames }));
    const faults = walkFaults(frames);
    for (const fault of faults) console.log(`  FAULT ${fault}`);
    if (faults.length > 0) process.exitCode = 1;
  } finally {
    await browser.close();
    await served.close();
  }
}

await main();
