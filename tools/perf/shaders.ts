/**
 * Counts the shaders the street needs, and says whose they are.
 *
 *   flock -w 7000 /tmp/roomate-render.lock pnpm perf:shaders
 *
 * Goes from the flat to Fairlight Square at high quality, waits for the card
 * to lift and the late things to arrive, and writes every shader the renderer
 * has built to `docs/perf/street-shaders.json`, with the components that wear
 * it. `shaders.test.ts` holds that record to the budget in `shaderBudget.ts`.
 * It also says how long the longest frame behind the card was: comparable
 * only with another run on the same machine, never a phone's time.
 */

import { writeFileSync } from 'node:fs';
import { loadavg } from 'node:os';
import { join } from 'node:path';
import { flag, has, launch, seedScript } from './browser.ts';
import { shaderFaults, STREET_SHADERS, type StreetShader } from './shaderBudget.ts';
import { readKey } from './shaderKeys.ts';
import { tripBuild } from './tripBuild.ts';

const RECORD = join(import.meta.dirname, '../../docs/perf/street-shaders.json');
/** In the square, looking at the street, late on a winter afternoon. */
const STAND = { x: -93.4, z: 0, facing: 4.712 } as const;
const HOUR = 17.6;
/** How long the street may take: minutes on a busy machine that draws in software. */
const READY_MS = 300_000;

/** Finds the canvases through React, and times the frames. */
const WATCH = `(() => {
  const roots = window.__roots = new Set();
  const hook = window.__REACT_DEVTOOLS_GLOBAL_HOOK__ ??= { renderers: new Map(), supportsFiber: true, inject: () => 1, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {} };
  hook.onCommitFiberRoot = (_, root) => { roots.add(root); };
  window.__frames = [];
  let last = performance.now();
  const tick = () => { const now = performance.now(); window.__frames.push([last, now - last]); last = now; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
})()`;

/** Every shader's key, with the components whose meshes wear it. */
const CENSUS = `(() => {
  const owner = new Map();
  let gl = null;
  for (const root of window.__roots) {
    const stack = [[root.current.child, null]];
    while (stack.length) {
      const [fiber, above] = stack.pop();
      if (!fiber) continue;
      const type = fiber.type;
      const name = typeof type === 'function' ? type.name : type && typeof type === 'object' ? type.type?.name || type.render?.name : null;
      const here = name && name.length > 2 ? name : above;
      const object = fiber.stateNode && fiber.stateNode.object;
      if (object && object.isObject3D) { owner.set(object, here); if (object.__r3f) gl = object.__r3f.root.getState().gl; }
      stack.push([fiber.sibling, above], [fiber.child, here]);
    }
  }
  let scene = null;
  for (const object of owner.keys()) {
    let top = object;
    while (top.parent) top = top.parent;
    if (top.isScene && (!scene || top.children.length > scene.children.length)) scene = top;
  }
  const who = {};
  scene.traverse((object) => {
    let at = object;
    while (at && !owner.has(at)) at = at.parent;
    const name = (at && owner.get(at)) || 'unknown';
    for (const material of [].concat(object.material ?? []))
      for (const key of gl.properties.get(material).programs?.keys() ?? []) { (who[key] ??= {})[name] = (who[key][name] ?? 0) + 1; }
  });
  return gl.info.programs.map((one) => [one.cacheKey, Object.entries(who[one.cacheKey] ?? {}).sort((a, b) => b[1] - a[1]).map(([name]) => name)]);
})()`;

const server = await tripBuild(flag('dist'), has('build'));
const browser = await launch();
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
    serviceWorkers: 'block',
  });
  await context.addInitScript(seedScript('high'));
  await context.addInitScript(WATCH);
  const page = await context.newPage();
  await page.goto(`${server.url}?debug=1&hour=${String(HOUR)}#play`, { waitUntil: 'commit' });
  await page.waitForFunction(
    `performance.getEntriesByName('roomate:first-playable').length > 0`,
    undefined,
    { timeout: 90_000 },
  );
  await page.evaluate(
    `window.__left = performance.now(); window.__trip.usePlace.getState().placeAt(window.__trip.street, ${JSON.stringify(STAND)})`,
  );
  await page.waitForTimeout(400);
  await page
    .waitForFunction(`window.__trip.load.getState().stage === 'ready'`, undefined, {
      timeout: READY_MS,
    })
    .catch(async () => {
      /* How far it got: a busy machine is not a broken game, and both look the same from here. */
      const load = await page.evaluate(`JSON.stringify(window.__trip.load.getState())`);
      throw new Error(
        `the street was not ready after ${String(READY_MS / 1000)} s, load average ${loadavg()[0]?.toFixed(1) ?? '?'}: ${String(load)}`,
      );
    });
  const longest = await page.evaluate<number[]>(
    `window.__frames.filter(([at]) => at >= window.__left).map(([, ms]) => Math.round(ms)).sort((a, b) => b - a).slice(0, 5)`,
  );
  const ready = await page.evaluate<number>(`Math.round(performance.now() - window.__left)`);
  console.log(
    `ready in ${String(ready)} ms, longest frames behind the card ${longest.join(', ')} ms`,
  );
  await page.waitForTimeout(9000);
  const found = await page.evaluate<[string, string[]][]>(CENSUS);
  const shaders: StreetShader[] = found
    .map(([key, who]) => ({ ...readKey(key), who }))
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  console.log(`${String(shaders.length)} shaders, ${String(STREET_SHADERS)} allowed`);
  for (const fault of shaderFaults(shaders, STREET_SHADERS)) console.log(fault);
  const lines = shaders.map((one) => `  ${JSON.stringify(one)}`);
  writeFileSync(RECORD, `[\n${lines.join(',\n')}\n]\n`);
} finally {
  await browser.close();
  await server.close();
}
