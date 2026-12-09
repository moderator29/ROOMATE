/**
 * Give a met-tier raccoon the six clips it was made without.
 *
 *   pnpm meshy:extend                 # every met-tier raccoon still on four clips
 *   pnpm meshy:extend cook            # just one
 *   pnpm meshy:extend --dry-run       # print the plan and the cost, spend nothing
 *
 * One `/animations` run per raccoon on the rig task it already has, for only
 * the actions it is missing (6 x 3 = 18 credits), then the new clips are
 * merged onto the four-clip raw file and the merge is optimised into the
 * shipped GLB. Founder, 9 December: every raccoon moves with the same clips.
 *
 * Meshy keeps a rig task for three days; after that this cannot run and the
 * raccoon would have to be remade from the mesh up.
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MeshyClient, type AnimationOutput } from './meshy-client.ts';
import { RunStore } from './run-store.ts';
import { mergeClips } from './merge-clips.ts';
import { optimiseGlb } from './optimise-glb.ts';
import {
  CREDITS_PER_ACTION,
  CREDIT_BUDGET,
  FULL_ACTIONS,
  MET_ACTIONS,
  clipMappingFor,
} from './plan.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');

/** The six raccoons animated on the four-clip tier on 7 December. */
const MET_TIER = ['rider', 'shopkeeper', 'cook', 'server', 'caretaker', 'meterreader'] as const;

const MISSING = FULL_ACTIONS.filter((a) => !MET_ACTIONS.some((m) => m.clip === a.clip));
const COST = MISSING.length * CREDITS_PER_ACTION;

function log(id: string, message: string): void {
  console.log(`[${new Date().toISOString().slice(11, 19)}] ${id.padEnd(12)} ${message}`);
}

async function download(url: string, destination: string): Promise<void> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, Buffer.from(await res.arrayBuffer()));
}

async function extend(client: MeshyClient, store: RunStore, id: string): Promise<void> {
  const rigTask = store.succeededTaskId(id, 'rig');
  if (!rigTask) throw new Error(`${id} has no finished rig task in runs.json`);

  let taskId =
    store.succeededTaskId(id, 'animationExtra') ?? store.pendingTaskId(id, 'animationExtra');
  if (taskId) {
    log(id, `polling ${taskId}`);
  } else {
    // The spend is logged before the POST, and the POST is never retried.
    const spend = store.commitSpend(id, 'animationExtra', COST);
    try {
      taskId = await client.createTask('/animations', {
        rig_task_id: rigTask,
        action_ids: MISSING.map((a) => a.actionId),
      });
    } catch (err) {
      store.markOrphaned(spend);
      log(id, `create failed; ${COST} credits may have gone through — check before rerunning`);
      throw err;
    }
    store.attachTaskId(spend, taskId);
    store.recordCreated(id, 'animationExtra', taskId, COST);
    log(id, `created ${taskId} (${COST} credits)`);
  }

  const task = await client.waitForTask<AnimationOutput>(taskId);
  store.recordStatus(id, 'animationExtra', 'SUCCEEDED');
  const url = task.output?.animation_glb_url;
  if (!url) throw new Error(`${id}: animation task gave no GLB`);

  const extraRaw = resolve(REPO, `tools/meshy/downloads/${id}-extra-raw.glb`);
  await download(url, extraRaw);
  const baseRaw = resolve(REPO, `tools/meshy/downloads/${id}-raw.glb`);
  const fullRaw = resolve(REPO, `tools/meshy/downloads/${id}-full-raw.glb`);
  const merged = await mergeClips(baseRaw, extraRaw, fullRaw);
  log(id, `merged: ${merged.clips.join(', ')}`);

  const out = `apps/client/public/assets/raccoon/${id}.glb`;
  const result = await optimiseGlb(fullRaw, resolve(REPO, out), clipMappingFor('full'));
  store.recordOutput(id, out, result.triangles, result.fileSizeBytes);
  const missing = FULL_ACTIONS.filter((a) => !result.clipNames.includes(a.clip));
  if (missing.length > 0)
    throw new Error(`${id} still lacks ${missing.map((a) => a.clip).join(', ')}`);
  log(
    id,
    `${result.triangles} triangles, ${(result.fileSizeBytes / 1_048_576).toFixed(2)} MB, 10 clips`,
  );
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const wanted = args.filter((a) => !a.startsWith('--'));
  const ids = MET_TIER.filter((id) => wanted.length === 0 || wanted.includes(id));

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
  const todo = ids.filter(
    (id) =>
      !store.succeededTaskId(id, 'animationExtra') && !store.pendingTaskId(id, 'animationExtra'),
  );
  const toSpend = todo.length * COST;
  const spent = store.totalCreditsSpent;

  console.log(`Plan: ${MISSING.map((a) => a.clip).join(', ')} on ${ids.join(', ')}`);
  console.log(`  new tasks          ${todo.length} x ${COST} = ${toSpend} credits`);
  console.log(`  already spent      ${spent} credits, all time`);
  console.log(`  budget             ${CREDIT_BUDGET} credits`);
  console.log(`  account balance    ${balance} credits`);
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
  for (const id of ids) await extend(client, store, id);
  console.log(`credits spent in total: ${store.totalCreditsSpent}`);
}

main().catch((err: unknown) => {
  console.error(`\nFailed: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
