/**
 * Scene and first-load numbers against their budgets, and the page that
 * shows them: `docs/perf/BUDGETS.md`.
 *
 * Pure: the two runners (`budgets.ts`, `first-load.ts`) measure and write
 * JSON; this checks the numbers and renders the page from whatever JSON is
 * on disk, so either runner can refresh the page without re-running the
 * other.
 */

import {
  FIRST_LOAD_BUDGET,
  FIRST_PLAYABLE_MARK,
  FIRST_PLAYABLE_SETTLE_MS,
  MAIN_THREAD_WARN_MS,
  SCENE_BUDGETS,
  type DeviceTier,
  type SceneBudget,
  type SceneKind,
} from '../../packages/content/src/perf/budgets.ts';
import {
  SHOWROOM_BUDGET,
  TRAFFIC_BUDGET,
  VEHICLE_BUDGETS,
  VEHICLE_TIER,
} from '../../packages/content/src/perf/vehicleBudgets.ts';

/** What `window.__roomateBudget.sample()` answers, as the harness stores it. */
export interface MeasuredScene {
  readonly drawCalls: number;
  readonly triangles: number;
  readonly passes: number;
  readonly textureBytes: number;
  readonly shadowMapBytes: number;
  readonly textures: number;
  readonly geometryBytes: number;
  readonly geometries: number;
  readonly materials: number;
  readonly meshes: number;
  readonly instancedMeshes: number;
  readonly instances: number;
  readonly skinnedMeshes: number;
  readonly lights: number;
  readonly shadowLights: number;
  readonly gpuTextures: number;
  readonly gpuGeometries: number;
  readonly programs: number;
  readonly framebufferBytes: number;
  readonly pixelRatio: number;
  readonly heapBytes: number;
  readonly mainThreadMsMean: number;
  readonly mainThreadMsP95: number;
  readonly frames: number;
  /** The meshes holding the most triangles, copies included (scene graph, before culling). */
  /** Triangles in skinned meshes (characters), scene graph, before culling. */
  readonly skinnedTriangles?: number;
  /** The textures holding the most memory, largest first (estimate). */
  readonly largestTextures?: readonly {
    readonly label: string;
    readonly width: number;
    readonly height: number;
    readonly bytes: number;
    readonly compressed: boolean;
  }[];
  readonly heaviest?: readonly {
    readonly label: string;
    readonly triangles: number;
    readonly copies: number;
  }[];
}

export interface SceneResult {
  readonly id: string;
  readonly label: string;
  readonly kind: SceneKind;
  readonly tier: DeviceTier;
  /** Null when the scene never came up; `failure` then says why. */
  readonly measured: MeasuredScene | null;
  readonly failure: string | null;
  /** Console errors and uncaught exceptions the scene raised while measured. */
  readonly errors: readonly string[];
}

export interface ScenesFile {
  readonly measuredAt: string;
  readonly viewport: string;
  readonly server: string;
  readonly scenes: readonly SceneResult[];
}

export interface Check {
  readonly metric: 'drawCalls' | 'triangles' | 'textureMB' | 'geometryMB' | 'heapMB';
  readonly value: number;
  readonly budget: number;
  readonly pass: boolean;
}

const MB = 1_000_000;

export const toMB = (bytes: number): number => Math.round((bytes / MB) * 10) / 10;

/** Texture memory as the budget counts it: textures plus shadow maps. */
export function textureMemoryBytes(measured: MeasuredScene): number {
  return measured.textureBytes + measured.shadowMapBytes;
}

export function checkScene(measured: MeasuredScene, budget: SceneBudget): readonly Check[] {
  const rows: readonly [Check['metric'], number, number][] = [
    ['drawCalls', measured.drawCalls, budget.drawCalls],
    ['triangles', measured.triangles, budget.triangles],
    ['textureMB', toMB(textureMemoryBytes(measured)), budget.textureMB],
    ['geometryMB', toMB(measured.geometryBytes), budget.geometryMB],
    /* A browser that does not report the heap reads 0, which is not a pass to boast of but not a failure either. */
    ['heapMB', toMB(measured.heapBytes), budget.heapMB],
  ];
  return rows.map(([metric, value, limit]) => ({
    metric,
    value,
    budget: limit,
    pass: value <= limit,
  }));
}

export interface SceneVerdict {
  readonly id: string;
  readonly pass: boolean;
  readonly checks: readonly Check[];
  readonly mainThreadWarning: boolean;
}

export function judgeScene(result: SceneResult): SceneVerdict {
  if (result.measured === null) {
    return { id: result.id, pass: false, checks: [], mainThreadWarning: false };
  }
  const checks = checkScene(result.measured, SCENE_BUDGETS[result.tier][result.kind]);
  return {
    id: result.id,
    pass: checks.every((check) => check.pass) && result.errors.length === 0,
    checks,
    mainThreadWarning: result.measured.mainThreadMsMean > MAIN_THREAD_WARN_MS,
  };
}

export interface LoadedFile {
  readonly url: string;
  /** Bytes on the wire from the measuring server, which does not compress. */
  readonly wireBytes: number;
  /** What a compressing host serves: brotli for text, the file itself for media. */
  readonly servedBytes: number;
  readonly kind: 'script' | 'style' | 'document' | 'model' | 'image' | 'audio' | 'font' | 'other';
}

export interface LoadStep {
  readonly name: string;
  readonly description: string;
  readonly files: readonly LoadedFile[];
}

export interface FirstLoadFile {
  readonly measuredAt: string;
  readonly viewport: string;
  readonly steps: readonly LoadStep[];
  /** Everything asked for after the first-playable mark and its settle: not first load, still counted. */
  readonly late?: LoadStep;
  /** The models the flat stood that day: one stood since has not been measured (`tools/guards/firstLoad.test.ts`). */
  readonly flatModels?: readonly string[];
}

/** A fetched file with the moment it was asked for, on the measuring script's clock. */
export interface TimedFile extends LoadedFile {
  readonly requestedAt: number;
}

/**
 * Splits a step's files at the cutoff (the first-playable mark plus its
 * settle): asked for by then is first load, even if it finished later;
 * asked for after is late, even if it finished before the step went quiet.
 * Deciding by the request, not by when the network went quiet, is what
 * keeps a late roommate from being counted on a slow run and missed on a
 * fast one.
 */
export function splitAtCutoff(
  files: readonly TimedFile[],
  cutoff: number,
): { first: LoadedFile[]; late: LoadedFile[] } {
  const strip = ({ requestedAt: _, ...file }: TimedFile): LoadedFile => file;
  return {
    first: files.filter((file) => file.requestedAt <= cutoff).map(strip),
    late: files.filter((file) => file.requestedAt > cutoff).map(strip),
  };
}

export interface FirstLoadVerdict {
  readonly totalServedBytes: number;
  readonly totalWireBytes: number;
  /** Script the first screen needs, as served: everything fetched in the first step. */
  readonly initialScriptBytes: number;
  readonly pass: boolean;
  readonly scriptPass: boolean;
  /** What arrives after the player can play, as served, against its own budget. */
  readonly lateServedBytes: number;
  readonly latePass: boolean;
}

const sum = (files: readonly LoadedFile[], pick: (file: LoadedFile) => number): number =>
  files.reduce((total, file) => total + pick(file), 0);

export function judgeFirstLoad(load: FirstLoadFile): FirstLoadVerdict {
  const all = load.steps.flatMap((step) => step.files);
  const first = load.steps[0]?.files ?? [];
  const totalServedBytes = sum(all, (file) => file.servedBytes);
  const initialScriptBytes = sum(
    first.filter((file) => file.kind === 'script'),
    (file) => file.servedBytes,
  );
  const lateServedBytes = sum(load.late?.files ?? [], (file) => file.servedBytes);
  return {
    totalServedBytes,
    totalWireBytes: sum(all, (file) => file.wireBytes),
    initialScriptBytes,
    pass: totalServedBytes <= FIRST_LOAD_BUDGET.totalBytes,
    scriptPass: initialScriptBytes <= FIRST_LOAD_BUDGET.initialScriptBytes,
    lateServedBytes,
    latePass: lateServedBytes <= FIRST_LOAD_BUDGET.lateBytes,
  };
}

/** Which kind a fetched file is, from its path and the type it was served as. */
export function kindOf(url: string, mimeType: string): LoadedFile['kind'] {
  const path = new URL(url).pathname.toLowerCase();
  if (mimeType.includes('javascript') || path.endsWith('.js') || path.endsWith('.mjs'))
    return 'script';
  if (mimeType.includes('css') || path.endsWith('.css')) return 'style';
  if (mimeType.includes('html') || path.endsWith('/')) return 'document';
  if (/\.(glb|gltf|bin|ktx2)$/.test(path)) return 'model';
  if (mimeType.startsWith('image/') || /\.(png|jpe?g|webp|avif|svg|gif|hdr)$/.test(path))
    return 'image';
  if (mimeType.startsWith('audio/') || /\.(mp3|ogg|wav|m4a)$/.test(path)) return 'audio';
  if (mimeType.includes('font') || /\.(woff2?|ttf|otf)$/.test(path)) return 'font';
  return 'other';
}

/** Whether a host compresses this kind of file on the way out. */
export function compressible(url: string, kind: LoadedFile['kind']): boolean {
  if (kind === 'script' || kind === 'style' || kind === 'document') return true;
  const path = new URL(url).pathname.toLowerCase();
  return /\.(json|webmanifest|svg|gltf|txt)$/.test(path);
}

const LABEL: Readonly<Record<Check['metric'], string>> = {
  drawCalls: 'Draw calls',
  triangles: 'Triangles',
  textureMB: 'Texture MB',
  geometryMB: 'Geometry MB',
  heapMB: 'Heap MB',
};

const fmt = (value: number): string => value.toLocaleString('en-GB');
const mb = (bytes: number): string => `${toMB(bytes).toFixed(1)} MB`;
const kb = (bytes: number): string => `${fmt(Math.round(bytes / 1000))} KB`;

function cell(check: Check | undefined): string {
  if (check === undefined) return '-';
  const value =
    check.metric === 'drawCalls' || check.metric === 'triangles'
      ? fmt(check.value)
      : check.value.toFixed(1);
  const limit =
    check.metric === 'drawCalls' || check.metric === 'triangles'
      ? fmt(check.budget)
      : String(check.budget);
  return `${check.pass ? '' : '**OVER** '}${value} / ${limit}`;
}

function firstLoadSection(load: FirstLoadFile | null): string[] {
  if (load === null)
    return ['## First load', '', 'Not measured yet: run `pnpm perf:first-load`.', ''];
  const verdict = judgeFirstLoad(load);
  const lines = [
    '## First load',
    '',
    `Measured ${load.measuredAt}, viewport ${load.viewport}, production build (\`pnpm build:client\`) served by \`vite preview\`, a fresh browser with an empty cache and service workers blocked. The steps run in one browser, in order, so a file fetched by an earlier step is not counted twice: the total is what a new player downloads before playing.`,
    '',
    `**${verdict.pass ? 'PASS' : 'FAIL'}**: ${mb(verdict.totalServedBytes)} as served, against ${mb(FIRST_LOAD_BUDGET.totalBytes)} (${mb(verdict.totalWireBytes)} uncompressed).`,
    '',
    `Script for the first screen: ${kb(verdict.initialScriptBytes)} as served, against ${kb(FIRST_LOAD_BUDGET.initialScriptBytes)} (${verdict.scriptPass ? 'pass' : 'over'}).`,
    '',
    `The first load ends at a defined moment, not when the network goes quiet: the \`${FIRST_PLAYABLE_MARK}\` mark, set once the player's raccoon has loaded and the flat has drawn it, plus ${String(FIRST_PLAYABLE_SETTLE_MS / 1000)} s. A file asked for after that arrives late. Late files are measured in the same run and held to their own budget below.`,
    '',
    load.late === undefined
      ? 'Arrives late: not measured in this run.'
      : `**Arrives late: ${verdict.latePass ? 'PASS' : 'FAIL'}**: ${mb(verdict.lateServedBytes)} as served, against ${mb(FIRST_LOAD_BUDGET.lateBytes)}.`,
    '',
    '| Step | What happens | Counts toward | Files | As served | Uncompressed |',
    '| --- | --- | --- | ---: | ---: | ---: |',
  ];
  for (const step of [...load.steps, ...(load.late === undefined ? [] : [load.late])]) {
    const budget = step === load.late ? 'arrives late' : 'first load';
    lines.push(
      `| ${step.name} | ${step.description} | ${budget} | ${step.files.length} | ${mb(sum(step.files, (f) => f.servedBytes))} | ${mb(sum(step.files, (f) => f.wireBytes))} |`,
    );
  }
  if (load.late !== undefined && load.late.files.length > 0) {
    lines.push('', 'Arrives late, largest first:', '', '| File | As served |', '| --- | ---: |');
    for (const file of [...load.late.files]
      .sort((a, b) => b.servedBytes - a.servedBytes)
      .slice(0, 12))
      lines.push(`| \`${new URL(file.url).pathname}\` | ${kb(file.servedBytes)} |`);
  }
  const byKind = new Map<string, number>();
  for (const file of load.steps.flatMap((step) => step.files)) {
    byKind.set(file.kind, (byKind.get(file.kind) ?? 0) + file.servedBytes);
  }
  lines.push('', '| Kind | As served |', '| --- | ---: |');
  for (const [kind, bytes] of [...byKind].sort((a, b) => b[1] - a[1]))
    lines.push(`| ${kind} | ${mb(bytes)} |`);
  const largest = load.steps
    .flatMap((step) => step.files)
    .sort((a, b) => b.servedBytes - a.servedBytes)
    .slice(0, 12);
  lines.push('', 'The twelve largest files:', '', '| File | As served |', '| --- | ---: |');
  for (const file of largest)
    lines.push(`| \`${new URL(file.url).pathname}\` | ${kb(file.servedBytes)} |`);
  lines.push('');
  return lines;
}

function scenesSection(scenes: ScenesFile | null): string[] {
  if (scenes === null) return ['## Scenes', '', 'Not measured yet: run `pnpm perf:budgets`.', ''];
  const lines = [
    '## Scenes',
    '',
    `Measured ${scenes.measuredAt}, viewport ${scenes.viewport}, ${scenes.server}. Each scene is checked against its kind's budget for its tier in \`packages/content/src/perf/budgets.ts\`.`,
    '',
    '| Scene | Tier | Verdict | Draw calls | Triangles | Texture MB | Geometry MB | Heap MB | Main thread ms (mean / p95) |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |',
  ];
  for (const result of scenes.scenes) {
    const verdict = judgeScene(result);
    if (result.measured === null) {
      lines.push(
        `| ${result.label} (\`${result.id}\`) | ${result.tier} | **FAIL**: ${result.failure ?? 'not measured'} | - | - | - | - | - | - |`,
      );
      continue;
    }
    const by = (metric: Check['metric']): Check | undefined =>
      verdict.checks.find((c) => c.metric === metric);
    const status = verdict.pass
      ? 'pass'
      : result.errors.length > 0
        ? `**FAIL** (${result.errors.length} console errors)`
        : '**FAIL**';
    const cpu = `${result.measured.mainThreadMsMean.toFixed(1)} / ${result.measured.mainThreadMsP95.toFixed(1)}${verdict.mainThreadWarning ? ' (high)' : ''}`;
    lines.push(
      `| ${result.label} (\`${result.id}\`) | ${result.tier} | ${status} | ${cell(by('drawCalls'))} | ${cell(by('triangles'))} | ${cell(by('textureMB'))} | ${cell(by('geometryMB'))} | ${cell(by('heapMB'))} | ${cpu} |`,
    );
  }
  lines.push(
    '',
    '### What each scene holds',
    '',
    '| Scene | Passes | Meshes | Instanced (copies) | Skinned | Materials | Programs | Textures (GPU) | Shadow maps | Lights (casting) | Framebuffer |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  );
  for (const result of scenes.scenes) {
    const m = result.measured;
    if (m === null) continue;
    lines.push(
      `| \`${result.id}\` | ${m.passes} | ${fmt(m.meshes)} | ${fmt(m.instancedMeshes)} (${fmt(m.instances)}) | ${m.skinnedMeshes} | ${m.materials} | ${m.programs} | ${m.textures} (${m.gpuTextures}) | ${mb(m.shadowMapBytes)} | ${m.lights} (${m.shadowLights}) | ${mb(m.framebufferBytes)} at ${m.pixelRatio}x |`,
    );
  }
  lines.push(
    '',
    '### Where the triangles are',
    '',
    'The heaviest meshes in each scene, copies included, counted from the scene graph (before frustum culling, without shadow passes). An unnamed mesh shows its type and its material or nearest named parent: give a mesh a `name` to make it findable here.',
    '',
  );
  for (const result of scenes.scenes) {
    const heaviest = result.measured?.heaviest ?? [];
    if (heaviest.length === 0) continue;
    const skinned = result.measured?.skinnedTriangles;
    const people =
      skinned === undefined
        ? ''
        : ` Characters (skinned): ${fmt(skinned)} in ${result.measured?.skinnedMeshes ?? 0} meshes.`;
    const list = heaviest.map(
      (mesh) =>
        `${mesh.label} ${fmt(mesh.triangles)}${mesh.copies > 1 ? ` (${fmt(mesh.copies)} copies)` : ''}`,
    );
    lines.push(`- \`${result.id}\`: ${list.join('; ')}.${people}`);
  }
  lines.push(
    '',
    '### Where the texture memory is',
    '',
    'The largest textures in each scene (estimate, mip chain included), then the shadow maps.',
    '',
  );
  for (const result of scenes.scenes) {
    const m = result.measured;
    const largest = m?.largestTextures ?? [];
    if (m === null || largest.length === 0) continue;
    const list = largest.map(
      (t) => `${t.label} ${t.width}x${t.height}${t.compressed ? ' KTX2' : ''} ${mb(t.bytes)}`,
    );
    lines.push(`- \`${result.id}\`: ${list.join('; ')}. Shadow maps ${mb(m.shadowMapBytes)}.`);
  }
  const noisy = scenes.scenes.filter((result) => result.errors.length > 0);
  if (noisy.length > 0) {
    lines.push('', '### Console errors while measuring', '');
    for (const result of noisy) {
      for (const error of result.errors.slice(0, 5))
        lines.push(`- \`${result.id}\`: ${error.replace(/\s+/g, ' ').slice(0, 200)}`);
    }
  }
  lines.push('');
  return lines;
}

function budgetTable(): string[] {
  const lines = [
    '## The budgets',
    '',
    'From `packages/content/src/perf/budgets.ts`. A change is a dated line in `docs/DECISIONS.md`.',
    '',
    `| Tier | Kind | ${Object.values(LABEL).join(' | ')} |`,
    '| --- | --- | ---: | ---: | ---: | ---: | ---: |',
  ];
  for (const tier of ['low', 'mid', 'high'] as const) {
    for (const kind of ['outdoor', 'interior'] as const) {
      const b = SCENE_BUDGETS[tier][kind];
      lines.push(
        `| ${tier} | ${kind} | ${fmt(b.drawCalls)} | ${fmt(b.triangles)} | ${b.textureMB} | ${b.geometryMB} | ${b.heapMB} |`,
      );
    }
  }
  lines.push(
    '',
    `First load: ${mb(FIRST_LOAD_BUDGET.totalBytes)} in all, ${kb(FIRST_LOAD_BUDGET.initialScriptBytes)} of script for the first screen; arrives late: ${mb(FIRST_LOAD_BUDGET.lateBytes)}. Main-thread time above ${MAIN_THREAD_WARN_MS} ms a frame is flagged, never failed.`,
    '',
  );
  return lines;
}

function vehicleSection(): string[] {
  const texture = (size: number): string => (size === 0 ? 'shared atlas' : `${size} px`);
  const lines = [
    '## Vehicles',
    '',
    "From `packages/content/src/perf/vehicleBudgets.ts`, for the vehicle collection programme (`docs/LANES.md`). Lane 19 sources against these numbers; the intake script reduces a source model to them. Every vehicle ships as a set: **hero** (showroom, and the player's own vehicle up close, interior included), **LOD0** (street distance near the camera), **LOD1** (mid distance, no interior), **LOD2** (far, one merged mesh on a shared atlas), then an instanced **stand-in** per class. Paint is a material colour, never a texture, so a paint swap costs nothing. Textures are KTX2; maps are base colour, ORM and normal.",
    '',
    'Per vehicle, mid tier (triangles, materials = draw calls, largest texture):',
    '',
    '| Class | Examples | Hero | LOD0 | LOD1 | LOD2 | Download, whole set |',
    '| --- | --- | --- | --- | --- | --- | ---: |',
  ];
  for (const budget of Object.values(VEHICLE_BUDGETS)) {
    const at = (key: 'hero' | 'lod0' | 'lod1' | 'lod2'): string => {
      const l = budget.levels[key];
      return `${fmt(l.triangles)} tris, ${l.materials} mat, ${texture(l.textureSize)}`;
    };
    lines.push(
      `| ${budget.label} | ${budget.examples} | ${at('hero')} | ${at('lod0')} | ${at('lod1')} | ${at('lod2')} | ${mb(budget.downloadBytes)} |`,
    );
  }
  lines.push(
    '',
    'By tier (triangle budgets above are multiplied by the scale; a vehicle past the last band is a stand-in; past the count at a level, the farthest drop a level):',
    '',
    '| Tier | Triangle scale | LOD0 / LOD1 / LOD2 end at | Largest texture | Most at LOD0 / LOD1 / LOD2 |',
    '| --- | ---: | --- | ---: | --- |',
  );
  for (const tier of ['low', 'mid', 'high'] as const) {
    const t = VEHICLE_TIER[tier];
    lines.push(
      `| ${tier} | ${t.triangleScale} | ${t.bandsM.join(' / ')} m | ${t.maxTextureSize} px | ${t.maxAtLevel.lod0} / ${t.maxAtLevel.lod1} / ${t.maxAtLevel.lod2} |`,
    );
  }
  lines.push(
    '',
    `**Traffic in one street view**, parked vehicles included, mid tier: ${fmt(TRAFFIC_BUDGET.triangles)} triangles, ${TRAFFIC_BUDGET.drawCalls} draw calls, ${TRAFFIC_BUDGET.textureMB} MB of vehicle textures loaded at once. It sits inside the street's own budget above.`,
    '',
    `**The showroom** (Lane 25): ${SHOWROOM_BUDGET.drawCalls} draw calls, ${fmt(SHOWROOM_BUDGET.triangles)} triangles, ${SHOWROOM_BUDGET.textureMB} MB of textures, with up to ${SHOWROOM_BUDGET.heroes} hero vehicles (Compare). It is measured as a scene once it is added to \`tools/perf/scenes.ts\`.`,
    '',
  );
  return lines;
}

const HOW = [
  '# Performance budgets',
  '',
  'Written by `pnpm perf:budgets` and `pnpm perf:first-load` (`tools/perf/`). Do not edit by hand: change the code or the budgets and run them again.',
  '',
  '## How a lane uses this',
  '',
  '1. **Add your place** to `tools/perf/scenes.ts`: an id, `outdoor` or `interior`, and the query that stands a raccoon in it (`at=<venue>`, `hour=`).',
  '2. **Measure it**: `tools/dev/heavy.sh pnpm perf:budgets --scenes <id>[,<id>] > /tmp/perf.log 2>&1; echo exit $?`. It starts its own Vite dev server (port 51823 by default, `--port` to change, `--base-url` to use one already running), opens each scene headless and writes `docs/perf/scenes.json` and this page. With `--scenes` it updates only those rows. The exit code is 1 when any scene is over budget or raised a console error.',
  '3. **Report the row** in your hand-back: draw calls, triangles and texture memory for the scene you touched, as the gate in `docs/BUILD-FLOW.md` asks.',
  '4. **The first load**: `tools/dev/heavy.sh pnpm build:client` then `tools/dev/heavy.sh pnpm perf:first-load`. It fails over 8 MB.',
  '5. `--tier low|mid|high` measures at that tier (default mid, the gate tier). Until the tier switch lands the tiers differ only in pixel ratio.',
  '',
  'CI runs the first-load test and the scenes marked `ci` in `tools/perf/scenes.ts` on every push (job "Performance budgets").',
  '',
  '## What the numbers are, honestly',
  '',
  '- **No frame rate is measured or claimed.** The measuring machine has no GPU; Chromium renders with SwiftShader, in software. A frame rate from it would be a lie.',
  '- **Draw calls and triangles** are exact: what three.js submitted in one frame, every pass included (shadow maps too), the largest frame of a 30-frame run.',
  '- **Texture and geometry memory** are estimates from the scene graph (`apps/client/src/perf/sceneCost.ts`): each unique texture priced by size and format with its mip chain, each vertex, index and instance buffer by its bytes, each shadow map by its size. A driver may pad; a target made outside the scene graph is not seen. Texture MB counts textures plus shadow maps; the framebuffer is listed apart, because it follows the screen, not the scene.',
  '- **Main-thread ms** is real time on the measuring machine for one frame of script: every frame callback plus the render submission. It is comparable only with itself, run to run, on the same machine. It is not a device number.',
  "- **Heap** is the page's script heap after the scene settles. The scene harness runs the dev server (its `?at=` instrument is dev-only), so script time and heap read higher than the shipped build.",
  '',
];

export function renderBudgets(scenes: ScenesFile | null, load: FirstLoadFile | null): string {
  return [
    ...HOW,
    ...firstLoadSection(load),
    ...scenesSection(scenes),
    ...budgetTable(),
    ...vehicleSection(),
  ].join('\n');
}
