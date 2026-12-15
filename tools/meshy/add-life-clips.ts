/**
 * Give the cast the clips of a day in the flat: a look round, the phone, a
 * dance, a wave, carrying, pushing a trolley, a jump (`LIFE_ACTIONS`).
 *
 *   pnpm meshy:life                 # every raccoon in LIFE_CAST still without them
 *   pnpm meshy:life boss            # just one
 *   pnpm meshy:life --dry-run       # print the plan and the cost, spend nothing
 *
 * The rigs the cast was animated on have expired (Meshy keeps one for three
 * days), so each raccoon is rigged again from its own mesh task, the same
 * mesh and the same settings, which gives the same skeleton. The new clips
 * are animated on that rig and copied onto the shipped GLB joint by joint;
 * the mesh, the texture and the ten clips it had are kept as they are. The
 * approved T-poses are never touched.
 *
 * Every spend is logged in `runs.json` before its POST, and no POST is retried.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, resample } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { MeshyClient, type AnimationOutput } from './meshy-client.ts';
import { RunStore, type Stage } from './run-store.ts';
import { copyClips } from './merge-clips.ts';
import { CREDITS_PER_ACTION, CREDIT_BUDGET, LIFE_ACTIONS, LIFE_CAST, lifeCost } from './plan.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');
/** The rig the cast was made on (`make-characters.ts`). */
const RIG = { animation_type: 'biped', skeleton_template: 'mixamo', height_meters: 1.1 } as const;
const RIG_COST = 5;

function log(id: string, message: string): void {
  console.log(`[${new Date().toISOString().slice(11, 19)}] ${id.padEnd(12)} ${message}`);
}

async function download(url: string, destination: string): Promise<void> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, Buffer.from(await res.arrayBuffer()));
}

/** One paid stage: reuse a finished or running task, else log the spend and create it. */
async function stage(
  client: MeshyClient,
  store: RunStore,
  id: string,
  name: Stage,
  endpoint: string,
  payload: Record<string, unknown>,
  credits: number,
): Promise<string> {
  const done = store.succeededTaskId(id, name);
  if (done) return done;
  let taskId = store.pendingTaskId(id, name);
  if (!taskId) {
    const spend = store.commitSpend(id, name, credits);
    try {
      taskId = await client.createTask(endpoint, payload);
    } catch (err) {
      store.markOrphaned(spend);
      log(id, `${name}: create failed; ${credits} credits may have gone through`);
      throw err;
    }
    store.attachTaskId(spend, taskId);
    store.recordCreated(id, name, taskId, credits);
    log(id, `${name}: created ${taskId} (${credits} credits)`);
  }
  const task = await client.waitForTask(taskId);
  if (task.status !== 'SUCCEEDED') {
    store.recordStatus(id, name, 'FAILED');
    throw new Error(`${id} ${name} ended ${task.status}`);
  }
  store.recordStatus(id, name, 'SUCCEEDED');
  return taskId;
}

async function addLife(client: MeshyClient, store: RunStore, id: string): Promise<void> {
  const mesh = store.succeededTaskId(id, 'mesh');
  if (!mesh) throw new Error(`${id} has no finished mesh task in runs.json`);
  const rig = await stage(
    client,
    store,
    id,
    'rigLife',
    '/rigging',
    { input_task_id: mesh, ...RIG },
    RIG_COST,
  );
  const animTask = await stage(
    client,
    store,
    id,
    'animationLife',
    '/animations',
    { rig_task_id: rig, action_ids: LIFE_ACTIONS.map((a) => a.actionId) },
    LIFE_ACTIONS.length * CREDITS_PER_ACTION,
  );
  const task = await client.getTask<AnimationOutput>(animTask);
  const url = task.output?.animation_glb_url;
  if (!url) throw new Error(`${id}: animation task gave no GLB`);
  const raw = resolve(REPO, `tools/meshy/downloads/${id}-life-raw.glb`);
  if (!existsSync(raw)) await download(url, raw);

  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });
  const out = resolve(REPO, `apps/client/public/assets/raccoon/${id}.glb`);
  const base = await io.readBinary(readFileSync(out));
  const extra = await io.readBinary(readFileSync(raw));
  const names = Object.fromEntries(LIFE_ACTIONS.map((a) => [a.key, a.clip]));
  const copied = copyClips(base, extra, names, true);
  await base.transform(resample(), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  const bytes = await io.writeBinary(base);
  writeFileSync(out, bytes);
  store.recordOutput(
    id,
    `apps/client/public/assets/raccoon/${id}.glb`,
    store.character(id).triangles ?? 0,
    bytes.byteLength,
  );
  log(id, `added ${copied.join(', ')}; ${(bytes.byteLength / 1_048_576).toFixed(2)} MB`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const wanted = args.filter((a) => !a.startsWith('--'));
  const ids = LIFE_CAST.filter((id) => wanted.length === 0 || wanted.includes(id));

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
  const todo = ids.filter((id) => !store.succeededTaskId(id, 'animationLife'));
  const toSpend = todo.length * lifeCost(RIG_COST);
  const spent = store.totalCreditsSpent;
  console.log(`Plan: ${LIFE_ACTIONS.map((a) => a.clip).join(', ')} on ${todo.join(', ')}`);
  console.log(`  at most            ${todo.length} x ${lifeCost(RIG_COST)} = ${toSpend} credits`);
  console.log(`  already spent      ${spent} credits, all time, of ${CREDIT_BUDGET}`);
  console.log(`  account balance    ${balance} credits`);
  if (spent + toSpend > CREDIT_BUDGET || toSpend > balance) {
    console.error('STOP: over the budget or the balance.');
    process.exit(2);
  }
  if (dryRun) {
    console.log('--dry-run: nothing was created.');
    return;
  }
  for (const id of ids) await addLife(client, store, id);
  console.log(`credits spent in total: ${store.totalCreditsSpent}`);
}

main().catch((err: unknown) => {
  console.error(`\nFailed: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
