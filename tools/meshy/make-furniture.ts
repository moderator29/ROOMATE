/**
 * Our own modern furniture, made with Meshy from prompts written here.
 *
 * The coordinator's ruling, 15 December: no CC0 sofa, dining set or floor
 * lamp matches the modern, warm, lived-in look of
 * `docs/refs/benchmark/2026-12-14-high-gen/ref-modern-duplex-street.jpg`
 * (Poly Haven's sofas are period pieces, KayKit is toy pastel beside PBR),
 * so we make them. Smart Topology (`meshy-t2.5`) at a furniture budget, 2K
 * PBR textures: 15 credits each, 80 at most for the set.
 *
 * Each spend is written to the append-only log in `runs.json` before the
 * request that makes it. A piece already made is skipped, so a re-run after
 * a cut-off only finishes what is missing. The GLB lands in the gallery's
 * candidate cache (`assets/gallery/candidates/<id>/`), and `pnpm
 * assets:intake` takes it from there like any other piece.
 *
 *   pnpm tsx tools/meshy/make-furniture.ts [--dry-run]
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MeshyClient } from './meshy-client.ts';
import { RunStore } from './run-store.ts';
import { CREDIT_BUDGET } from './plan.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');

/** What this set may cost, on top of whatever the repo has already spent. */
const SET_CAP = 80;
/** meshy-t2.5 with 2K textures, from the pricing page (read 15 December). */
const COST = 15;

const STYLE =
  'clean modern Scandinavian design, realistic proportions, single object centred, ' +
  'front facing, no background, no text, no logo';

interface Piece {
  readonly id: string;
  readonly prompt: string;
  readonly texture: string;
  readonly polycount: number;
}

const PIECES: readonly Piece[] = [
  {
    id: 'rm-sofa-low-linen',
    prompt: `a modern low three-seat sofa, deep seat cushions, low square arms, thin black metal legs, ${STYLE}`,
    texture: 'oatmeal cream linen upholstery with soft woven texture, matte black metal legs',
    polycount: 4500,
  },
  {
    id: 'rm-dining-table-oak',
    prompt: `a modern rectangular dining table for four, thick top with softly rounded corners, four slim black metal legs, ${STYLE}`,
    texture: 'light natural oak wood grain top, matte black powder-coated steel legs',
    polycount: 2000,
  },
  {
    id: 'rm-dining-chair-oak',
    prompt: `a modern dining chair, curved moulded wooden seat and backrest, slim black metal legs, ${STYLE}`,
    texture: 'light natural oak wood seat and back, matte black steel legs',
    polycount: 2000,
  },
  {
    id: 'rm-floor-lamp-linen',
    prompt: `a modern floor lamp, slim straight black metal pole, round heavy base, cream fabric drum shade on top, ${STYLE}`,
    texture: 'cream linen lampshade, matte black metal pole, white marble base',
    polycount: 1500,
  },
];

interface TextTo3dOutput {
  readonly model_urls?: { readonly glb?: string };
  readonly thumbnail_url?: string;
}

function candidatePath(id: string, file: string): string {
  return resolve(REPO, 'assets/gallery/candidates', id, file);
}

async function download(url: string, to: string): Promise<void> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download ${String(res.status)} for ${to}`);
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, Buffer.from(await res.arrayBuffer()));
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run');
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
  const todo = PIECES.filter((p) => !existsSync(candidatePath(p.id, `${p.id}.glb`)));
  const toSpend = todo.filter((p) => !store.pendingTaskId(p.id, 'mesh')).length * COST;
  const spent = store.totalCreditsSpent;
  console.log(
    `${String(todo.length)} to make, ${String(toSpend)} credits; spent ${String(spent)} of ${String(CREDIT_BUDGET)}`,
  );
  if (toSpend > SET_CAP || spent + toSpend > CREDIT_BUDGET) {
    console.error('STOP: over the set cap or the repo budget.');
    process.exit(1);
  }
  if (dryRun) return;
  const client = new MeshyClient(apiKey);

  for (const piece of todo) {
    let taskId = store.pendingTaskId(piece.id, 'mesh');
    if (taskId === null) {
      const entry = store.commitSpend(piece.id, 'mesh', COST);
      try {
        taskId = await client.createTask('/text-to-3d', {
          prompt: piece.prompt,
          ai_model: 'meshy-t2.5',
          target_polycount: piece.polycount,
          topology: 'triangle',
          should_texture: true,
          texture_model: 'meshy-7',
          texture_prompt: piece.texture,
          enable_pbr: true,
          texture_resolution: '2k',
        });
      } catch (error) {
        store.markOrphaned(entry);
        throw error;
      }
      store.attachTaskId(entry, taskId);
      store.recordCreated(piece.id, 'mesh', taskId, COST);
    }
    console.log(`${piece.id}: task ${taskId}`);
    const task = await client.waitForTask<TextTo3dOutput>(taskId);
    const glb = task.output?.model_urls?.glb;
    if (glb === undefined) throw new Error(`${piece.id}: no GLB in the result`);
    await download(glb, candidatePath(piece.id, `${piece.id}.glb`));
    const thumb = task.output?.thumbnail_url;
    if (thumb !== undefined) await download(thumb, candidatePath(piece.id, 'meshy-thumb.png'));
    store.recordStatus(piece.id, 'mesh', 'SUCCEEDED');
    console.log(`${piece.id}: saved`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
