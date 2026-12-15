/**
 * Our own modern furniture, made with Meshy from prompts written here.
 *
 * The coordinator's ruling, 15 December: no CC0 sofa, dining set or floor
 * lamp matches the modern, warm, lived-in look of
 * `docs/refs/benchmark/2026-12-14-high-gen/ref-modern-duplex-street.jpg`
 * (Poly Haven's sofas are period pieces, KayKit is toy pastel beside PBR),
 * so we make them. Smart Topology (`meshy-t2.5`) at a furniture budget, 2K
 * PBR textures: 15 credits each, 80 at most for each set. The second set
 * (bed, wardrobe, fridge, kitchen unit, cooker) follows the coordinator's
 * order of 15 December: no CC0 model of them matches the first set.
 *
 * Each spend is written to the append-only log in `runs.json` before the
 * request that makes it. A piece already made, or already in the game, is
 * skipped, so a re-run after a cut-off only finishes what is missing. The GLB lands in the gallery's
 * candidate cache (`assets/gallery/candidates/<id>/`), and `pnpm
 * assets:intake` takes it from there like any other piece.
 *
 *   pnpm tsx tools/meshy/make-furniture.ts --set living|home [--dry-run]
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

type PieceSet = 'living' | 'home';

interface Piece {
  readonly set: PieceSet;
  readonly id: string;
  readonly prompt: string;
  readonly texture: string;
  readonly polycount: number;
}

const PIECES: readonly Piece[] = [
  {
    set: 'living',
    id: 'rm-sofa-low-linen',
    prompt: `a modern low three-seat sofa, deep seat cushions, low square arms, thin black metal legs, ${STYLE}`,
    texture: 'oatmeal cream linen upholstery with soft woven texture, matte black metal legs',
    polycount: 4500,
  },
  {
    set: 'living',
    id: 'rm-dining-table-oak',
    prompt: `a modern rectangular dining table for four, thick top with softly rounded corners, four slim black metal legs, ${STYLE}`,
    texture: 'light natural oak wood grain top, matte black powder-coated steel legs',
    polycount: 2000,
  },
  {
    set: 'living',
    id: 'rm-dining-chair-oak',
    prompt: `a modern dining chair, curved moulded wooden seat and backrest, slim black metal legs, ${STYLE}`,
    texture: 'light natural oak wood seat and back, matte black steel legs',
    polycount: 2000,
  },
  {
    set: 'living',
    id: 'rm-floor-lamp-linen',
    prompt: `a modern floor lamp, slim straight black metal pole, round heavy base, cream fabric drum shade on top, ${STYLE}`,
    texture: 'cream linen lampshade, matte black metal pole, white marble base',
    polycount: 1500,
  },
  {
    set: 'home',
    id: 'rm-bed-double-oak',
    prompt: `a modern low double bed, light oak platform base, tall padded upholstered headboard, made up with a white duvet, two pillows and a folded throw at the foot, ${STYLE}`,
    texture:
      'light natural oak wood base, oatmeal linen headboard, crisp white cotton duvet and pillows, sage green knitted throw',
    polycount: 4000,
  },
  {
    set: 'home',
    id: 'rm-wardrobe-oak',
    prompt: `a modern tall two-door wardrobe, flat doors, slim vertical black bar handles, low plinth, ${STYLE}`,
    texture: 'light natural oak wood veneer doors and sides, matte black metal handles',
    polycount: 1500,
  },
  {
    set: 'home',
    id: 'rm-fridge-steel',
    prompt: `a modern tall fridge freezer, two flat doors, fridge on top and freezer below, slim vertical handles, ${STYLE}`,
    texture: 'brushed stainless steel doors, dark grey side panels, matte black handles',
    polycount: 1500,
  },
  {
    set: 'home',
    id: 'rm-kitchen-unit-oak',
    prompt: `one modern kitchen base cabinet sixty centimetres wide, a single flat door, a thin worktop on top, recessed kick plinth, ${STYLE}`,
    texture:
      'matte warm white flat cabinet door with a slim black handle, light oak wood worktop, dark plinth',
    polycount: 1500,
  },
  {
    set: 'home',
    id: 'rm-cooker-steel',
    prompt: `a modern freestanding kitchen cooker sixty centimetres wide, black glass ceramic hob with four rings on top, oven door with a glass window and a bar handle, control knobs on the front, ${STYLE}`,
    texture: 'brushed stainless steel body, black glass hob and oven window, black knobs',
    polycount: 2000,
  },
];

interface TextTo3dOutput {
  readonly model_urls?: { readonly glb?: string };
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

/** Already intaken into the game: the candidate cache may have been cleared since. */
function inGame(id: string): boolean {
  return existsSync(resolve(REPO, 'apps/client/public/assets/gallery', id, `${id}.glb`));
}

function chosenSet(): PieceSet {
  const at = process.argv.indexOf('--set');
  const name = at === -1 ? undefined : process.argv[at + 1];
  if (name === 'living' || name === 'home') return name;
  console.error('Name the set: --set living or --set home.');
  process.exit(1);
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run');
  const set = chosenSet();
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
  const todo = PIECES.filter(
    (p) => p.set === set && !inGame(p.id) && !existsSync(candidatePath(p.id, `${p.id}.glb`)),
  );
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
    store.recordStatus(piece.id, 'mesh', 'SUCCEEDED');
    console.log(`${piece.id}: saved`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
