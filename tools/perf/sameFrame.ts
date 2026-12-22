/**
 * Proves the frame-cost shortcuts change nothing on screen.
 *
 *   flock -w 1500 /tmp/roomate-render.lock pnpm exec tsx tools/perf/sameFrame.ts --base-url http://127.0.0.1:5201 --scene street-day --out <dir>
 *
 * It walks the raccoon, stops the clock at several moments, and draws each
 * stopped moment four ways: as the game draws it, again as it draws it (what
 * two draws of one frame differ by anyway), with every still caster drawn
 * afresh into the shadow map (`render/StillShadows.ts`), and with nothing
 * culled (`perf/tileGeometry.ts`). It reports how many pixels differ. A
 * shadow that trailed, or a tile that vanished, would show here. The pictures
 * are the canvas alone, so they come out even where one frame takes seconds.
 * Options: `--size 844x390`, `--dsf 2`, `--moments <n>`, `--tier low`, `--settle <ms>`.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TIER_QUALITY, type DeviceTier } from '../../packages/content/src/perf/budgets.ts';
import { flag, launch, seedScript } from './browser.ts';
import { PERF_SCENES } from './scenes.ts';

const ROOTS = `(() => {
  const roots = window.__fiberRoots = new Set();
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { renderers: new Map(), supportsFiber: true, inject: () => 1,
    onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, onCommitFiberRoot: (_, root) => { roots.add(root); } };
})()`;

/** Finds the scene's store and gives the page the ways to stop, draw and read a frame. */
const BENCH = `(() => {
  let state = null;
  for (const root of window.__fiberRoots) {
    const stack = [root.current.child];
    while (stack.length && !state) {
      const f = stack.pop(); if (!f) continue;
      stack.push(f.sibling, f.child);
      const o = f.stateNode && f.stateNode.object;
      if (o && o.isObject3D && o.__r3f) state = o.__r3f.root;
    }
    if (state) break;
  }
  if (!state) return null;
  const get = () => state.getState();
  const stamp = get().scene.getObjectByName('still-shadows');
  let at = 0; let held = []; let culled = [];
  const draw = () => {
    get().advance(at, true);
    const source = get().gl.domElement;
    const c = document.createElement('canvas'); c.width = source.width; c.height = source.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(source, 0, 0);
    return { c, data: g.getImageData(0, 0, c.width, c.height).data };
  };
  const differ = (a, b) => {
    let n = 0; let worst = 0;
    for (let i = 0; i < a.length; i += 4) {
      const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
      if (d > 8) n++;
      if (d > worst) worst = d;
    }
    return { pixels: n, worst };
  };
  const stampDraw = stamp && stamp.onBeforeShadow;
  window.__bench = {
    still: Boolean(stamp),
    stop() { get().setFrameloop('never'); at = get().clock.elapsedTime; draw(); },
    go() { get().setFrameloop('always'); },
    compare() {
      const game = draw();
      const again = draw();
      held = [];
      get().scene.traverse((o) => {
        if (!o.isMesh || o.castShadow) return;
        const asked = o.__r3f && o.__r3f.props && o.__r3f.props.castShadow;
        let model = false;
        for (let p = o; p && !model; p = p.parent) model = Boolean(p.__r3f && p.__r3f.type === 'primitive');
        if (asked || (model && o.receiveShadow)) held.push(o);
      });
      for (const o of held) o.castShadow = true;
      if (stamp) stamp.onBeforeShadow = () => {};
      const fresh = draw();
      for (const o of held) o.castShadow = false;
      /* The control: with the kept shadows gone altogether, the picture has to change. */
      const bare = draw();
      if (stamp) stamp.onBeforeShadow = stampDraw;
      culled = [];
      get().scene.traverse((o) => { if (o.isMesh && o.frustumCulled) culled.push(o); });
      for (const o of culled) o.frustumCulled = false;
      const all = draw();
      for (const o of culled) o.frustumCulled = true;
      return { casters: held.length, of: game.data.length / 4, again: differ(game.data, again.data),
        shadows: differ(game.data, fresh.data), bare: differ(game.data, bare.data), culling: differ(game.data, all.data),
        game: game.c.toDataURL('image/png'), fresh: fresh.c.toDataURL('image/png') };
    },
  };
  return Boolean(stamp);
})()`;

interface Difference {
  readonly pixels: number;
  readonly worst: number;
}

interface Compared {
  readonly casters: number;
  readonly of: number;
  readonly again: Difference;
  readonly shadows: Difference;
  readonly bare: Difference;
  readonly culling: Difference;
  readonly game: string;
  readonly fresh: string;
}

const said = ({ pixels, worst }: Difference): string => `${pixels} px (worst ${worst})`;

async function main(): Promise<void> {
  const scene = PERF_SCENES.find((one) => one.id === (flag('scene') ?? 'flat'));
  const baseUrl = flag('base-url');
  const out = flag('out');
  if (scene === undefined || baseUrl === undefined || out === undefined)
    throw new Error('Needs --scene, --base-url and --out.');
  const [width = 390, height = 844] = (flag('size') ?? '390x844').split('x').map(Number);
  mkdirSync(out, { recursive: true });
  const browser = await launch();
  try {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: Number(flag('dsf') ?? '1'),
    });
    const page = await context.newPage();
    await page.addInitScript(ROOTS);
    await page.addInitScript(seedScript(TIER_QUALITY[(flag('tier') ?? 'mid') as DeviceTier]));
    await page.goto(
      `${baseUrl}/?${[scene.query, 'debug=1'].filter((q) => q !== '').join('&')}#play`,
      {
        timeout: 120_000,
      },
    );
    await page.waitForFunction('window.__roomateBudget !== undefined', undefined, {
      timeout: 120_000,
    });
    await page.waitForTimeout(Number(flag('settle') ?? '25000'));
    const kept = await page.evaluate<boolean | null>(BENCH);
    console.log(`${scene.id}: still shadows ${kept === true ? 'on' : 'NOT on'}`);
    /* Standing where the scene opens, then on the move: the first is the one to lay beside another build's. */
    const keys = [null, 'w', 'd', 's', 'a'].slice(0, Number(flag('moments') ?? '5'));
    for (const [i, key] of keys.entries()) {
      if (key !== null) await page.keyboard.down(key);
      await page.waitForTimeout(key === null ? 0 : 3000);
      await page.evaluate('window.__bench.stop()');
      if (key !== null) await page.keyboard.up(key);
      const seen = await page.evaluate<Compared>('window.__bench.compare()');
      console.log(
        `moment ${i + 1} (${key === null ? 'standing' : `walking ${key}`}), ${seen.casters} still casters, ${seen.of} px: ` +
          `same twice ${said(seen.again)}, shadows afresh ${said(seen.shadows)}, nothing culled ${said(seen.culling)}, without them (must differ) ${said(seen.bare)}`,
      );
      for (const name of ['game', 'fresh'] as const)
        writeFileSync(
          join(out, `${scene.id}-${i + 1}-${name}.png`),
          Buffer.from(seen[name].split(',')[1] ?? '', 'base64'),
        );
      await page.evaluate('window.__bench.go()');
    }
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
