/**
 * The city as a window high or low sees it: stills of our own streets for
 * the far layer of a room's view (`scene/outside/ViewHorizon.tsx`).
 *
 *   render pnpm exec tsx tools/world/shoot-city-view.ts <baseUrl> <outDir> [low|high] [day,golden,dusk,night]
 *
 * The game's own street is loaded at the hour and drawn once more from where
 * the window is, with the lens `bake-window-view.ts` packs for: 1536 by 768,
 * 55 degrees, 7.6 degrees down. Nothing in it is from anywhere but ROOMATE.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, seedScript } from '../perf/browser.ts';
import { arrived, WORLD_READY } from './arrived.ts';

const [
  base = 'http://127.0.0.1:5173',
  outDir = '.',
  which = 'low,high',
  phases = 'day,golden,dusk,night',
] = process.argv.slice(2);

/** The clock at which the street stands in each light (`viewPhase`): its winter light runs ahead of the clock. */
const HOURS: Readonly<Record<string, number>> = { day: 11, golden: 16.3, dusk: 18, night: 22.5 };

/** Where the window is, metres, and the bearing it looks along: across a crossing to the towers, and from high among them. */
const EYES: Readonly<
  Record<string, { readonly at: readonly [number, number, number]; readonly yaw: number }>
> = {
  low: { at: [20, 22, 120], yaw: 340 },
  high: { at: [-20, 33, 40], yaw: 60 },
};

/** Keeps every canvas's root, so the scene can be drawn again from another eye. */
const WATCH = `
  window.__roots = [];
  const hook = (window.__REACT_DEVTOOLS_GLOBAL_HOOK__ ??= { renderers: new Map(), supportsFiber: true, inject: () => 1, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {} });
  const before = hook.onCommitFiberRoot;
  hook.onCommitFiberRoot = (id, root, ...rest) => { if (!window.__roots.includes(root)) window.__roots.push(root); before?.(id, root, ...rest); };
`;

const draw = (at: readonly [number, number, number], yaw: number): string => `(() => {
  const store = window.__roots.map((r) => r.containerInfo).find((c) => c && typeof c.getState === 'function' && c.getState().gl);
  const { gl, scene, camera } = store.getState();
  const eye = camera.clone();
  eye.position.set(${at.join(',')});
  eye.fov = 55; eye.aspect = 2; eye.far = 900; eye.near = 0.5;
  eye.rotation.set(-7.6 * Math.PI / 180, ${String((-yaw * Math.PI) / 180)}, 0, 'YXZ');
  eye.updateProjectionMatrix(); eye.updateMatrixWorld(true);
  const held = { x: 0, y: 0, set(x, y) { this.x = x; this.y = y; return this; } };
  const was = { size: gl.getSize(held), ratio: gl.getPixelRatio(), map: gl.toneMapping };
  gl.setPixelRatio(1); gl.setSize(1536, 768, false);
  gl.toneMapping = 6;
  gl.setRenderTarget(null);
  gl.render(scene, eye);
  const url = gl.domElement.toDataURL('image/png');
  gl.toneMapping = was.map; gl.setPixelRatio(was.ratio); gl.setSize(was.size.x, was.size.y, false);
  return url;
})()`;

mkdirSync(outDir, { recursive: true });
const browser = await launch();
try {
  for (const phase of phases.split(',')) {
    const page = await browser.newPage({ viewport: { width: 768, height: 384 } });
    page.on('pageerror', (error) => console.error(phase, error.message));
    await page.addInitScript(seedScript('medium'));
    await page.addInitScript(WATCH);
    await page.goto(`${base}/?at=square&hour=${String(HOURS[phase] ?? 12)}&hold=1&debug=1#play`, {
      timeout: 120_000,
    });
    await arrived(page, WORLD_READY);
    await page.waitForTimeout(5000);
    for (const name of which.split(',')) {
      const eye = EYES[name];
      if (eye === undefined) continue;
      const url = await page.evaluate<string>(draw(eye.at, eye.yaw));
      const file = join(outDir, `${name}-${phase}.png`);
      writeFileSync(file, Buffer.from(url.split(',')[1] ?? '', 'base64'));
      console.log(file);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
