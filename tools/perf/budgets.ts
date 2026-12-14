/**
 * The budget harness: what each named scene asks of a device.
 *
 *   tools/dev/heavy.sh pnpm perf:budgets                      # every scene
 *   tools/dev/heavy.sh pnpm perf:budgets --scenes flat,square # some
 *   tools/dev/heavy.sh pnpm perf:budgets --ci                 # the CI set
 *
 * Starts a Vite dev server (the `?at=` instrument that stands a raccoon in a
 * place is dev-only), opens each scene of `scenes.ts` headless with
 * `?debug=1`, lets it settle, and asks the probe in the client
 * (`apps/client/src/perf/useBudgetProbe.ts`) for a 30-frame sample. Each is
 * checked against `SCENE_BUDGETS` for its kind and tier; the numbers go to
 * `docs/perf/scenes.json` and `docs/perf/BUDGETS.md`. Exit 1 when a scene is
 * over budget, raised a console error, or never came up.
 *
 * Options: `--tier low|mid|high` (default mid), `--port <n>` (default
 * 51823), `--base-url <url>` to measure a server already running,
 * `--settle <ms>` (default 10000, time for far levels to arrive), `--out <dir>` to write elsewhere.
 */

import { devices, type Browser } from '@playwright/test';
import {
  GATE_TIER,
  TIER_QUALITY,
  type DeviceTier,
} from '../../packages/content/src/perf/budgets.ts';
import { flag, has, launch, seedScript, serve, type Served } from './browser.ts';
import { readScenes, writeScenes } from './files.ts';
import {
  judgeScene,
  toMB,
  textureMemoryBytes,
  type MeasuredScene,
  type SceneResult,
} from './report.ts';
import { PERF_SCENES, type PerfScene } from './scenes.ts';

const VIEWPORT = { width: 844, height: 390 } as const;
const SAMPLE_FRAMES = 30;

/*
 * Errors that are the measuring setup, not the scene: no game server runs
 * beside the harness, so the multiplayer socket is refused.
 */
const SETUP_NOISE = [/ERR_CONNECTION_REFUSED/, /WebSocket/i, /Failed to load resource/];

function tierOf(raw: string | undefined): DeviceTier {
  if (raw === 'low' || raw === 'mid' || raw === 'high') return raw;
  if (raw !== undefined) throw new Error(`Unknown tier "${raw}": low, mid or high.`);
  return GATE_TIER;
}

function chosenScenes(): readonly PerfScene[] {
  if (has('ci')) return PERF_SCENES.filter((scene) => scene.ci);
  const named = flag('scenes');
  if (named === undefined) return PERF_SCENES;
  const ids = named.split(',').map((id) => id.trim());
  const unknown = ids.filter((id) => !PERF_SCENES.some((scene) => scene.id === id));
  if (unknown.length > 0)
    throw new Error(`No such scene: ${unknown.join(', ')}. See tools/perf/scenes.ts.`);
  return PERF_SCENES.filter((scene) => ids.includes(scene.id));
}

async function measure(
  browser: Browser,
  baseUrl: string,
  scene: PerfScene,
  tier: DeviceTier,
  settleMs: number,
): Promise<SceneResult> {
  const context = await browser.newContext({
    ...devices['Pixel 7'],
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    if (SETUP_NOISE.some((noise) => noise.test(text))) return;
    errors.push(text);
  });
  await page.addInitScript(seedScript(TIER_QUALITY[tier]));
  const query = scene.query === '' ? 'debug=1' : `${scene.query}&debug=1`;
  const base = { id: scene.id, label: scene.label, kind: scene.kind, tier };
  try {
    await page.goto(`${baseUrl}/?${query}#play`);
    await page.waitForSelector('canvas', { timeout: 120_000 });
    /* Strings, because this package is compiled without the DOM's types. */
    await page.waitForFunction('window.__roomateBudget !== undefined', undefined, {
      timeout: 60_000,
    });
    await page.waitForTimeout(settleMs);
    const measured = await page.evaluate<MeasuredScene>(
      `window.__roomateBudget.sample(${SAMPLE_FRAMES})`,
    );
    return { ...base, measured, failure: null, errors };
  } catch (error) {
    return {
      ...base,
      measured: null,
      failure: error instanceof Error ? (error.message.split('\n')[0] ?? 'failed') : 'failed',
      errors,
    };
  } finally {
    await context.close();
  }
}

async function main(): Promise<void> {
  const tier = tierOf(flag('tier'));
  const scenes = chosenScenes();
  const settleMs = Number(flag('settle') ?? '10000');
  const given = flag('base-url');
  const served: Served =
    given === undefined
      ? await serve('dev', Number(flag('port') ?? '51823'))
      : { baseUrl: given.replace(/\/$/, ''), stop: () => undefined };
  const browser = await launch();
  const results: SceneResult[] = [];
  try {
    for (const scene of scenes) {
      const result = await measure(browser, served.baseUrl, scene, tier, settleMs);
      results.push(result);
      const verdict = judgeScene(result);
      const m = result.measured;
      console.log(
        m === null
          ? `${scene.id.padEnd(14)} FAIL ${result.failure ?? ''}`
          : `${scene.id.padEnd(14)} ${verdict.pass ? 'pass' : 'FAIL'}  ${m.drawCalls} calls  ${m.triangles} tris  ${toMB(textureMemoryBytes(m))} MB tex  ${toMB(m.geometryBytes)} MB geo  ${toMB(m.heapBytes)} MB heap  ${m.mainThreadMsMean} ms main thread${result.errors.length > 0 ? `  ${result.errors.length} console errors` : ''}`,
      );
    }
  } finally {
    await browser.close();
    served.stop();
  }

  /* A partial run replaces its own rows and keeps the rest of the last full one. */
  const previous = readScenes();
  const kept = (previous?.scenes ?? []).filter(
    (old) => !results.some((fresh) => fresh.id === old.id && fresh.tier === old.tier),
  );
  const order = (result: SceneResult): number =>
    PERF_SCENES.findIndex((scene) => scene.id === result.id);
  writeScenes({
    measuredAt: new Date().toISOString(),
    viewport: `${VIEWPORT.width}x${VIEWPORT.height} at 1x`,
    server: 'Vite dev server, Chromium with SwiftShader (software GL, no GPU)',
    scenes: [...kept, ...results].sort(
      (a, b) => order(a) - order(b) || a.tier.localeCompare(b.tier),
    ),
  });
  process.exitCode = results.every((result) => judgeScene(result).pass) ? 0 : 1;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
