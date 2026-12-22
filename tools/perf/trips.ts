/**
 * Goes outside and comes home again, and says what is left behind.
 *
 *   flock -w 7000 /tmp/roomate-render.lock pnpm perf:trips --trips 5
 *
 * The flat and the street are two canvases, so every crossing starts a new
 * graphics context and should let the last one go. This counts the contexts
 * the page still holds after a full garbage collection, how many of those are
 * still alive on the GPU, the renderer's own textures and geometries, and the
 * script heap. `--holders` also names what keeps an old context from being
 * collected, from a heap snapshot.
 *
 * It builds the client itself, with one line added that lets a script walk
 * through a door: the game has no such way in, and the dev server's own
 * machinery holds things a player's page does not. The window is small on
 * purpose: none of these numbers depend on it, and the drawing is in
 * software. No frame rate is measured or claimed.
 */

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
/* Vite belongs to the client's own package, and the tools borrow it from there. */
import { build, preview } from '../../apps/client/node_modules/vite/dist/node/index.js';
import { flag, has, launch, seedScript } from './browser.ts';
import { HolderSearch } from './heapHolders.ts';

const CLIENT = join(import.meta.dirname, '../../apps/client');

const WAY_IN = `
import { SEED_DISTRICT as tripStreet } from '@roomate/content';
import { useWorldLoad as tripLoad } from '../../perf/worldLoad.ts';
window.__trip = { usePlace, load: tripLoad, street: tripStreet };`;

/** Remembers every context without keeping one alive. */
const WATCH = `(() => {
  const seen = window.__contexts = [];
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    const made = get.call(this, kind, ...rest);
    if (made && /webgl/.test(kind) && !seen.some((one) => one.deref() === made)) seen.push(new WeakRef(made));
    return made;
  };
})()`;

const COUNT = `(async () => {
  for (let i = 0; i < 4; i += 1) { window.gc(); await new Promise((r) => setTimeout(r, 150)); }
  const held = window.__contexts.map((one) => one.deref()).filter(Boolean);
  const now = await window.__roomateBudget?.sample(3);
  return { made: window.__contexts.length, held: held.length, alive: held.filter((one) => !one.isContextLost()).length,
    textures: now?.gpuTextures, geometries: now?.gpuGeometries, programs: now?.programs, heapMB: Math.round(performance.memory.usedJSHeapSize / 1e6) };
})()`;

/** How long a place is waited for before turning round. Short, it leaves in the middle of loading. */
const patience = Number(flag('patience') ?? '60');

const go = (where: 'street' | 'home'): string => `(async () => {
  const { usePlace, street, load } = window.__trip;
  const at = usePlace.getState();
  window.__home ??= [at.place, at.landing];
  if ('${where}' === 'home') at.placeAt(...window.__home);
  else at.placeAt(street, { x: 0, z: 0, facing: 0 });
  const began = performance.now();
  const spent = { files: 0, shaders: 0 };
  let last = began;
  await new Promise((r) => setTimeout(r, 50));
  while (performance.now() - began < ${patience * 1000}) {
    const { stage } = load.getState();
    const now = performance.now();
    if (stage === 'ready' && now - began > 400) break;
    if (stage in spent) spent[stage] += now - last;
    last = now;
    await new Promise((r) => setTimeout(r, 50));
  }
  const took = performance.now() - began;
  /* The old canvas lets go half a second after it is taken down. */
  await new Promise((r) => setTimeout(r, 900));
  const s = (ms) => (ms / 1000).toFixed(1);
  return s(took) + ' s (files ' + s(spent.files) + ', shaders to first frames ' + s(spent.shaders) + ')';
})()`;

const trips = Number(flag('trips') ?? '5');
const out = flag('dist') ?? mkdtempSync(join(tmpdir(), 'roomate-trips-'));
if (flag('dist') === undefined || has('build')) {
  await build({
    root: CLIENT,
    logLevel: 'error',
    build: { outDir: out, emptyOutDir: true, sourcemap: false },
    plugins: [
      {
        name: 'trip-way-in',
        enforce: 'pre',
        transform: (code: string, id: string) =>
          id.endsWith('/world/place/placeStore.ts') ? `${code}\n${WAY_IN}` : null,
      },
    ],
  });
}
if (has('build')) process.exit(0);

const server = await preview({
  root: CLIENT,
  logLevel: 'error',
  build: { outDir: out },
  /* Port 0: whichever is free, so a run never lands on somebody else's server. */
  preview: { port: 0 },
});
const browser = await launch();
try {
  const context = await browser.newContext({
    viewport: { width: 117, height: 253 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
    serviceWorkers: 'block',
  });
  await context.addInitScript(
    seedScript((flag('quality') ?? 'medium') as 'low' | 'medium' | 'high'),
  );
  await context.addInitScript(WATCH);
  const page = await context.newPage();
  await page.goto(`${server.resolvedUrls?.local[0] ?? ''}?debug=1#play`, { waitUntil: 'commit' });
  await page.waitForFunction(
    `performance.getEntriesByName('roomate:first-playable').length > 0`,
    undefined,
    { timeout: 90_000 },
  );
  await page.waitForTimeout(1500);
  console.log('at home   ', JSON.stringify(await page.evaluate(COUNT)));
  for (let trip = 1; trip <= trips; trip += 1) {
    const there = await page.evaluate<string>(go('street'));
    const back = await page.evaluate<string>(go('home'));
    console.log(
      `trip ${trip}: out ${there}; home ${back}`,
      JSON.stringify(await page.evaluate(COUNT)),
    );
  }
  if (has('holders')) {
    const search = new HolderSearch();
    const cdp = await context.newCDPSession(page);
    cdp.on('HeapProfiler.addHeapSnapshotChunk', ({ chunk }) => {
      search.write(chunk);
    });
    await cdp.send('HeapProfiler.enable');
    await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
    for (const line of search.pathsTo('WebGL2RenderingContext', 12)) console.log(line);
  }
} finally {
  await browser.close();
  await server.close();
  if (flag('dist') === undefined) rmSync(out, { recursive: true, force: true });
}
