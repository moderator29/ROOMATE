/**
 * Which light colours a surface: the game's own frame with one source switched
 * off at a time, from one page load.
 *
 *   flock -w 2400 /tmp/roomate-render.lock pnpm exec tsx tools/world/light-probe.ts \
 *     --base-url http://127.0.0.1:5271 --query "at=corner-shop&hour=22" --out /tmp/probe
 *
 * Prints every road light near the player, then saves a picture a source and
 * the mean colour of the road in it (`--patch x,y,w,h`, CSS pixels).
 */

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { flag, launch, seedScript } from '../perf/browser.ts';
import { arrived, WORLD_READY } from './arrived.ts';

const base = flag('base-url') ?? 'http://127.0.0.1:5173';
const query = flag('query') ?? 'at=corner-shop&hour=22';
const out = flag('out') ?? '/tmp/light-probe';
const [px = 100, py = 640, pw = 190, ph = 180] = (flag('patch') ?? '').split(',').map(Number);

/** Keeps React's roots, so the probe can find the scene. */
const ROOTS = `(() => {
  const hook = window.__REACT_DEVTOOLS_GLOBAL_HOOK__ ??= { renderers: new Map(), supportsFiber: true, inject: () => 1, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {} };
  const roots = window.__fiberRoots = new Set();
  hook.onCommitFiberRoot = (_, root) => { roots.add(root); };
})()`;

/** Installs `window.__light.off(name)`, which turns every source on but one. */
const PROBE = `(async () => {
  const { roadUniforms: u } = await import('/src/world/road/roadMaterials.ts');
  let state = null;
  for (const root of window.__fiberRoots) {
    const stack = [root.current];
    while (stack.length && !state) {
      const f = stack.pop(); if (!f) continue;
      stack.push(f.sibling, f.child);
      const o = f.stateNode && f.stateNode.object;
      if (o && o.isObject3D && o.__r3f) state = o.__r3f.root;
    }
  }
  const { scene, camera } = state.getState();
  let off = 'none', count = u.uRoadLightCount.value;
  const kind = (range) => range <= 6 ? 'shopfronts' : range >= 13 ? 'streetlamps' : 'signals';
  /* three reads the count when it uploads: the lights of the kind that is off go black just before. */
  Object.defineProperty(u.uRoadLightCount, 'value', {
    set(v) { count = v; },
    get() {
      for (let i = 0; i < count; i++)
        if (off === 'road-all' || kind(u.uRoadLightRange.value[i]) === off) { const c = u.uRoadLightColor.value[i]; c.set(0, 0, 0, c.w); }
      return count;
    },
  });
  const held = [];
  scene.traverse((o) => { if (o.isLight) held.push(o); });
  const env = scene.environmentIntensity;
  const strength = new Map();
  window.__light = {
    list: () => ({
      road: Array.from({ length: count }, (_, i) => {
        const p = u.uRoadLightPos.value[i].clone().applyMatrix4(camera.matrixWorld); const c = u.uRoadLightColor.value[i];
        return [kind(u.uRoadLightRange.value[i]), p.x, p.y, p.z, c.x, c.y, c.z, c.w, u.uRoadLightRange.value[i]].map((v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v).join(' ');
      }),
      scene: held.map((l) => [l.type, '#' + l.color.getHexString(), l.intensity.toFixed(2), l.position.toArray().map((v) => v.toFixed(1)).join(',')].join(' ')),
      env, wet: u.uWetness.value, snow: u.uRoadSnow.value, fog: scene.fog && [scene.fog.color.getHexString(), scene.fog.density],
    }),
    off(name) {
      off = name;
      for (const [l, v] of strength) l.visible = v;
      strength.clear();
      scene.environmentIntensity = name === 'environment' ? 0 : env;
      for (const l of held) {
        const mine = name === 'nightlights' ? l.isPointLight : name === 'sun' ? l.isDirectionalLight : name === 'fill' ? l.isAmbientLight || l.isHemisphereLight : false;
        /* Black, not hidden: hiding one rebuilds every shader. */
        if (mine) { l.userData.was ??= l.color.clone(); l.color.setRGB(0, 0, 0); }
        else if (l.userData.was) { l.color.copy(l.userData.was); delete l.userData.was; }
      }
    },
  };
})()`;

const browser = await launch();
try {
  mkdirSync(out, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(seedScript('medium'));
  await page.addInitScript(ROOTS);
  await page.goto(`${base}/?${query}&debug=1#play`, { timeout: 120_000 });
  await arrived(page, WORLD_READY);
  await page.evaluate(PROBE);
  process.stdout.write(
    `${JSON.stringify(await page.evaluate('window.__light.list()'), null, 1)}\n`,
  );
  for (const source of (
    flag('sources') ??
    'none,streetlamps,shopfronts,signals,road-all,nightlights,fill,environment,sun'
  ).split(',')) {
    await page.evaluate(`window.__light.off(${JSON.stringify(source)})`);
    await page.waitForTimeout(1500);
    const png = await page.screenshot({ path: join(out, `off-${source}.png`), timeout: 60_000 });
    const mean = await page.evaluate<readonly number[]>(`(async () => {
      const image = await createImageBitmap(await (await fetch('data:image/png;base64,${png.toString('base64')}')).blob());
      const canvas = new OffscreenCanvas(${String(pw)}, ${String(ph)}); const g = canvas.getContext('2d');
      g.drawImage(image, ${String(-px)}, ${String(-py)});
      const d = g.getImageData(0, 0, ${String(pw)}, ${String(ph)}).data; const sum = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += d[i + c];
      return sum.map((v) => Math.round(v / (d.length / 4)));
    })()`);
    process.stdout.write(`off ${source.padEnd(12)} road rgb ${mean.join(', ')}\n`);
  }
} finally {
  await browser.close();
}
