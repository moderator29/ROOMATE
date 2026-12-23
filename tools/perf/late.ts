/**
 * What comes into a room after its door has opened.
 *
 *   tools/dev/heavy.sh pnpm perf:late --keep /tmp/walk --only-build
 *   flock /tmp/roomate-render.lock pnpm perf:late --keep /tmp/walk --places flat,shop
 *
 * Opens a place on a phone's line (`--mbps`, 12), stands still where he is put
 * down, and looks at the scene itself several times a second: every shape
 * drawn in the picture that was not there when the door opened is something
 * that came by itself. A person who walks in was there already, out of the
 * picture, and is not counted; nor is what the lens turns to, nor what a wall
 * hides from it.
 *
 * It also says how long the door stayed shut, from the page being opened with
 * nothing cached (`--throttle 4` slows the processor, `--door-only` stops there).
 *
 * `--largest` names who drew the most in the dearest frame.
 *
 * Draws are not made, so nothing here is a phone's speed: it says what came
 * and in which order, not how it looked.
 */

import type { Page } from '@playwright/test';
import { flag, has, launch, seedScript } from './browser.ts';
import { spreadOf } from './frameProfile.ts';
import { COUNTER } from './glCounter.ts';
import { OWNERS } from './owners.ts';
import { tripBuild } from './tripBuild.ts';

const ROW = 'mainland/riverside/market-row';
const PLACES: Readonly<Record<string, string | null>> = {
  flat: null,
  landing: `${ROW}/marlowe-house/floor-3`,
  row: ROW,
  shop: `${ROW}/block-d/green-crate`,
  airport: 'mainland/riverside/airport-edge/terminal-block/riverside-international',
  friend: 'mainland/riverside/larkhill/fern-close/number-9',
};
/** Ridden to, not walked into. */
const RIDES: readonly string[] = ['beach', 'train'];

interface Came {
  readonly at: number;
  readonly name: string;
  readonly away: number;
}

const OPEN =
  "window.__trip?.load.getState().stage === 'ready' && !window.__trip.usePlace.getState().placing && !window.__trip.load.getState().veilUp && !window.__trip.load.getState().curtainUp";

/** Everything drawn, and which of it is in the picture. `came` is what was not there at the door. */
const LOOK = `(() => {
  const w = window.__late = { came: [], behind: 0, from: performance.now(), there: new Set(), stop: false };
  const { scene, camera, raycaster } = window.__trip.canvas();
  const nameOf = (o) => { const names = []; for (let at = o; at && at !== scene; at = at.parent) if (at.name) names.push(at.name); const plain = [o.type, o.geometry?.type, [o.material].flat().map((m) => m && (m.name || (m.color ? m.type + ' #' + m.color.getHexString() : m.type) + (m.transparent ? ' ' + m.opacity.toFixed(2) : ''))).join('+'), 'at ' + o.getWorldPosition(o.position.clone()).toArray().map((n) => n.toFixed(1)).join(' ')].join(' '); return [...new Set(names)].slice(0, 3).join(' < ') || plain; };
  /* A person is the same person in a lighter body: somebody within a pace of where one just was. */
  let people = [];
  /* Tells what was made just now from what stood by, hidden. */
  const made = new Set();
  scene.traverse((o) => made.add(o.uuid));
  /* Hidden by a wall: something solid stands before its middle and every corner of it. */
  const hidden = (o, box, middle) => {
    const { min, max } = box;
    const spots = o.isSkinnedMesh || o.isInstancedMesh ? [middle] : [middle, ...[min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) => [min.z, max.z].map((z) => middle.clone().set(x, y, z).applyMatrix4(o.matrixWorld))))];
    const solid = [];
    scene.traverseVisible((one) => { const m = [one.material].flat()[0]; if (one.isMesh && !one.isSkinnedMesh && m && !m.transparent && m.depthWrite) solid.push(one); });
    return spots.every((spot) => { const way = spot.clone().sub(camera.position); const far = way.length(); raycaster.set(camera.position, way.normalize()); raycaster.near = 0.05; raycaster.far = far - 0.15; return far > 0.2 && raycaster.intersectObjects(solid, false).some((hit) => hit.object !== o); });
  };
  const look = (first) => {
    if (w.stop) return;
    const seen = [];
    const before = people;
    people = [];
    scene.traverseVisible((o) => {
      if (!(o.isMesh || o.isPoints || o.isSprite)) return;
      const worn = [o.material].flat();
      if (worn.every((m) => !m || m.visible === false || (m.transparent && m.opacity < 0.05))) return;
      seen.push(o);
    });
    for (const o of seen) if (o.isSkinnedMesh) people.push(o.getWorldPosition(o.position.clone()));
    for (const o of seen) {
      if (w.there.has(o.uuid)) continue;
      w.there.add(o.uuid);
      if (first) continue;
      const p = o.getWorldPosition(o.position.clone());
      if (o.isSkinnedMesh && before.some((one) => one.distanceTo(p) < 1)) continue;
      const box = o.geometry.boundingBox ?? (o.geometry.computeBoundingBox(), o.geometry.boundingBox);
      const middle = o.isSkinnedMesh || o.isInstancedMesh ? p : box.getCenter(p.clone()).applyMatrix4(o.matrixWorld);
      const on = middle.clone().project(camera);
      if (Math.abs(on.x) > 1.05 || Math.abs(on.y) > 1.05 || on.z > 1) continue;
      if (hidden(o, box, middle)) { w.behind++; continue; }
      w.came.push({ at: performance.now() - w.from, name: nameOf(o) + (made.has(o.uuid) ? ', till then hidden' : ', made since'), away: middle.distanceTo(camera.position) });
    }
    setTimeout(look, 200);
  };
  look(true);
  return w.there.size;
})()`;

async function stand(page: Page, name: string, seconds: number): Promise<number> {
  const there = await page.evaluate<number>(LOOK);
  if (has('largest')) await page.evaluate(OWNERS);
  await page.evaluate('window.__frameCost.log.length = 0; window.__frameCost.on = true');
  await page.waitForTimeout(seconds * 1000);
  const drew = await page.evaluate<[number, number][]>(
    'window.__frameCost.on = false, window.__frameCost.log',
  );
  const came = await page.evaluate<Came[]>('window.__late.stop = true, window.__late.came');
  const byName = new Map<string, { at: number; away: number; shapes: number }>();
  for (const one of came) {
    const known = byName.get(one.name);
    if (known === undefined) byName.set(one.name, { at: one.at, away: one.away, shapes: 1 });
    else known.shapes += 1;
  }
  console.log(
    `${name}: ${String(there)} shapes at the door, ${String(byName.size)} came into the picture after, ${String(await page.evaluate<number>('window.__late.behind'))} more behind walls`,
  );
  const calls = spreadOf(drew.map(([one]) => one).filter((one) => one > 0));
  const thousands = spreadOf(drew.map(([, one]) => one / 1000).filter((one) => one > 0));
  console.log(
    `  draws a frame ${String(calls.middle)}, the most ${String(calls.high)}; thousand triangles ${String(thousands.middle)}, the most ${String(thousands.high)}`,
  );
  if (has('largest')) {
    const rows = await page.evaluate<Record<string, { calls: number; tris: number }>>(
      'window.__owned.stop(), window.__owned.most()',
    );
    console.log('  the dearest frame, by who drew it:');
    for (const [who, { calls: drawn, tris }] of Object.entries(rows)
      .sort(([, a], [, b]) => b.tris - a.tris)
      .slice(0, 14))
      console.log(
        `    ${(tris / 1000).toFixed(0).padStart(5)} k  ${String(drawn).padStart(3)}  ${who}`,
      );
  }
  const still = flag('stills');
  if (still !== undefined) {
    await page.evaluate('window.__frameCost.dry = false');
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${still}/${name.replaceAll('/', '_')}.png`, timeout: 60_000 });
    await page.evaluate('window.__frameCost.dry = true');
  }
  for (const [what, { at, away, shapes }] of byName)
    console.log(
      `  ${(at / 1000).toFixed(1).padStart(5)} s  ${away.toFixed(1).padStart(6)} m  ${what} (${String(shapes)})`,
    );
  return byName.size;
}

async function main(): Promise<void> {
  const served = await tripBuild(flag('keep'), has('only-build'));
  const browser = await launch();
  let came = 0;
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 1,
      serviceWorkers: 'block',
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => {
      console.log(`  ERROR ${error.message}`);
    });
    const open = new Set<string>();
    page.on('request', (one) => open.add(one.url()));
    for (const over of ['requestfinished', 'requestfailed'] as const)
      page.on(over as 'requestfinished', (one) => open.delete(one.url()));
    const cdp = await context.newCDPSession(page);
    if (has('throttle'))
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(flag('throttle')) });
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 60,
      downloadThroughput: (Number(flag('mbps') ?? '12') * 1e6) / 8,
      uploadThroughput: 5e5,
    });
    await page.addInitScript(COUNTER);
    await page.addInitScript(seedScript('medium'));
    let from = Date.now();
    await page.goto(`${served.url}?debug=1&hour=15#play`);
    await page.waitForFunction('window.__trip !== undefined', undefined, { timeout: 60_000 });
    await page.evaluate('window.__frameCost.dry = true');
    for (const name of (flag('places') ?? 'flat').split(',')) {
      const place = PLACES[name] === undefined ? name : PLACES[name];
      if (place !== null) from = Date.now();
      if (RIDES.includes(name)) {
        await page.evaluate(`window.__trip.ride(${JSON.stringify(name)})`);
      } else if (place !== null) {
        await page.evaluate(
          `window.__trip.usePlace.getState().placeAt(${JSON.stringify(place)}, window.__trip.arrival(${JSON.stringify(place)}))`,
        );
      }
      /* The last place's door is still open for a moment: this one's has to shut first. */
      if (place !== null)
        await page
          .waitForFunction(`!(${OPEN})`, undefined, { timeout: 5000, polling: 20 })
          .catch(() => {
            console.log(`${name}: its door was never seen shut`);
          });
      await page.waitForFunction(OPEN, undefined, { timeout: 90_000 });
      console.log(
        `${name}: the door opened after ${((Date.now() - from) / 1000).toFixed(1)} s, ${String(open.size)} files still on their way`,
      );
      if (has('door-only')) continue;
      came += await stand(page, name, Number(flag('seconds') ?? '14'));
    }
  } finally {
    await browser.close();
    await served.close();
  }
  if (came > 0) process.exitCode = 1;
}

await main();
