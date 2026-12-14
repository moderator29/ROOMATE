/**
 * Tuesday, the Freeloader's cat (`docs/design/PET.md`), made on Meshy.
 *
 * The founder: "the cat should be real cat in game cat small the way it
 * flows". So a real domestic cat on four legs, at the raccoons' finish, on
 * Meshy's quadruped rig with the library's own cat clips and the four-legged
 * clips a cat's day needs from its neighbours (sit, lie, stretch, eat).
 *
 * The raccoons were made from approved drawings. There is no drawing of the
 * cat, so the first stage draws one: image to image, the Freeloader's sheet
 * as the style reference, so the cat comes out in the same art and finish.
 * Then image to 3D, a one-credit rigging check, the quadruped rig, and every
 * clip in one animation task.
 *
 * Every spend is logged in `runs.json` before its request goes out, the same
 * ledger and the same ceiling as `make-characters.ts`. `--dry-run` prints the
 * plan and spends nothing.
 *
 *   pnpm meshy:cat --dry-run
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MeshyClient,
  type AnimationOutput,
  type ImageTo3dOutput,
  type MeshyTask,
} from './meshy-client.ts';
import { RunStore, type Stage } from './run-store.ts';
import { optimiseGlb } from './optimise-glb.ts';
import { mergeClips } from './merge-clips.ts';
import { CREDIT_BUDGET, CREDITS_PER_ACTION } from './plan.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');
const ID = 'cat-tuesday';
const STYLE = 'docs/refs/characters/freeloader.png';
const SHEET = 'docs/refs/characters/pets/tuesday.png';
const OUTPUT = 'apps/client/public/assets/pets/tuesday.glb';
const IMAGE_TO_IMAGE = 'https://api.meshy.ai/openapi/v1/image-to-image';

/** A cat is small: well under the raccoons' budget. */
const TARGET_POLYCOUNT = 6_000;

const PROMPT = [
  'Draw a new character in exactly the same 3D animated-film art style, fur rendering,',
  'lighting and colour treatment as the reference image.',
  'The character is a real, small domestic house cat named Tuesday: a grey tabby with',
  'darker stripes, a white chest, white paws and a white muzzle, green eyes, a long tail.',
  'Natural cat anatomy and proportions, a real cat and not a person: standing on all four',
  'legs, side-on three-quarter view, neutral standing pose, legs straight and apart,',
  'tail held out behind, head up looking forward. No clothes, no collar, no accessories.',
  'Full body in frame, plain white background.',
].join(' ');

/**
 * The clips, by library action id (GET /openapi/v2/animations/library,
 * quadruped table, read 14 December 2026), and the name the game calls each.
 */
const CLIPS: readonly { readonly actionId: number; readonly key: string; readonly clip: string }[] =
  [
    { actionId: 1055, key: 'cat_idle', clip: 'idle' },
    { actionId: 1056, key: 'cat_idle1', clip: 'idle-look' },
    { actionId: 1057, key: 'cat_idle2', clip: 'idle-wash' },
    { actionId: 1061, key: 'cat_walk', clip: 'walk' },
    { actionId: 1058, key: 'cat_run', clip: 'run' },
    { actionId: 1060, key: 'cat_sleep', clip: 'sleep' },
    { actionId: 1059, key: 'cat_act_cute', clip: 'ask' },
    { actionId: 1149, key: 'fox_sit', clip: 'sit' },
    { actionId: 1188, key: 'leopard_lying', clip: 'loaf' },
    { actionId: 1147, key: 'fox_stretch', clip: 'stretch' },
    { actionId: 1096, key: 'dog_eat', clip: 'eat' },
    { actionId: 1151, key: 'fox_sniff_with_head_down', clip: 'sniff' },
    { actionId: 1196, key: 'leopard_pounce02', clip: 'swipe' },
    { actionId: 1187, key: 'leopard_jump_start', clip: 'jump-start' },
    { actionId: 1186, key: 'leopard_jump_loop', clip: 'jump-air' },
    { actionId: 1185, key: 'leopard_jump_end', clip: 'jump-land' },
  ];

/** `/animations` takes at most ten actions a task (a 400 told us, 14 December). */
const MAX_ACTIONS = 10;

/** Credits per stage. The sheet is an estimate on the high side; the log keeps the real figure. */
const COST = {
  sheet: 9,
  mesh: 15,
  rigCheck: 1,
  rig: 5,
  animationFull: Math.min(CLIPS.length, MAX_ACTIONS) * CREDITS_PER_ACTION,
  animationExtra: Math.max(0, CLIPS.length - MAX_ACTIONS) * CREDITS_PER_ACTION,
} as const satisfies Partial<Record<Stage, number>>;

interface ImageTask {
  readonly id: string;
  readonly status: MeshyTask['status'];
  readonly progress: number;
  readonly image_urls?: readonly string[];
  readonly task_error?: { readonly message: string } | null;
}

function log(step: string, message: string): void {
  console.log(`[${new Date().toISOString().slice(11, 19)}] ${step.padEnd(12)} ${message}`);
}

function toDataUri(path: string): string {
  const ext = path.toLowerCase().endsWith('.jpg') ? 'jpeg' : 'png';
  return `data:image/${ext};base64,${readFileSync(path).toString('base64')}`;
}

async function download(url: string, destination: string): Promise<void> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, Buffer.from(await res.arrayBuffer()));
}

/** Commit the spend, create the task, record it: the ledger is written first. */
async function create(
  client: MeshyClient,
  store: RunStore,
  stage: Stage,
  endpoint: string,
  payload: Record<string, unknown>,
  credits: number,
): Promise<string> {
  const pending = store.pendingTaskId(ID, stage);
  if (pending) {
    log(stage, `resuming ${pending}`);
    return pending;
  }
  const spend = store.commitSpend(ID, stage, credits);
  let taskId: string;
  try {
    taskId = await client.createTask(endpoint, payload);
  } catch (err) {
    store.markOrphaned(spend);
    log(stage, `create failed; spend of ${credits} credits may have gone through`);
    throw err;
  }
  store.attachTaskId(spend, taskId);
  store.recordCreated(ID, stage, taskId, credits);
  log(stage, `created ${taskId} (${credits} credits)`);
  return taskId;
}

/** A v2 stage: reuse, resume or create, then wait. */
async function stageV2<T>(
  client: MeshyClient,
  store: RunStore,
  stage: Stage,
  endpoint: string,
  payload: Record<string, unknown>,
  credits: number,
): Promise<{ taskId: string; output: T }> {
  const done = store.succeededTaskId(ID, stage);
  if (done) {
    const task = await client.getTask<T>(done);
    if (task.status === 'SUCCEEDED' && task.output) {
      log(stage, `reusing ${done}`);
      return { taskId: done, output: task.output };
    }
  }
  const taskId = await create(client, store, stage, endpoint, payload, credits);
  let task: MeshyTask<T>;
  try {
    task = await client.waitForTask<T>(taskId, (t) => log(stage, `${t.status} ${t.progress}%`));
  } catch (err) {
    store.recordStatus(ID, stage, 'FAILED');
    throw err;
  }
  store.recordStatus(ID, stage, 'SUCCEEDED');
  if (!task.output) throw new Error(`Task ${taskId} succeeded with no output`);
  return { taskId, output: task.output };
}

/** The drawing of the cat, kept in the refs so the mesh can be remade from it. */
async function drawSheet(client: MeshyClient, store: RunStore): Promise<string> {
  const sheet = resolve(REPO, SHEET);
  if (existsSync(sheet) && store.succeededTaskId(ID, 'sheet')) {
    log('sheet', `reusing ${SHEET}`);
    return sheet;
  }
  /* A sheet already paid for is fetched again, never bought twice. */
  const taskId =
    store.succeededTaskId(ID, 'sheet') ??
    (await create(
      client,
      store,
      'sheet',
      IMAGE_TO_IMAGE,
      {
        ai_model: 'nano-banana-2',
        prompt: PROMPT,
        reference_image_urls: [toDataUri(resolve(REPO, STYLE))],
        aspect_ratio: '4:3',
      },
      COST.sheet,
    ));
  for (;;) {
    const task = await client.getTaskAt<ImageTask>(`${IMAGE_TO_IMAGE}/${taskId}`);
    log('sheet', `${task.status} ${task.progress}%`);
    if (task.status === 'SUCCEEDED') {
      const url = task.image_urls?.[0];
      if (!url) throw new Error('The sheet task finished with no image');
      await download(url, sheet);
      store.recordStatus(ID, 'sheet', 'SUCCEEDED');
      return sheet;
    }
    if (task.status === 'FAILED' || task.status === 'CANCELED') {
      store.recordStatus(ID, 'sheet', 'FAILED');
      throw new Error(`Sheet ${task.status}: ${task.task_error?.message ?? 'no reason'}`);
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  /* Stop after the drawing, so it can be looked at before the mesh is bought. */
  const sheetOnly = args.includes('--sheet-only');
  const envFile = resolve(REPO, '.env');
  if (existsSync(envFile)) {
    try {
      process.loadEnvFile(envFile);
    } catch {
      // The environment may already hold the key.
    }
  }
  const apiKey = process.env['MESHY_API_KEY'];
  if (!apiKey) {
    console.error('MESHY_API_KEY is not set. Put it in .env or the environment.');
    process.exit(1);
  }
  const store = new RunStore(resolve(REPO, 'tools/meshy/runs.json'));
  const client = new MeshyClient(apiKey);
  const balance = await client.getBalance();
  const stages = sheetOnly
    ? (['sheet'] as const)
    : (['sheet', 'mesh', 'rigCheck', 'rig', 'animationFull', 'animationExtra'] as const);
  const toSpend = stages
    .filter((s) => !store.succeededTaskId(ID, s) && !store.pendingTaskId(ID, s))
    .reduce((sum, s) => sum + COST[s], 0);
  const spent = store.totalCreditsSpent;
  console.log(`Tuesday: ${toSpend} credits to spend (${CLIPS.length} clips)`);
  console.log(`  already spent ${spent}, budget ${CREDIT_BUDGET}, balance ${balance}`);
  if (spent + toSpend > CREDIT_BUDGET) {
    console.error(`STOP: would reach ${spent + toSpend}, over the ${CREDIT_BUDGET} budget.`);
    process.exit(2);
  }
  if (toSpend > balance) {
    console.error(`STOP: ${toSpend} needed, ${balance} in the account.`);
    process.exit(2);
  }
  if (dryRun) {
    console.log('--dry-run: nothing was created.');
    return;
  }

  const sheet = await drawSheet(client, store);
  if (sheetOnly) {
    log('sheet', `drawn: ${SHEET}`);
    return;
  }

  const mesh = await stageV2<ImageTo3dOutput>(
    client,
    store,
    'mesh',
    '/image-to-3d',
    {
      image_url: toDataUri(sheet),
      ai_model: 'meshy-t2.5',
      target_polycount: TARGET_POLYCOUNT,
      should_texture: true,
      texture_model: 'meshy-n1',
      target_formats: ['glb'],
      topology: 'triangle',
    },
    COST.mesh,
  );
  const check = await stageV2<Record<string, unknown>>(
    client,
    store,
    'rigCheck',
    '/rigging/check',
    { input_task_id: mesh.taskId },
    COST.rigCheck,
  );
  log('rigCheck', JSON.stringify(check.output));
  /* The dog was bought on a check that reported and carried on. This one stops. */
  if (check.output['riggable'] === false) throw new Error('Meshy says the cat cannot be rigged.');

  const rig = await stageV2<Record<string, unknown>>(
    client,
    store,
    'rig',
    '/rigging',
    { input_task_id: mesh.taskId, animation_type: 'quadruped' },
    COST.rig,
  );
  /* Two tasks on the same rig, ten clips and the rest, joined by joint name. */
  const raws: string[] = [];
  const batches = [
    { stage: 'animationFull', clips: CLIPS.slice(0, MAX_ACTIONS) },
    { stage: 'animationExtra', clips: CLIPS.slice(MAX_ACTIONS) },
  ] as const;
  for (const batch of batches) {
    if (batch.clips.length === 0) continue;
    const anim = await stageV2<AnimationOutput>(
      client,
      store,
      batch.stage,
      '/animations',
      { rig_task_id: rig.taskId, action_ids: batch.clips.map((c) => c.actionId) },
      COST[batch.stage],
    );
    const url = anim.output.animation_glb_url;
    if (!url) throw new Error('An animation task produced no GLB');
    const raw = resolve(REPO, `tools/meshy/downloads/${ID}-${batch.stage}.glb`);
    await download(url, raw);
    raws.push(raw);
  }
  const [first, second] = raws;
  if (first === undefined) throw new Error('No clips came back');
  const raw = resolve(REPO, `tools/meshy/downloads/${ID}-raw.glb`);
  if (second === undefined) writeFileSync(raw, readFileSync(first));
  else await mergeClips(first, second, raw);
  const out = resolve(REPO, OUTPUT);
  mkdirSync(dirname(out), { recursive: true });
  const mapping = Object.fromEntries(CLIPS.map((c) => [c.key, c.clip]));
  const result = await optimiseGlb(raw, out, mapping);
  store.recordOutput(ID, OUTPUT, result.triangles, result.fileSizeBytes);
  log('optimise', `${result.triangles} triangles, clips: ${result.clipNames.join(', ')}`);
  const missing = CLIPS.filter((c) => !result.clipNames.includes(c.clip)).map((c) => c.clip);
  if (missing.length > 0) log('optimise', `clips not renamed: ${missing.join(', ')}`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
