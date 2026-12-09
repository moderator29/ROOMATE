/**
 * Make the raccoons with the Meshy API, end to end.
 *
 *   pnpm meshy:characters            # make any character not yet finished
 *   pnpm meshy:characters boss       # just one
 *   pnpm meshy:characters --dry-run  # print the plan and the cost, spend nothing
 *   pnpm meshy:characters --force boss   # ignore the ledger and remake
 *
 * Task ids are written to tools/meshy/runs.json the moment a task is created,
 * so a rerun after a crash resumes instead of paying twice.
 *
 * Two clip tiers, because a clip costs 3 credits and more bytes on the wire
 * and a shopkeeper behind a counter never runs, never lies down and never
 * scrubs a sink. `full` is the ten the interaction catalogue names and goes
 * to anyone a player can *be*. `met` is the four a person you only meet
 * actually plays: stand there, walk, lean on the counter, use the thing in
 * front of you. 51 credits a character against 33. Approved 7 December.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MeshyClient,
  type AnimationOutput,
  type ImageTo3dOutput,
  type MeshyTask,
} from './meshy-client.ts';
import { RunStore, type Stage } from './run-store.ts';
import { optimiseGlb } from './optimise-glb.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');

/** Credit costs from https://docs.meshy.ai/api/pricing, read 5 December 2026. */
const COST: Record<Stage, number> = {
  mesh: 15, // Image to 3D, Smart Topology + meshy-n1 2K texture
  rigCheck: 1,
  rig: 5,
  animation: 9, // the first three-clip run, kept for the audit trail
  animationFull: 30, // 3 credits per action, ten actions
};

/** Credits per action on /animations, from the pricing page. */
const CREDITS_PER_ACTION = 3;

/** Everything but the clips, which are priced per character by its tier. */
const COST_BEFORE_CLIPS = COST.mesh + COST.rigCheck + COST.rig;

/** Hard ceiling set by prompt 01, raised to 1000 for the action clips (6 Dec). */
const CREDIT_BUDGET = 1000;

/**
 * Library animations, from GET /openapi/v2/animations/library.
 *
 * The first three are locomotion. The rest are the poses the interaction
 * catalogue has always named in its `anim` field and never had: without them
 * every chore in the flat plays as a progress ring over a standing idle.
 *
 * The library has no mop, wipe or scrub. `Scheming_Hand_Rub` is the closest
 * washing motion in it, and the rig's forward lean carries it over a sink.
 * Replace it the day a better one appears.
 */
interface Action {
  readonly actionId: number;
  readonly key: string;
  readonly clip: string;
}

const FULL_ACTIONS: readonly Action[] = [
  { actionId: 0, key: 'Idle', clip: 'idle' },
  { actionId: 30, key: 'Casual_Walk', clip: 'walk' },
  { actionId: 14, key: 'Run_02', clip: 'run' },
  { actionId: 33, key: 'Chair_Sit_Idle_M', clip: 'sit' },
  { actionId: 267, key: 'Sleep_Normally', clip: 'lie' },
  { actionId: 318, key: 'Scheming_Hand_Rub', clip: 'scrub' },
  { actionId: 276, key: 'Male_Bend_Over_Pick_Up', clip: 'reach' },
  { actionId: 285, key: 'open_door', clip: 'stand-use' },
  { actionId: 315, key: 'Hand_on_Hip_Gesture', clip: 'lean' },
  { actionId: 342, key: 'Stand_and_Drink', clip: 'eat' },
];

/**
 * What a raccoon you only meet actually plays. Idle and walk because it
 * stands and crosses a pavement; `lean` because it waits on a counter;
 * `stand-use` because it serves you. The other six would never be asked for.
 */
const MET_ACTIONS: readonly Action[] = FULL_ACTIONS.filter((a) =>
  ['idle', 'walk', 'lean', 'stand-use'].includes(a.clip),
);

type ClipTier = 'full' | 'met';

function actionsFor(tier: ClipTier): readonly Action[] {
  return tier === 'full' ? FULL_ACTIONS : MET_ACTIONS;
}

function clipMappingFor(tier: ClipTier): Record<string, string> {
  return Object.fromEntries(actionsFor(tier).map((a) => [a.key, a.clip]));
}

/** What this character's clips cost: 3 credits an action, per the pricing page. */
function clipCost(tier: ClipTier): number {
  return actionsFor(tier).length * CREDITS_PER_ACTION;
}

interface CharacterJob {
  readonly id: string;
  readonly name: string;
  readonly sourceImage: string;
  readonly outputFile: string;
  /** `full` for anyone a player can be, `met` for anyone they only meet. */
  readonly tier: ClipTier;
}

function costOf(job: CharacterJob): number {
  return COST_BEFORE_CLIPS + clipCost(job.tier);
}

const JOBS: readonly CharacterJob[] = [
  {
    id: 'boss',
    name: 'The Boss',
    sourceImage: 'docs/refs/characters/boss.png',
    outputFile: 'apps/client/public/assets/raccoon/boss.glb',
    tier: 'full',
  },
  {
    id: 'billpayer',
    name: 'The Bill-Payer',
    sourceImage: 'docs/refs/characters/billpayer.png',
    outputFile: 'apps/client/public/assets/raccoon/billpayer.glb',
    tier: 'full',
  },
  {
    id: 'freeloader',
    name: 'The Freeloader',
    sourceImage: 'docs/refs/characters/freeloader.png',
    outputFile: 'apps/client/public/assets/raccoon/freeloader.glb',
    tier: 'full',
  },
  /*
   * Batch A, the working city. Six raccoons you meet rather than play, from
   * the founder's own T-pose sheet: the cleanest input Meshy can be given,
   * and the cast that makes a street and a shop feel inhabited. 198 credits
   * on the four-clip tier. Approved 7 December.
   */
  {
    id: 'rider',
    name: 'The Delivery Rider',
    sourceImage: 'docs/refs/characters/roster/tpose-03-rider.png',
    outputFile: 'apps/client/public/assets/raccoon/rider.glb',
    tier: 'met',
  },
  {
    id: 'shopkeeper',
    name: 'The Shopkeeper',
    sourceImage: 'docs/refs/characters/roster/tpose-04-shopkeeper.png',
    outputFile: 'apps/client/public/assets/raccoon/shopkeeper.glb',
    tier: 'met',
  },
  {
    id: 'cook',
    name: 'The Cook',
    sourceImage: 'docs/refs/characters/roster/tpose-05-cook.png',
    outputFile: 'apps/client/public/assets/raccoon/cook.glb',
    tier: 'met',
  },
  {
    id: 'server',
    name: 'The Server',
    sourceImage: 'docs/refs/characters/roster/tpose-06-server.png',
    outputFile: 'apps/client/public/assets/raccoon/server.glb',
    tier: 'met',
  },
  {
    id: 'caretaker',
    name: 'The Caretaker',
    sourceImage: 'docs/refs/characters/roster/tpose-07-caretaker.png',
    outputFile: 'apps/client/public/assets/raccoon/caretaker.glb',
    tier: 'met',
  },
  {
    id: 'meterreader',
    name: 'The Meter Man',
    sourceImage: 'docs/refs/characters/roster/tpose-08-meterreader.png',
    outputFile: 'apps/client/public/assets/raccoon/meterreader.glb',
    tier: 'met',
  },
];

/**
 * How tall the generator is asked to make him, in metres. The same 1.6 as
 * `CAMERA_READABILITY.characterHeight` — the model arm of 9 December — so a
 * glb comes out of the pipeline at the height the game seats it to.
 * `normaliseCharacter` re-measures every model at load anyway, so this is
 * about the generator having the right idea rather than about the result.
 */
const CHARACTER_HEIGHT_M = 1.6;
/** Smart Topology budget, left under the 12,000 limit so cleanup has room. */
const TARGET_POLYCOUNT = 10_000;

function log(step: string, message: string): void {
  console.log(`[${new Date().toISOString().slice(11, 19)}] ${step.padEnd(12)} ${message}`);
}

function toDataUri(absPath: string): string {
  const ext = absPath.toLowerCase().endsWith('.jpg') ? 'jpeg' : 'png';
  return `data:image/${ext};base64,${readFileSync(absPath).toString('base64')}`;
}

async function download(url: string, destination: string): Promise<void> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, Buffer.from(await res.arrayBuffer()));
}

/**
 * Run one stage: reuse a finished task, resume a pending one, or create a new
 * one. Nothing is ever created twice for the same stage.
 */
async function runStage<T>(
  client: MeshyClient,
  store: RunStore,
  characterId: string,
  stage: Stage,
  endpoint: string,
  payload: Record<string, unknown>,
  credits: number,
): Promise<{ taskId: string; output: T }> {
  const done = store.succeededTaskId(characterId, stage);
  if (done) {
    const task = await client.getTask<T>(done);
    if (task.status === 'SUCCEEDED' && task.output) {
      log(stage, `reusing ${done}`);
      return { taskId: done, output: task.output };
    }
    log(stage, `recorded task ${done} is no longer usable, making a new one`);
  }

  let taskId = store.pendingTaskId(characterId, stage);
  if (taskId) {
    log(stage, `resuming ${taskId}`);
  } else {
    // Commit the spend to the append-only log *before* the POST. If the process
    // dies in between, the credits still count against the budget and the entry
    // is flagged for a human instead of vanishing.
    const spend = store.commitSpend(characterId, stage, credits);
    try {
      taskId = await client.createTask(endpoint, payload);
    } catch (err) {
      store.markOrphaned(spend);
      log(stage, `create failed; spend of ${credits} credits may have gone through`);
      throw err;
    }
    store.attachTaskId(spend, taskId);
    store.recordCreated(characterId, stage, taskId, credits);
    log(stage, `created ${taskId} (${credits} credits)`);
  }

  let lastProgress = -1;
  let task: MeshyTask<T>;
  try {
    task = await client.waitForTask<T>(taskId, (t) => {
      if (t.progress >= lastProgress + 25) {
        lastProgress = t.progress;
        log(stage, `${t.status} ${t.progress}%`);
      }
    });
  } catch (err) {
    // Record the failure, or every rerun would "resume" the dead task forever.
    store.recordStatus(characterId, stage, 'FAILED');
    throw err;
  }

  store.recordStatus(characterId, stage, 'SUCCEEDED');
  if (!task.output) throw new Error(`Task ${taskId} succeeded with no output`);
  return { taskId, output: task.output };
}

async function makeCharacter(
  client: MeshyClient,
  store: RunStore,
  job: CharacterJob,
): Promise<void> {
  console.log(`\n=== ${job.name} (${job.id}) ===`);
  const imagePath = resolve(REPO, job.sourceImage);
  if (!existsSync(imagePath)) throw new Error(`Missing source image: ${job.sourceImage}`);

  // 1. Image to 3D. Smart Topology gives a clean triangle mesh at a set face
  // count, which is what a rigged game character needs. meshy-n1 paints flat
  // stylised colour from the reference image, which suits the cartoon look.
  const mesh = await runStage<ImageTo3dOutput>(
    client,
    store,
    job.id,
    'mesh',
    '/image-to-3d',
    {
      image_url: toDataUri(imagePath),
      ai_model: 'meshy-t2.5',
      target_polycount: TARGET_POLYCOUNT,
      should_texture: true,
      texture_model: 'meshy-n1',
      pose_mode: 't-pose',
      target_formats: ['glb'],
      topology: 'triangle',
    },
    COST.mesh,
  );
  log('mesh', `polycount ${mesh.output.target_polycount ?? TARGET_POLYCOUNT}`);

  // 2. Rigging check first: one credit to find out whether the rig will work,
  // against five wasted plus a failed run if it does not.
  const check = await runStage<Record<string, unknown>>(
    client,
    store,
    job.id,
    'rigCheck',
    '/rigging/check',
    { input_task_id: mesh.taskId },
    COST.rigCheck,
  );
  log('rigCheck', JSON.stringify(check.output));

  // 3. Rig as a humanoid on the Mixamo skeleton, scaled to the raccoon's height.
  const rig = await runStage<Record<string, unknown>>(
    client,
    store,
    job.id,
    'rig',
    '/rigging',
    {
      input_task_id: mesh.taskId,
      animation_type: 'biped',
      skeleton_template: 'mixamo',
      height_meters: CHARACTER_HEIGHT_M,
    },
    COST.rig,
  );

  // 4. Join this character's clips into one GLB.
  const actions = actionsFor(job.tier);
  const anim = await runStage<AnimationOutput>(
    client,
    store,
    job.id,
    'animationFull',
    '/animations',
    {
      rig_task_id: rig.taskId,
      action_ids: actions.map((a) => a.actionId),
    },
    clipCost(job.tier),
  );

  const glbUrl = anim.output.animation_glb_url;
  if (!glbUrl) throw new Error('Animation task produced no GLB');

  // 5. Download, then make it game ready.
  const raw = resolve(REPO, `tools/meshy/downloads/${job.id}-raw.glb`);
  await download(glbUrl, raw);
  log('download', `${(readFileSync(raw).byteLength / 1_048_576).toFixed(2)} MB raw`);

  const out = resolve(REPO, job.outputFile);
  mkdirSync(dirname(out), { recursive: true });
  const result = await optimiseGlb(raw, out, clipMappingFor(job.tier));

  store.recordOutput(job.id, job.outputFile, result.triangles, result.fileSizeBytes);

  const mb = (result.fileSizeBytes / 1_048_576).toFixed(2);
  log('optimise', `${result.triangles} triangles, ${mb} MB, clips: ${result.clipNames.join(', ')}`);
  if (result.simplified) log('optimise', 'mesh was over budget and was simplified');

  const problems: string[] = [];
  if (result.triangles > 12_000) problems.push(`${result.triangles} triangles is over 12,000`);
  if (result.fileSizeBytes > 3 * 1_048_576) problems.push(`${mb} MB is over 3 MB`);
  for (const wanted of actions.map((a) => a.clip)) {
    if (!result.clipNames.includes(wanted)) problems.push(`missing clip "${wanted}"`);
  }
  if (problems.length > 0) throw new Error(`${job.name} is out of budget: ${problems.join('; ')}`);

  console.log(`--- ${job.name}: done ---`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const force = args.includes('--force');
  const wanted = args.filter((a) => !a.startsWith('--'));

  // In the cloud the key is an environment variable; locally it is in .env.
  const envFile = resolve(REPO, '.env');
  if (existsSync(envFile)) {
    try {
      process.loadEnvFile(envFile);
    } catch {
      // An unreadable .env is not fatal: the environment may already hold the key.
    }
  }

  const apiKey = process.env['MESHY_API_KEY'];
  if (!apiKey) {
    console.error('MESHY_API_KEY is not set. Put it in .env or the environment.');
    process.exit(1);
  }

  const jobs = wanted.length > 0 ? JOBS.filter((j) => wanted.includes(j.id)) : JOBS;
  if (jobs.length === 0) {
    console.error(
      `No character matched ${wanted.join(', ')}. Known: ${JOBS.map((j) => j.id).join(', ')}`,
    );
    process.exit(1);
  }

  const store = new RunStore(resolve(REPO, 'tools/meshy/runs.json'));
  if (force) {
    // Clears which tasks to reuse, never the spend log: a --force run gets no
    // fresh budget.
    for (const job of jobs) store.clearStages(job.id);
  }

  const client = new MeshyClient(apiKey);
  const balance = await client.getBalance();

  // Say what this will cost before spending anything.
  const alreadySpent = store.totalCreditsSpent;
  const toSpend = jobs.reduce((sum, job) => {
    let cost = 0;
    for (const stage of ['mesh', 'rigCheck', 'rig'] as const) {
      if (!store.succeededTaskId(job.id, stage) && !store.pendingTaskId(job.id, stage)) {
        cost += COST[stage];
      }
    }
    if (
      !store.succeededTaskId(job.id, 'animationFull') &&
      !store.pendingTaskId(job.id, 'animationFull')
    ) {
      cost += clipCost(job.tier);
    }
    return sum + cost;
  }, 0);

  console.log('Plan');
  for (const job of jobs) {
    const actions = actionsFor(job.tier);
    console.log(
      `  ${job.id.padEnd(12)} ${job.tier.padEnd(5)} ${String(costOf(job)).padStart(3)} credits ` +
        `(mesh 15, check 1, rig 5, ${actions.length} x ${CREDITS_PER_ACTION})`,
    );
  }
  console.log(`  already spent      ${alreadySpent} credits, all time (never reset by --force)`);
  console.log(`  still to spend     ${toSpend} credits`);
  console.log(`  budget             ${CREDIT_BUDGET} credits`);
  console.log(`  account balance    ${balance} credits`);
  const orphans = store.orphanedSpends;
  if (orphans.length > 0) {
    const credits = orphans.reduce((sum, o) => sum + o.credits, 0);
    console.log(
      `  unconfirmed        ${credits} credits on ${orphans.length} spend(s) with no task id`,
    );
    console.log('                     (counted against the budget; check the Meshy dashboard)');
  }

  if (alreadySpent + toSpend > CREDIT_BUDGET) {
    console.error(
      `\nSTOP: this run would reach ${alreadySpent + toSpend} credits, over the ${CREDIT_BUDGET} budget.`,
    );
    console.error('Ask Stainless before spending more.');
    process.exit(2);
  }
  if (toSpend > balance) {
    console.error(`\nSTOP: ${toSpend} credits needed but the account has ${balance}.`);
    process.exit(2);
  }

  if (dryRun) {
    console.log('\n--dry-run: nothing was created.');
    return;
  }

  for (const job of jobs) {
    await makeCharacter(client, store, job);
  }

  console.log('\nSummary');
  for (const job of jobs) {
    const run = store.character(job.id);
    const mb = run.fileSizeBytes ? (run.fileSizeBytes / 1_048_576).toFixed(2) : '?';
    console.log(
      `  ${job.id.padEnd(12)} ${String(run.triangles ?? '?').padStart(6)} tris  ${mb} MB`,
    );
  }
  console.log(`  credits spent in total: ${store.totalCreditsSpent}`);
}

main().catch((err: unknown) => {
  console.error(`\nFailed: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
