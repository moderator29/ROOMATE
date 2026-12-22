/**
 * One stand on the street at several hours, from one page load, so the sky,
 * the sun and the shadows can be laid side by side.
 *
 *   flock -w 1500 /tmp/roomate-render.lock pnpm exec tsx tools/perf/hours.ts --base-url http://127.0.0.1:5201 --out <dir>
 *
 * Options: `--hours 6,7,8,12,16,18,20,23`, `--at corner-shop`,
 * `--weather overcast`, `--face 270` (the low street camera on a bearing), `--size 390x844`, `--dsf 2`, `--turn <degrees>`
 * (drags the camera round first), `--district id` (a place on the districts review page
 * in place of Market Row, with `--view`), `--patch x,y,w,h` (the mean colour of
 * a part of each picture, CSS pixels), `--radii 0,1,2,4` (a picture for each softness of the sun's shadow),
 * `--walk 3` (that many more pictures, a step further each time),
 * `--no-pools` (the painted lamp pools hidden), `--no-air` (the physical sky's air pass
 * switched off, to see what it draws). Prints each hour's calls and
 * triangles, and what a white card reads in the sun and in the shade. An hour
 * already in `<dir>` is left as it is, so a run that was cut short goes on.
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LAMPS } from '../../packages/content/src/city/crowd.ts';
import { TIER_QUALITY } from '../../packages/content/src/perf/budgets.ts';
import { flag, launch, seedScript } from './browser.ts';
import { winterShift } from '../../apps/client/src/world/winter/winterShift.ts';
import { FIND_STORE, ROOTS } from './sceneStore.ts';

/**
 * A white card in front of the player, lit as the street is, read before the
 * grade: lying on the ground and stood up as a wall, facing the sun and then
 * with the sun off it. In shade the wall is turned from the sun.
 */
const CARD = `(({ gl, scene, camera }) => {
  let box; let basic; let sun; const lights = [];
  scene.traverse((o) => {
    if (o.isLight) { lights.push(o); if (o.isDirectionalLight && o.castShadow) sun = o; }
    if (o.isMesh && o.geometry.type === 'BoxGeometry') box ??= o.geometry.constructor;
    if (o.isMesh && o.material.type === 'MeshStandardMaterial') basic ??= o.material.constructor;
  });
  if (!box || !basic || !sun) return null;
  const material = new basic({ color: 0xffffff, roughness: 1, metalness: 0, fog: false });
  let mesh = null;
  scene.traverse((o) => { if (!mesh && o.isMesh && o.constructor.name === 'Mesh') mesh = new o.constructor(new box(1, 1, 1), material); });
  const toSun = sun.position.clone().sub(sun.target.position).normalize();
  const flat = toSun.clone().setY(0).normalize();
  const at = sun.target.position;
  mesh.position.set(at.x, 40, at.z);
  mesh.rotation.y = Math.atan2(flat.x, flat.z);
  mesh.layers.set(30);
  const eye = new sun.shadow.camera.constructor(-0.2, 0.2, 0.2, -0.2, 0.1, 5);
  eye.layers.set(30);
  const target = new sun.shadow.map.constructor(1, 1, { type: 1015 });
  for (const light of lights) light.layers.enable(30);
  scene.add(mesh);
  const kept = { target: gl.getRenderTarget(), strength: sun.intensity, shadows: gl.shadowMap.enabled, background: scene.background };
  gl.shadowMap.autoUpdate = false; scene.background = null;
  const read = (from, strength) => {
    sun.intensity = strength;
    eye.position.copy(mesh.position).addScaledVector(from, 2);
    eye.up.set(from.y > 0.9 ? 1 : 0, from.y > 0.9 ? 0 : 1, 0);
    eye.lookAt(mesh.position); eye.updateMatrixWorld();
    gl.setRenderTarget(target); gl.clear(); gl.render(scene, eye);
    const out = new Float32Array(4); gl.readRenderTargetPixels(target, 0, 0, 1, 1, out);
    return out[0] * 0.2126 + out[1] * 0.7152 + out[2] * 0.0722;
  };
  const up = toSun.clone().set(0, 1, 0);
  const card = {
    ground: { sun: read(up, kept.strength), shade: read(up, 0) },
    wall: { sun: read(flat, kept.strength), shade: read(flat.clone().negate(), 0) },
  };
  sun.intensity = kept.strength; scene.background = kept.background; gl.shadowMap.autoUpdate = true;
  scene.remove(mesh); gl.setRenderTarget(kept.target); target.dispose();
  return card;
})`;

/** Tells the street what hour its light is, the way its crowd's clock does, and draws it. */
const TELL = `(async (hour, night, noAir, noPools, patch, radius) => {
  const state = ${FIND_STORE};
  if (!state) return null;
  const find = (test) => {
    for (const root of window.__fiberRoots) {
      const stack = [root.current.child];
      while (stack.length) {
        const f = stack.pop(); if (!f) continue;
        const got = test(f); if (got) return got;
        stack.push(f.sibling, f.child);
      }
    }
    return null;
  };
  const wait = (ms) => new Promise((go) => setTimeout(go, ms));
  const frame = () => state.getState().advance(performance.now() / 1000, true);
  state.getState().setFrameloop('never');
  const tell = () => {
    const life = find((f) => f.memoizedProps && typeof f.memoizedProps.onSky === 'function' && f);
    if (!life) return;
    life.memoizedProps.onSky({ hour, night });
    /* The lamps' own light is the first number the crowd's component keeps. */
    for (let h = life.memoizedState; h; h = h.next)
      if (typeof h.memoizedState === 'number' && h.queue && h.queue.dispatch) { h.queue.dispatch(night); break; }
  };
  for (let i = 0; i < 4; i++) { tell(); await wait(i === 1 ? 1500 : 120); frame(); }
  tell(); await wait(200);
  if (noAir) find((f) => {
    for (let h = f.memoizedState; h && typeof h === 'object' && 'next' in h; h = h.next) {
      const made = Array.isArray(h.memoizedState) ? h.memoizedState[0] : null;
      if (!made || !made.passes) continue;
      for (const pass of made.passes) for (const effect of pass.effects || [])
        if (effect.sunDirection) effect.blendMode.opacity.value = 0;
      return true;
    }
    return false;
  });
  if (noPools) state.getState().scene.traverse((o) => { if (o.isInstancedMesh && o.geometry.type === 'CircleGeometry' && o.material.vertexColors) o.visible = false; });
  if (radius !== null) state.getState().scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) o.shadow.radius = radius; });
  /* One whole frame: every pass of it counted, and how much of it was the shadows'. */
  const { gl } = state.getState(); const { info, shadowMap } = gl;
  const auto = info.autoReset; const drawShadows = shadowMap.render; const shadows = { calls: 0, triangles: 0 };
  info.autoReset = false; info.reset();
  shadowMap.render = (...given) => {
    const { calls, triangles } = info.render;
    drawShadows.apply(shadowMap, given);
    shadows.calls += info.render.calls - calls; shadows.triangles += info.render.triangles - triangles;
  };
  frame();
  const cost = { calls: info.render.calls, triangles: info.render.triangles, programs: info.programs.length, shadows };
  shadowMap.render = drawShadows; info.autoReset = auto;
  let mean = null;
  if (patch) {
    const from = state.getState().gl.domElement; const k = from.width / innerWidth; const [x, y, w, h] = patch;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.drawImage(from, x * k, y * k, w * k, h * k, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data; mean = [0, 0, 0];
    for (let i = 0; i < d.length; i++) if (i % 4 < 3) mean[i % 4] += d[i] / (w * h);
  }
  const shot = state.getState().gl.domElement.toDataURL('image/jpeg', 0.9);
  return { ...cost, shot, mean, card: ${CARD}(state.getState()) };
})`;

interface Drawn {
  readonly card: Readonly<
    Record<'ground' | 'wall', { readonly sun: number; readonly shade: number }>
  > | null;
  readonly calls: number;
  readonly triangles: number;
  readonly programs: number;
  /** The share of the calls and triangles that drew shadows. */
  readonly shadows: { readonly calls: number; readonly triangles: number };
  readonly shot: string;
  readonly mean: readonly number[] | null;
}

/** Puts the page's stopwatch a minute and a bit on (`GIVE_UP_MS`, three times over, in `WorldWarmUp`). */
const LONG_AGO = `(() => {
  const now = performance.now.bind(performance);
  performance.now = () => now() + 70000;
})()`;

/** The lamps come up over the hour after they are lit, and go down before they are put out. */
function lamps(clock: number): number {
  const hour = clock + winterShift(clock);
  const since = (((hour - LAMPS.onHour) % 24) + 24) % 24;
  const left = (((LAMPS.offHour - hour) % 24) + 24) % 24;
  return since + left > 24 ? 0 : Math.min(1, since, left);
}

async function main(): Promise<void> {
  const baseUrl = flag('base-url');
  const out = flag('out');
  if (baseUrl === undefined || out === undefined) throw new Error('Needs --base-url and --out.');
  const radii = flag('radii')?.split(',').map(Number) ?? [null];
  const still = (hour: number, radius: number | null): string =>
    join(
      out,
      `${String(hour).padStart(2, '0')}${radius === null ? '' : `-r${String(radius)}`}.jpg`,
    );
  const hours = (flag('hours') ?? '6,7,8,12,16,18,20,23')
    .split(',')
    .map(Number)
    .filter((hour) => radii.some((radius) => !existsSync(still(hour, radius))));
  if (hours.length === 0) return;
  const [width = 390, height = 844] = (flag('size') ?? '390x844').split('x').map(Number);
  mkdirSync(out, { recursive: true });
  const browser = await launch();
  try {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: Number(flag('dsf') ?? '2'),
    });
    const page = await context.newPage();
    page.on('console', (message) => {
      if (message.type() === 'error') console.error(message.text().slice(0, 1500));
    });
    await page.addInitScript(ROOTS);
    await page.addInitScript(seedScript(TIER_QUALITY.mid));
    const query = [
      `at=${flag('at') ?? 'corner-shop'}`,
      `hour=${String(hours[0] ?? 12)}`,
      ...(flag('weather') === undefined ? [] : [`weather=${flag('weather') ?? ''}`]),
      ...(flag('face') === undefined ? [] : [`view=street&face=${flag('face') ?? ''}`]),
      'debug=1',
    ].join('&');
    const district = flag('district');
    if (district === undefined) {
      await page.goto(`${baseUrl}/?${query}#play`, { timeout: 120_000 });
      await page.waitForFunction('window.__roomateBudget !== undefined', undefined, {
        timeout: 120_000,
      });
    }
    if (district === undefined) {
      await page.waitForTimeout(Number(flag('settle') ?? '20000'));
      /* The street waits undrawn behind its card, a few shaders at a time: here it is told that it has waited long enough. */
      await page.evaluate(LONG_AGO);
      await page
        .waitForSelector('[data-testid="scene-loading"], [data-testid="place-transition"]', {
          state: 'detached',
          timeout: 100_000,
        })
        .catch(async (error: unknown) => {
          await page.screenshot({ path: join(out, 'stuck.png'), timeout: 20_000 });
          throw error;
        });
      await page.waitForTimeout(3000);
    }
    const turn = Number(flag('turn') ?? '0');
    if (turn !== 0) {
      await page.mouse.move(width / 2, height * 0.35);
      await page.mouse.down();
      await page.mouse.move(width / 2 + turn, height * 0.35, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(1500);
    }
    const patch = flag('patch');
    for (const hour of hours) {
      if (district !== undefined) {
        const place = `district=${district}&view=${flag('view') ?? 'game'}&hour=${String(hour)}`;
        await page.goto(
          `${baseUrl}/districts.html?${place}&season=summer&freeze=1&tier=mid&panel=off`,
        );
        await page.waitForSelector('canvas', { timeout: 120_000 });
        await page.waitForTimeout(Number(flag('settle') ?? '20000'));
      }
      for (const radius of radii) {
        const drawn = await page.evaluate<Drawn | null>(
          `${TELL}(${String(hour)}, ${String(lamps(hour))}, ${String(process.argv.includes('--no-air'))}, ${String(process.argv.includes('--no-pools'))}, ${patch === undefined ? 'null' : `[${patch}]`}, ${String(radius)})`,
        );
        if (drawn === null) throw new Error('No scene on the page.');
        console.log(
          `${String(hour)}:00 ${String(drawn.calls)} calls, ${String(drawn.triangles)} triangles (shadows ${String(drawn.shadows.calls)}, ${String(drawn.shadows.triangles)}), ${String(drawn.programs)} programs; ` +
            (drawn.mean === null ? '' : `patch ${drawn.mean.map(Math.round).join(', ')}; `) +
            (drawn.card === null
              ? 'no card'
              : (['ground', 'wall'] as const)
                  .map((side) => {
                    const { sun, shade } = drawn.card?.[side] ?? { sun: 0, shade: 0 };
                    return `${side} in sun ${sun.toFixed(2)}, in shade ${shade.toFixed(2)} (${(shade / sun).toFixed(2)})`;
                  })
                  .join(', ')),
        );
        writeFileSync(still(hour, radius), Buffer.from(drawn.shot.split(',')[1] ?? '', 'base64'));
        for (let step = 1; step <= Number(flag('walk') ?? '0'); step += 1) {
          await page.keyboard.down('KeyW');
          await page.waitForTimeout(400);
          await page.keyboard.up('KeyW');
          await page.screenshot({
            path: still(hour, radius).replace('.jpg', `-walk${String(step)}.jpg`),
            type: 'jpeg',
            quality: 92,
          });
        }
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
