/**
 * Give the cast the clips of a day in the flat: a look round, the phone, a
 * dance, a wave, carrying, pushing a trolley, a jump (`LIFE_ACTIONS`).
 *
 *   pnpm meshy:life                 # every raccoon in LIFE_CAST still without them
 *   pnpm meshy:life boss            # just one
 *   pnpm meshy:life --dry-run       # print the plan and the cost, spend nothing
 *   pnpm meshy:life --bind-pose     # write what would be sent to tools/meshy/downloads, spend nothing
 *
 * The rigs and meshes the cast was made from have expired at Meshy, so each
 * raccoon is rigged again from its own shipped model: the skin taken off,
 * the mesh left in its bind pose (the approved T-pose), sent as a data URI
 * with the settings it was first rigged with, which gives the same skeleton. The new clips
 * are animated on that rig and copied onto the shipped GLB joint by joint;
 * the mesh, the texture and the ten clips it had are kept as they are. The
 * approved T-poses are never touched.
 *
 * Every spend is logged in `runs.json` before its POST, and no POST is retried.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO, type mat4 } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, prune, resample } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { MeshyClient, type AnimationOutput } from './meshy-client.ts';
import { RunStore, type Stage } from './run-store.ts';
import { copyClips } from './merge-clips.ts';
import { CREDITS_PER_ACTION, CREDIT_BUDGET, LIFE_ACTIONS, LIFE_CAST, lifeCost } from './plan.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');
/** The rig the cast was made on (`make-characters.ts`). */
const RIG = { animation_type: 'biped', skeleton_template: 'mixamo', height_meters: 1.6 } as const;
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

function io(): NodeIO {
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });
}

const IDENTITY: readonly number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** a x b, both column-major 4 x 4, as glTF stores them. */
function times(a: readonly number[], b: readonly number[]): mat4 {
  const out = new Array<number>(16).fill(0);
  for (let col = 0; col < 4; col += 1) {
    for (let row = 0; row < 4; row += 1) {
      for (let k = 0; k < 4; k += 1) {
        out[col * 4 + row] =
          (out[col * 4 + row] ?? 0) + (a[k * 4 + row] ?? 0) * (b[col * 4 + k] ?? 0);
      }
    }
  }
  return out as unknown as mat4;
}

/** The shipped model with its skeleton and clips taken off, in its bind pose, as a data URI. */
async function bindPoseUri(path: string): Promise<string> {
  const doc = await io().readBinary(readFileSync(path));
  const root = doc.getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0];
  if (!scene) throw new Error(`${path} has no scene`);
  for (const animation of root.listAnimations()) animation.dispose();
  const meshes = root.listNodes().filter((node) => node.getMesh() !== null);
  for (const node of meshes) {
    /*
     * At the bind pose a skinned vertex lands at joint-world x inverse-bind x
     * vertex, the same for every joint. The optimiser's quantisation lives in
     * the inverse binds, so that product is what places the mesh unskinned.
     */
    const skin = node.getSkin();
    const joint = skin?.listJoints()[0];
    const inverse = skin?.getInverseBindMatrices()?.getElement(0, []);
    const place =
      joint && inverse ? times(joint.getWorldMatrix(), inverse) : times(IDENTITY, IDENTITY);
    node.setSkin(null).setMatrix(place);
    for (const prim of node.getMesh()?.listPrimitives() ?? []) {
      prim.setAttribute('JOINTS_0', null).setAttribute('WEIGHTS_0', null);
    }
  }
  for (const child of scene.listChildren()) scene.removeChild(child);
  for (const node of meshes) scene.addChild(node);
  for (const skin of root.listSkins()) skin.dispose();
  for (const node of root.listNodes()) if (!meshes.includes(node)) node.dispose();
  await doc.transform(prune());
  for (const ext of root.listExtensionsUsed()) {
    if (ext.extensionName === 'EXT_meshopt_compression') ext.dispose();
  }
  const bytes = await new NodeIO().registerExtensions(ALL_EXTENSIONS).writeBinary(doc);
  return `data:model/gltf-binary;base64,${Buffer.from(bytes).toString('base64')}`;
}

async function addLife(client: MeshyClient, store: RunStore, id: string): Promise<void> {
  const out = resolve(REPO, `apps/client/public/assets/raccoon/${id}.glb`);
  const rig = await stage(
    client,
    store,
    id,
    'rigLife',
    '/rigging',
    { model_url: await bindPoseUri(out), ...RIG },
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

  const base = await io().readBinary(readFileSync(out));
  const extra = await io().readBinary(readFileSync(raw));
  const names = Object.fromEntries(LIFE_ACTIONS.map((a) => [a.key, a.clip]));
  const copied = copyClips(base, extra, names, true);
  await base.transform(resample(), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  const bytes = await io().writeBinary(base);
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
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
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
  if (args.includes('--bind-pose')) {
    for (const id of ids) {
      const uri = await bindPoseUri(resolve(REPO, `apps/client/public/assets/raccoon/${id}.glb`));
      const file = resolve(REPO, `tools/meshy/downloads/${id}-bind-pose.glb`);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64'));
      log(id, `bind pose written, ${(readFileSync(file).byteLength / 1_048_576).toFixed(2)} MB`);
    }
    return;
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
