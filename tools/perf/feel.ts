/**
 * How moving feels under the thumb.
 *
 *     render pnpm exec tsx tools/perf/feel.ts --dist <build> --scenes flat
 *
 * `<build>` is a folder made by `pnpm perf:shaders --dist <folder> --build`.
 *
 * DRAFT, 22 December. Trust: the longest frames and what ran in them, the
 * turns. Do not trust yet: the walk's start and stop (they came out empty
 * in two runs of three: he may still have been getting up from the sofa),
 * the feet (too few steps found), and `square`, which was never run.
 *
 * What `perf:input` (time to answer, stalls) and `perf:frame` (draws, script)
 * do not measure. On an upright phone with the processor slowed four times
 * and no draw made, as in `perf:input`, it puts a real touch on the stick and
 * reads the raccoon frame by frame:
 * - a start: from the touch to the first frame he has moved, and to full speed
 * - a stop: how far and how long he goes on after the thumb lifts
 * - a turn of 90 and of 180 degrees: until he faces the new way
 * - his feet: how far a planted foot slides in one step
 * - the first walk, run, wave and sit of the page: the longest gap between
 *   frames, and the script it went to, from a CPU profile
 *
 * Every number but a first is taken `--times <n>` (3) and the middle is kept.
 * Milliseconds are this machine's, slowed; frames and metres are the game's.
 * Never a frame rate. Options: `--throttle <n>`, `--json <file>`.
 */

import { writeFileSync } from 'node:fs';
import type { CDPSession, Page } from '@playwright/test';
import { watchArrivals } from './arrivals.ts';
import { flag, has, launch, seedScript } from './browser.ts';
import { stallsIn, type CpuProfile, type Stall } from './frameProfile.ts';
import { tripBuild } from './tripBuild.ts';

/** Where each scene stands him, with a clear run ahead: x, z and the way of the run, radians. */
const RUNS = {
  flat: { x: 2.9, z: 0.62, along: Math.PI / 2, street: false },
  square: { x: -93.4, z: 0, along: -Math.PI / 2, street: true },
} as const;
type Scene = keyof typeof RUNS;

/** Counts frames and makes no draw; logs where he and his feet are, once a frame. */
const WATCH = `(() => {
  window.__frameCost = { drew: 0 };
  const f = window.__feel = { log: [], on: false, touch: null };
  const roots = window.__roots = new Set();
  const hook = window.__REACT_DEVTOOLS_GLOBAL_HOOK__ ??= { renderers: new Map(), supportsFiber: true, inject: () => 1, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {} };
  hook.onCommitFiberRoot = (_, root) => { roots.add(root); };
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
  const walk = (visit) => { for (const root of roots) { const stack = [root.current]; let n = 0; while (stack.length && n++ < 400000) { const fiber = stack.pop(); if (!fiber) continue; if (visit(fiber)) return; stack.push(fiber.sibling, fiber.child); } } };
  f.find = () => {
    let scene = null; let best = null; const at = window.__roomatePerf;
    walk((fiber) => {
      const value = fiber.memoizedProps && (fiber.memoizedProps.value ?? fiber.memoizedProps.game);
      if (value && typeof value.interact === 'function' && typeof value.autoWalk === 'function') f.game = value;
      const object = fiber.stateNode && fiber.stateNode.object;
      if (object && object.isObject3D) { let top = object; while (top.parent) top = top.parent; if (!scene || top.children.length > scene.children.length) scene = top; }
      return false;
    });
    scene.traverse((node) => { if (node.name !== 'mixamorigHips') return; const e = node.matrixWorld.elements; const off = Math.hypot(e[12] - at.x, e[14] - at.z); if (!best || off < best.off) best = { off, node }; });
    f.feet = []; best.node.traverse((node) => { if (/ToeBase$/.test(node.name)) f.feet.push(node); });
    return [Boolean(f.game), f.feet.length, best.off];
  };
  const tick = (now) => {
    if (drawing) window.__frameCost.drew++; drawing = false;
    const s = window.__roomatePerf;
    if (f.on && s) f.log.push([performance.now(), s.frames, s.x, s.z, s.facing, ...(f.feet ?? []).flatMap(({ matrixWorld: { elements: e } }) => [e[12], e[13], e[14]])]);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  for (const kind of ['pointermove', 'pointerup']) window.addEventListener(kind, (e) => { if (f.touch === kind) { f.touch = null; f.touched = e.timeStamp; } }, true);
})()`;

/** One frame: when, which, where he is and faces, then each foot's x, y and z. */
type Row = readonly number[];
const at = (row: Row | undefined, i: number): number => row?.[i] ?? 0;
const [T, FRAME, X, Z, FACING, FEET] = [0, 1, 2, 3, 4, 5] as const;
const DEG = 180 / Math.PI;

const middle = (values: readonly number[]): number =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? NaN;
const round = (value: number, places = 0): number => Number(value.toFixed(places));
const gone = (a: Row | undefined, b: Row | undefined): number =>
  Math.hypot(at(b, X) - at(a, X), at(b, Z) - at(a, Z));
const between = (a: number, b: number): number =>
  Math.abs(((b - a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);

/** The last frame at or before a moment, or -1. */
const upTill = (rows: readonly Row[], ms: number): number =>
  rows.reduce((last, row, i) => (at(row, T) <= ms ? i : last), -1);

/** Metres a second over a few frames up to this one. */
function speedAt(rows: readonly Row[], i: number): number {
  const before = rows[Math.max(0, i - 3)];
  const ms = at(rows[i], T) - at(before, T);
  return ms > 0 ? (gone(before, rows[i]) * 1000) / ms : 0;
}

/** The part of a profile between two moments of the page's clock. */
function windowOf(profile: CpuProfile, zero: number, from: number, to: number): CpuProfile {
  let now = zero;
  const samples: number[] = [];
  const timeDeltas: number[] = [];
  profile.samples.forEach((id, i) => {
    now += (profile.timeDeltas[i] ?? 0) / 1000;
    if (now < from || now > to) return;
    samples.push(id);
    timeDeltas.push(profile.timeDeltas[i] ?? 0);
  });
  return { nodes: profile.nodes, samples, timeDeltas };
}

/** The furthest one planted foot slid, step by step, metres. */
function slides(rows: readonly Row[]): number[] {
  const out: number[] = [];
  for (const foot of [FEET, FEET + 3]) {
    const low = Math.min(...rows.map((row) => at(row, foot + 1)));
    let from: Row | null = null;
    let far = 0;
    let frames = 0;
    const close = (): void => {
      if (from !== null && frames > 1) out.push(far);
      from = null;
      far = 0;
      frames = 0;
    };
    for (const row of rows) {
      if (at(row, foot + 1) > low + 0.02) {
        close();
        continue;
      }
      from ??= row;
      frames += 1;
      far = Math.max(
        far,
        Math.hypot(at(row, foot) - at(from, foot), at(row, foot + 2) - at(from, foot + 2)),
      );
    }
  }
  return out;
}

interface First {
  readonly what: string;
  /** The middle gap between frames, and the longest. */
  readonly usualMs: number;
  readonly gapMs: number;
  /** Gaps over 50 ms, which are felt. */
  readonly over50: number;
  /** The game's own code in the longest one, the costliest first, callees included. */
  readonly in: Stall['in'];
}

async function measure(page: Page, url: string, scene: Scene) {
  const { street, along, x: startX, z: startZ } = RUNS[scene];
  const arrived = watchArrivals(page);
  await page.addInitScript(WATCH);
  await page.addInitScript(seedScript('medium'));
  await page.goto(`${url}?debug=1&hour=13#play`, { timeout: 120_000 });
  await page.waitForFunction('typeof window.__roomatePlace === "function"', undefined, {
    timeout: 120_000,
  });
  if (street) {
    await page.waitForFunction(
      `performance.getEntriesByName('roomate:first-playable').length > 0`,
      undefined,
      { timeout: 120_000 },
    );
    await page.evaluate(
      `window.__trip.usePlace.getState().placeAt(window.__trip.street, ${JSON.stringify({ x: startX, z: startZ, facing: along })})`,
    );
    await page.waitForTimeout(400);
    await page.waitForFunction(`window.__trip.load.getState().stage === 'ready'`, undefined, {
      timeout: 120_000,
    });
  }
  const steady = await arrived();
  const pad = await page.getByTestId('joystick').boundingBox();
  if (pad === null) throw new Error('No stick on the screen.');
  const [cx, cy] = [pad.x + pad.width / 2, pad.y + pad.height / 2];
  const cdp: CDPSession = await page.context().newCDPSession(page);
  const throttle = Number(flag('throttle') ?? '4');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  const found = await page.evaluate<unknown[]>('window.__feel.find()');

  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', px = 0, py = 0): Promise<unknown> =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: cx + px, y: cy + py }],
    });
  /** The thumb's offset that sends him this way in the world. */
  const push = async (way: number, pixels: number): Promise<readonly [number, number]> => {
    const yaw = (await page.evaluate<number>('window.__roomatePerf.cameraYaw')) / DEG;
    const [wx, wz] = [Math.sin(way), Math.cos(way)];
    return [
      (wx * Math.cos(yaw) - wz * Math.sin(yaw)) * pixels,
      (wx * Math.sin(yaw) + wz * Math.cos(yaw)) * pixels,
    ];
  };
  const home = async (): Promise<void> => {
    await page.evaluate(`window.__roomatePlace(${startX}, ${startZ}, ${along})`);
    await page.waitForTimeout(900);
  };
  const listen = (kind: 'pointermove' | 'pointerup'): Promise<unknown> =>
    page.evaluate(`window.__feel.touch = '${kind}'; window.__feel.touched = null`);
  const touchedAt = (): Promise<number> => page.evaluate<number>('window.__feel.touched');
  const record = (): Promise<unknown> =>
    page.evaluate('window.__feel.log = []; window.__feel.on = true');
  const rows = (): Promise<Row[]> =>
    page.evaluate<Row[]>('(window.__feel.on = false, window.__feel.log)');

  const RUN_PX = 70;
  const WALK_PX = Number(flag('walk-px') ?? '34');

  /* The firsts, in order, each once: after this nothing is first. */
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  await home();
  const zero = await page.evaluate<number>('performance.now()');
  await cdp.send('Profiler.start');
  await record();
  const spans: [string, number, number][] = [];
  const span = async (what: string, doing: () => Promise<unknown>, ms: number): Promise<void> => {
    const from = await page.evaluate<number>('performance.now()');
    await doing();
    await page.waitForTimeout(ms);
    spans.push([what, from, await page.evaluate<number>('performance.now()')]);
  };
  await span('standing still', () => Promise.resolve(), 1500);
  const walkPush = await push(along, WALK_PX);
  await span(
    'first walk',
    async () => {
      await touch('touchStart');
      await touch('touchMove', ...walkPush);
    },
    1200,
  );
  await span('first stop', () => touch('touchEnd'), 900);
  await home();
  const runPush = await push(along, RUN_PX);
  await span(
    'first run',
    async () => {
      await touch('touchStart');
      await touch('touchMove', ...runPush);
    },
    1000,
  );
  await touch('touchEnd');
  await page.waitForTimeout(700);
  await span('first emote', () => page.evaluate(`window.__feel.game?.emote?.('wave')`), 1500);
  if (!street)
    await span(
      'first sit',
      () => page.evaluate(`window.__feel.game?.interact('sofa', 'sit')`),
      9000,
    );
  const firstRows = await rows();
  const { profile } = (await cdp.send('Profiler.stop')) as unknown as { profile: CpuProfile };
  if (!street) {
    await page.evaluate('window.__feel.game?.cancelAction()');
    await page.waitForTimeout(2500);
  }
  const firsts: First[] = spans.map(([what, from, to]) => {
    const inside = firstRows.filter((row) => at(row, T) >= from && at(row, T) <= to);
    const gaps = inside.slice(1).map((row, i) => at(row, T) - at(inside[i], T));
    const longest = gaps.indexOf(Math.max(0, ...gaps));
    const [start, end] = [at(inside[longest], T), at(inside[longest + 1], T)];
    const [stall] = stallsIn(windowOf(profile, zero, start, end), 1, 40);
    return {
      what,
      usualMs: round(middle(gaps)),
      gapMs: round(end - start),
      over50: gaps.filter((ms) => ms > 50).length,
      in: (stall?.in ?? []).filter(({ where }) => !/react-|three-|^:0|scheduler/.test(where)),
    };
  });

  const starts: { moved: number; frames: number; full: number; speed: number }[] = [];
  const stops: { far: number; ms: number }[] = [];
  const quarter: number[] = [];
  const half: number[] = [];
  const slid: number[] = [];
  const times = Number(flag('times') ?? '3');
  for (let i = 0; i < times; i += 1)
    for (const pixels of [WALK_PX, RUN_PX]) {
      await home();
      const [px, py] = await push(along, pixels);
      await touch('touchStart');
      await page.waitForTimeout(80 + i * 7);
      await listen('pointermove');
      await record();
      await touch('touchMove', px, py);
      await page.waitForTimeout(pixels === RUN_PX ? 800 : 1300);
      const pressed = await touchedAt();
      await listen('pointerup');
      await touch('touchEnd');
      await page.waitForTimeout(700);
      const lifted = await touchedAt();
      const log = await rows();
      const pressedFrame = upTill(log, pressed);
      const first = log[0];
      const moved = log.findIndex((row) => gone(first, row) > 0.001);
      const upTo = upTill(log, lifted);
      const speeds = log.map((_, k) => speedAt(log, k));
      const top = middle(speeds.slice(Math.max(moved, upTo - 8), upTo));
      const full = speeds.findIndex((speed, k) => k > moved && speed >= 0.95 * top);
      starts.push({
        moved: at(log[moved], T) - pressed,
        frames: at(log[moved], FRAME) - at(log[pressedFrame], FRAME),
        full: at(log[full], T) - at(log[moved], T),
        speed: top,
      });
      const rest = log.findIndex((row, k) => k > upTo && gone(log[k - 1], row) < 1e-5);
      stops.push({ far: gone(log[upTo], log[rest]), ms: at(log[rest], T) - lifted });
      if (pixels === WALK_PX) slid.push(...slides(log.slice(full, upTo)));
    }
  for (let i = 0; i < times; i += 1)
    for (const [turn, into] of [
      [Math.PI / 2, quarter],
      [Math.PI, half],
    ] as const) {
      await home();
      await touch('touchStart');
      await touch('touchMove', ...(await push(along, WALK_PX)));
      await page.waitForTimeout(700);
      const way = along - turn;
      const to = await push(way, WALK_PX);
      await listen('pointermove');
      await record();
      await touch('touchMove', ...to);
      await page.waitForTimeout(900);
      const log = await rows();
      const touched = await touchedAt();
      await touch('touchEnd');
      const last = at(log.at(-1), FACING);
      const faced = log.findIndex((row) => between(at(row, FACING), last) < 5 / DEG);
      into.push(at(log[faced], T) - touched);
      await page.waitForTimeout(400);
    }
  const of = (run: boolean): typeof starts => starts.filter((_, i) => (i % 2 === 1) === run);
  const stopOf = (run: boolean): typeof stops => stops.filter((_, i) => (i % 2 === 1) === run);
  return {
    scene,
    throttle,
    steady,
    found,
    firsts,
    walk: {
      speed: round(middle(of(false).map((s) => s.speed)), 2),
      movedMs: round(middle(of(false).map((s) => s.moved))),
      movedFrames: middle(of(false).map((s) => s.frames)),
      fullSpeedMs: round(middle(of(false).map((s) => s.full))),
      slideOnM: round(middle(stopOf(false).map((s) => s.far)), 3),
      stopMs: round(middle(stopOf(false).map((s) => s.ms))),
    },
    run: {
      speed: round(middle(of(true).map((s) => s.speed)), 2),
      movedMs: round(middle(of(true).map((s) => s.moved))),
      movedFrames: middle(of(true).map((s) => s.frames)),
      fullSpeedMs: round(middle(of(true).map((s) => s.full))),
      slideOnM: round(middle(stopOf(true).map((s) => s.far)), 3),
      stopMs: round(middle(stopOf(true).map((s) => s.ms))),
    },
    turn90Ms: round(middle(quarter)),
    turn180Ms: round(middle(half)),
    footSlideCm: {
      steps: slid.length,
      middle: round(middle(slid) * 100, 1),
      worst: round(Math.max(0, ...slid) * 100, 1),
    },
  };
}

function print(got: Awaited<ReturnType<typeof measure>>): void {
  const { firsts, found, ...feel } = got;
  console.log(
    `${got.scene} at ${String(got.throttle)}x${got.steady ? '' : '  NOT STEADY'} ${JSON.stringify(found)}`,
  );
  const pace = ({
    speed,
    movedMs,
    movedFrames,
    fullSpeedMs,
    slideOnM,
    stopMs,
  }: typeof feel.walk): string =>
    `${String(speed)} m/s; moves ${String(movedMs)} ms and ${String(movedFrames)} frames after the touch, full speed ${String(fullSpeedMs)} ms on; stops in ${String(slideOnM)} m and ${String(stopMs)} ms`;
  console.log(`  walk ${pace(feel.walk)}\n  run  ${pace(feel.run)}`);
  console.log(`  turn 90 ${String(feel.turn90Ms)} ms, 180 ${String(feel.turn180Ms)} ms`);
  const { steps, middle: usual, worst } = feel.footSlideCm;
  console.log(
    `  planted foot slides ${String(usual)} cm a step, worst ${String(worst)} (${String(steps)} steps)`,
  );
  for (const { what, usualMs, gapMs, over50, in: rows } of firsts) {
    console.log(
      `  ${what}: longest frame ${String(gapMs)} ms, usual ${String(usualMs)}, over 50 ms ${String(over50)}`,
    );
    for (const { where, ms } of rows.slice(0, 5)) console.log(`      ${String(ms)} ms  ${where}`);
  }
}

async function main(): Promise<void> {
  const server = await tripBuild(flag('dist'), has('build'));
  const browser = await launch();
  const out: unknown[] = [];
  try {
    for (const scene of (flag('scenes') ?? 'flat').split(',') as Scene[]) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 1,
        serviceWorkers: 'block',
      });
      const found = await measure(await context.newPage(), server.url, scene);
      print(found);
      out.push(found);
      await context.close();
    }
  } finally {
    await browser.close();
    await server.close();
  }
  const json = flag('json');
  if (json !== undefined) writeFileSync(json, `${JSON.stringify(out, null, 2)}\n`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
