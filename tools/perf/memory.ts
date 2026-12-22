/**
 * Who holds a scene's memory: buffer bytes by the component that drew them,
 * and script heap by the function that allocated it.
 *
 *   flock -w 1500 /tmp/roomate-render.lock pnpm perf:memory --base-url http://127.0.0.1:5201 --scene street-day --query season=summer
 *
 * `perf:budgets` gives one total. Most meshes in the game are unnamed, so
 * this walks the React tree instead and charges every buffer to the nearest
 * components above it. Hidden objects are listed apart: they hold script
 * memory, but nothing on the GPU until they are first drawn.
 * `--snapshot` adds the whole heap by constructor. Point it at a production
 * build for the true size: the dev server's own machinery is in the other.
 * Options: `--tier`, `--settle <ms>`, `--json <file>`.
 */

import { writeFileSync } from 'node:fs';
import { TIER_QUALITY, type DeviceTier } from '../../packages/content/src/perf/budgets.ts';
import { flag, launch, seedScript, serve, type Served } from './browser.ts';
import { heapByFunction, type HeapProfile } from './heapProfile.ts';
import { SnapshotSummary, type ConstructorRow } from './heapSnapshot.ts';
import { PERF_SCENES } from './scenes.ts';

const ROOTS = `(() => {
  const roots = window.__fiberRoots = new Set();
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { renderers: new Map(), supportsFiber: true, inject: () => 1,
    onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, onCommitFiberRoot: (_, root) => { roots.add(root); } };
})()`;

/** Every buffer once, charged to the first owner that reaches it. */
const OWNERS = `(() => {
  const nameOf = (t) => t && typeof t !== 'string' && (t.displayName || t.name || nameOf(t.type) || nameOf(t.render));
  const seen = new Set(); const rows = {}; const counted = new Set();
  const owner = (fiber) => {
    const names = [];
    for (let f = fiber.return; f && names.length < 3; f = f.return) { const n = nameOf(f.type); if (n && n !== names[names.length - 1]) names.push(n); }
    return names.join(' < ') || 'root';
  };
  const add = (key, field, bytes) => { (rows[key] ??= { shown: 0, hidden: 0, instances: 0, meshes: 0, parts: {} })[field] += bytes; };
  const buffer = (key, field, part, a) => {
    const data = a && (a.isInterleavedBufferAttribute ? a.data : a);
    if (!data || !data.array || seen.has(data)) return;
    seen.add(data); const bytes = data.array.byteLength; add(key, field, bytes);
    const p = rows[key].parts; p[part] = (p[part] || 0) + bytes;
  };
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const mesh = (key, o) => {
    if (counted.has(o)) return; counted.add(o);
    if (!o.geometry || !o.geometry.attributes) return;
    const field = shown(o) ? 'shown' : 'hidden';
    add(key, 'meshes', 1);
    if (o.isInstancedMesh) { rows[key].instances += o.count; buffer(key, field, 'instanceMatrix', o.instanceMatrix); buffer(key, field, 'instanceColor', o.instanceColor); }
    for (const [n, a] of Object.entries(o.geometry.attributes)) buffer(key, field, n, a);
    for (const [n, list] of Object.entries(o.geometry.morphAttributes || {})) for (const a of list) buffer(key, field, 'morph ' + n, a);
    buffer(key, field, 'index', o.geometry.index);
  };
  const scenes = new Set();
  const visit = (fiber) => {
    const stack = [fiber];
    while (stack.length) {
      const f = stack.pop();
      if (f.sibling) stack.push(f.sibling);
      if (f.child) stack.push(f.child);
      const o = f.stateNode && f.stateNode.object;
      if (f.tag !== 5 || !o || !o.isObject3D) continue;
      const key = owner(f);
      /* A primitive carries children React never made. */
      o.traverse((c) => { if (c === o || !c.__r3f) mesh(key, c); });
      let top = o; while (top.parent) top = top.parent; scenes.add(top);
    }
  };
  for (const root of window.__fiberRoots) if (root.current.child) visit(root.current.child);
  for (const scene of scenes) scene.traverse((c) => mesh('(not in the React tree)', c));
  return rows;
})()`;

interface Row {
  readonly shown: number;
  readonly hidden: number;
  readonly instances: number;
  readonly meshes: number;
  readonly parts: Readonly<Record<string, number>>;
}

const mb = (bytes: number): string => (bytes / 1e6).toFixed(2).padStart(7);

async function main(): Promise<void> {
  const id = flag('scene') ?? 'flat';
  const scene = PERF_SCENES.find((one) => one.id === id);
  if (scene === undefined) throw new Error(`No such scene: ${id}. See tools/perf/scenes.ts.`);
  const tier = (flag('tier') ?? 'mid') as DeviceTier;
  const given = flag('base-url');
  const served: Served =
    given === undefined
      ? await serve('dev', Number(flag('port') ?? '51823'))
      : { baseUrl: given, stop: () => undefined };
  const browser = await launch();
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    await page.addInitScript(ROOTS);
    await page.addInitScript(seedScript(TIER_QUALITY[tier]));
    const cdp = await context.newCDPSession(page);
    await cdp.send('HeapProfiler.enable');
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: 65_536 });
    const query = [scene.query, flag('query') ?? '', 'debug=1'].filter((q) => q !== '').join('&');
    const began = Date.now();
    await page.goto(`${served.baseUrl}/?${query}#play`, { timeout: 120_000 });
    await page.waitForFunction('window.__roomateBudget !== undefined', undefined, {
      timeout: 120_000,
    });
    console.log(`${id} ${query} (${tier}): in after ${Math.round((Date.now() - began) / 1000)} s`);
    await page.waitForTimeout(Number(flag('settle') ?? '20000'));
    await cdp.send('HeapProfiler.collectGarbage');
    const heap = await page.evaluate<number>('performance.memory.usedJSHeapSize');
    const rows = await page.evaluate<Record<string, Row>>(OWNERS);
    const { profile } = (await cdp.send('HeapProfiler.stopSampling')) as unknown as {
      profile: HeapProfile;
    };
    const sorted = Object.entries(rows).sort(
      (a, b) => b[1].shown + b[1].hidden - a[1].shown - a[1].hidden,
    );
    const sum = (field: 'shown' | 'hidden'): number =>
      sorted.reduce((total, [, row]) => total + row[field], 0);
    console.log(
      `heap ${mb(heap)} MB, buffers shown ${mb(sum('shown'))} MB, hidden ${mb(sum('hidden'))} MB`,
    );
    for (const [key, row] of sorted.slice(0, 25)) {
      const parts = Object.entries(row.parts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([name, bytes]) => `${name} ${(bytes / 1e6).toFixed(1)}`)
        .join(', ');
      console.log(
        `${mb(row.shown)} ${mb(row.hidden)}  ${row.meshes} meshes, ${row.instances} copies  ${key}  [${parts}]`,
      );
    }
    const allocated = heapByFunction(profile);
    console.log('live heap by allocating function, MB (self, then with callees)');
    for (const row of allocated.self) console.log(`${mb(row.bytes)}  ${row.where}`);
    console.log('--');
    for (const row of allocated.total) console.log(`${mb(row.bytes)}  ${row.where}`);
    let constructors: readonly ConstructorRow[] = [];
    if (process.argv.includes('--snapshot')) {
      const summary = new SnapshotSummary();
      cdp.on('HeapProfiler.addHeapSnapshotChunk', ({ chunk }) => {
        summary.write(chunk);
      });
      await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
      constructors = summary.largest(40);
      console.log('heap by constructor, MB');
      for (const row of constructors) console.log(`${mb(row.bytes)}  ${row.count} x ${row.name}`);
    }
    const json = flag('json');
    if (json !== undefined)
      writeFileSync(json, JSON.stringify({ query, tier, heap, rows, allocated, constructors }));
  } finally {
    await browser.close();
    served.stop();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
