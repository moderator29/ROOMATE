/**
 * Walks Market Row from end to end, the same walk every time, and says what
 * it costs and where it stops.
 *
 *     pnpm perf:row-walk --build --dist <folder>            (heavy: once a version)
 *     pnpm perf:row-walk --dist <folder> --out <folder>     (holds the render lock)
 *
 * Three passes, on an upright phone's screen:
 *
 * - `stalls`: he goes the length of the pavement, `STEP_M` at a time, with the
 *   crowd going about its day, and every frame twice as long as the middle one
 *   is listed with where he was and what it was spent in. Draws are left out, because a
 *   software renderer would drown the script; shaders are still built. He is
 *   put at each step, not walked by a thumb, so two versions make one walk.
 * - `stand`: the same for three minutes on one spot, for what comes round by the
 *   clock and not by the step.
 * - `views`: every 20 metres, looking each way, at 12:00, 18:00 and 23:00 with
 *   everybody held still: draws, triangles, shaders, the camera's own heading
 *   and a picture.
 *
 * Times are this machine's, to set beside another run on it. Never a frame
 * rate and never a phone's time. `--pass stalls|stand|views`, `--hours 12,18,23`.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Browser, Page } from '@playwright/test';
import { flag, has, launch, seedScript } from './browser.ts';
import { spreadOf, workBetween, type CpuProfile } from './frameProfile.ts';
import { tripBuild } from './tripBuild.ts';

/** The north pavement of the Row, its whole length, metres. */
const WALK = { z: 18, from: -92, to: 112 } as const;
const STEP_M = 1;
const STAND = { x: -45, seconds: 180 } as const;
/** A brisk walk: 2.2 metres a second. */
const STEP_MS = 455;
const VIEW_EVERY_M = 20;
/** A frame this many times the middle one is a stall, and never one shorter than this. */
const STALL_TIMES = 2;
const STALL_MS = 50;
const EAST = Math.PI / 2;

const NO_DRAWS = `(() => {
  const P = WebGL2RenderingContext.prototype;
  const skip = () => {};
  for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) P[name] = skip;
  const ext = P.getExtension;
  P.getExtension = function (name) {
    const got = ext.call(this, name);
    if (name === 'WEBGL_multi_draw' && got) { got.multiDrawElementsWEBGL = skip; got.multiDrawArraysWEBGL = skip; }
    return got;
  };
})()`;

/** What a stall was, by the functions that name it, the first that fits. */
const KINDS: readonly (readonly [kind: string, sign: RegExp])[] = [
  ['shader built', /WebGLProgram|getProgram|acquireProgram|onFirstUse|compile/],
  ['file decoded', /parse|Loader|decode|transcod|createTexture|texImage|uploadTexture/i],
  ['picture painted', /closePath|drawImage|fillText|getImageData|bakeGradeLut/],
  ['geometry built', /Geometry|merge|kitBuilding|build[A-Z]/],
  ['people changed over', /Crowd|Passer|Skinned|clone|LOD|Rig/],
  ['React placed things', /commit|render|performWork|reconcile/i],
];

const place = (x: number, z: number, facing: number): string =>
  `window.__trip.usePlace.getState().placeAt(window.__trip.street, ${JSON.stringify({ x, z, facing })})`;

async function arrive(browser: Browser, url: string, query: string, first: string): Promise<Page> {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
    serviceWorkers: 'block',
  });
  await context.addInitScript(seedScript('medium'));
  if (query.includes('nodraws')) await context.addInitScript(NO_DRAWS);
  const page = await context.newPage();
  await page.goto(`${url}?debug=1&${query}#play`, { waitUntil: 'commit' });
  await page.waitForFunction(
    `performance.getEntriesByName('roomate:first-playable').length > 0`,
    undefined,
    { timeout: 120_000 },
  );
  await page.evaluate(first);
  await page.waitForTimeout(400);
  await page.waitForFunction(`window.__trip.load.getState().stage === 'ready'`, undefined, {
    timeout: 150_000,
  });
  await page.waitForTimeout(9_000);
  return page;
}

/** When the page's own mark was made, by the profile's clock. */
function markAt({ nodes, samples, timeDeltas }: CpuProfile): number {
  const id = nodes.find(({ callFrame }) => callFrame.functionName === 'rowWalkMark')?.id;
  const first = id === undefined ? -1 : samples.indexOf(id);
  if (first < 0) throw new Error('The profile never saw the mark.');
  return timeDeltas.slice(0, first + 1).reduce((sum, delta) => sum + delta, 0) / 1000;
}

async function stalls(browser: Browser, url: string, still: boolean): Promise<unknown> {
  const from = still ? STAND.x : WALK.from;
  const page = await arrive(browser, url, 'hour=12&nodraws', place(from, WALK.z, EAST));
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 1000 });
  await cdp.send('Profiler.start');
  /* The profile and the page keep different clocks: one moment both can see, by its name. */
  const began = await page.evaluate<number>(
    '(function rowWalkMark() { const from = performance.now(); while (performance.now() < from + 12); return from; })()',
  );
  /* Stepped inside the page, so the tool's own round trips are not in it. */
  const { steps, frames } = await page.evaluate<{
    steps: [number, number][];
    frames: [number, number][];
  }>(`new Promise((done) => {
    const at = []; const frames = []; let last = performance.now(); let going = true; let x = ${String(from)};
    const tick = () => { const now = performance.now(); frames.push([last - ${String(began)}, now - last]); last = now; if (going) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    if (${String(still)}) { setTimeout(() => { going = false; done({ steps: at, frames }); }, ${String(STAND.seconds * 1000)}); return; }
    const step = () => {
      if (x > ${String(WALK.to)}) { going = false; done({ steps: at, frames }); return; }
      at.push([performance.now() - ${String(began)}, x]);
      window.__trip.usePlace.getState().placeAt(window.__trip.street, { x, z: ${String(WALK.z)}, facing: ${String(EAST)} });
      x += ${String(STEP_M)};
      setTimeout(step, ${String(STEP_MS)});
    };
    step();
  })`);
  const { profile } = (await cdp.send('Profiler.stop')) as unknown as { profile: CpuProfile };
  await page.context().close();
  const mark = markAt(profile);
  const { middle } = spreadOf(frames.map(([, ms]) => ms));
  const all = frames
    .filter(([, ms]) => ms > Math.max(STALL_MS, middle * STALL_TIMES))
    .sort((a, b) => b[1] - a[1])
    .map(([atMs, ms]) => {
      const x = steps.filter(([at]) => at <= atMs + ms).at(-1)?.[1] ?? from;
      const spent = workBetween(profile, mark + atMs, mark + atMs + ms, 60);
      const kind =
        KINDS.map(([name, sign]) => ({
          name,
          ms: Math.max(
            0,
            ...spent.filter(({ where }) => sign.test(where)).map(({ totalMs }) => totalMs),
          ),
        })).find((one) => one.ms > ms * 0.4)?.name ?? 'the frame itself';
      return { x, kind, ms, atMs, in: spent };
    });
  console.log(
    `${String(frames.length)} frames, the middle one ${String(middle)} ms; ${String(all.length)} stalls, longest first:`,
  );
  for (const { x, kind, ms, atMs, in: spent } of all.slice(0, 12)) {
    console.log(
      `  ${String(Math.round(ms))} ms at x ${String(x)}, ${String(Math.round(atMs / 1000))} s in: ${kind}`,
    );
    for (const one of spent.slice(0, 12))
      console.log(`      ${String(Math.round(one.totalMs))} ms  ${one.where}`);
  }
  return all;
}

async function views(browser: Browser, url: string, out: string): Promise<unknown> {
  const rows: unknown[] = [];
  for (const hour of (flag('hours') ?? '12,18,23').split(',')) {
    const page = await arrive(browser, url, `hour=${hour}&hold=1`, place(WALK.from, WALK.z, EAST));
    for (let x = WALK.from; x <= WALK.to; x += VIEW_EVERY_M)
      for (const [way, facing] of [
        ['east', EAST],
        ['west', -EAST],
      ] as const) {
        await page.evaluate(place(x, WALK.z, facing));
        await page.waitForTimeout(4_000);
        const row = await page.evaluate<Record<string, number>>(
          `(({ drawCalls, triangles, cameraYaw, crowdNear, crowdFar }) => ({ drawCalls, triangles, cameraYaw: Math.round(cameraYaw), crowdNear, crowdFar }))(window.__roomatePerf)`,
        );
        const name = `${hour}-${String(x)}-${way}`;
        await page.screenshot({
          path: join(out, `${name}.jpg`),
          type: 'jpeg',
          quality: 80,
          timeout: 60_000,
        });
        console.log(name, JSON.stringify(row));
        rows.push({ hour, x, way, ...row });
      }
    await page.context().close();
  }
  return rows;
}

const server = await tripBuild(flag('dist'), has('build'));
const browser = await launch();
const out = flag('out') ?? '.';
mkdirSync(out, { recursive: true });
try {
  for (const [name, pass] of [
    ['stalls', () => stalls(browser, server.url, false)],
    ['stand', () => stalls(browser, server.url, true)],
    ['views', () => views(browser, server.url, out)],
  ] as const)
    if ((flag('pass') ?? name) === name)
      writeFileSync(join(out, `${name}.json`), `${JSON.stringify(await pass(), null, 1)}\n`);
} finally {
  await browser.close();
  await server.close();
}
