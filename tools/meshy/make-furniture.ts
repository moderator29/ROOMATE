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
 *   pnpm tsx tools/meshy/make-furniture.ts --set living|home|ref16|mall [--dry-run]
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MeshyClient } from './meshy-client.ts';
import { RunStore } from './run-store.ts';
import { CREDIT_BUDGET } from './plan.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');

/** What each set may cost, on top of whatever the repo has already spent. */
const SET_CAP: Readonly<Record<PieceSet, number>> = { living: 80, home: 80, ref16: 150, mall: 150 };
/** meshy-t2.5 with 2K textures, from the pricing page (read 15 December). */
const COST = 15;

/** Shop goods with no lettering at all: no brand, no logo, no price, nothing readable. */
const UNBRANDED = 'plain unbranded packaging with no text, no labels, no logos';

const STYLE =
  'clean modern Scandinavian design, realistic proportions, single object centred, ' +
  'front facing, no background, no text, no logo';

type PieceSet = 'living' | 'home' | 'ref16' | 'mall';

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
  /*
   * The ref-16 set (`docs/refs/benchmark/2026-12-15-times-square-level/
   * 16-apartment-interiors-four-TARGET.jpg`): cream boucle, oak slats, dark
   * cabinetry, rattan, a ring pendant. Ordered by the coordinator on
   * 15 December after the founder rejected the flat's living room.
   */
  {
    set: 'ref16',
    id: 'rm-sofa-boucle-cream',
    prompt: `a long modern low sofa with deep seat, rounded soft cushions and plump back cushions, low rounded arms, plinth base hidden, three loose scatter cushions, ${STYLE}`,
    texture:
      'cream ivory boucle fabric with a soft looped texture, two sage green and one oatmeal scatter cushions',
    polycount: 5000,
  },
  {
    set: 'ref16',
    id: 'rm-armchair-boucle',
    prompt: `a modern curved lounge armchair, rounded wraparound back, deep cushioned seat, four slim tapered dark wooden legs, ${STYLE}`,
    texture: 'warm grey beige boucle fabric with a soft looped texture, dark walnut legs',
    polycount: 3000,
  },
  {
    set: 'ref16',
    id: 'rm-coffee-table-round',
    prompt: `a modern round coffee table, thick round black top on a solid round pedestal base, low, ${STYLE}`,
    texture: 'matte black stone top, black powder-coated base',
    polycount: 1200,
  },
  {
    set: 'ref16',
    id: 'rm-kitchen-unit-dark',
    prompt: `one modern kitchen base cabinet sixty centimetres wide, a single flat handleless door, a stone worktop on top with a thin edge, recessed kick plinth, ${STYLE}`,
    texture:
      'matte charcoal black flat cabinet door with fine wood grain, warm beige stone worktop, black plinth',
    polycount: 1500,
  },
  {
    set: 'ref16',
    id: 'rm-pendant-ring',
    prompt: `a modern ceiling pendant light, two thin glowing horizontal rings of different sizes hanging on thin wires, ${STYLE}`,
    texture: 'matte black metal rings with a warm white glowing inner strip',
    polycount: 1200,
  },
  {
    set: 'ref16',
    id: 'rm-chair-rattan',
    prompt: `a modern woven rope lounge chair, round open woven backrest, thick cream seat cushion, slim black metal frame, ${STYLE}`,
    texture: 'black metal frame, cream rope weave, off-white linen seat cushion',
    polycount: 3000,
  },
  {
    set: 'ref16',
    id: 'rm-dining-chair-leather',
    prompt: `a modern armless dining side chair, narrow upholstered seat, curved low backrest, four slim black metal legs, ${STYLE}`,
    texture: 'caramel tan leather seat and back, matte black metal legs',
    polycount: 2000,
  },
  {
    set: 'ref16',
    id: 'rm-bed-upholstered-grey',
    prompt: `a modern low double bed, wide upholstered headboard with soft horizontal padded panels, low upholstered base, made with a white duvet, a pale grey cushion and a sage green runner across the foot, ${STYLE}`,
    texture:
      'warm grey linen upholstery, crisp white cotton duvet and pillows, sage green knit runner',
    polycount: 4000,
  },
  /*
   * The mall's retail fixtures, ordered by the coordinator on 15 December:
   * no CC0 library has a supermarket gondola, a wall bay, a checkout or a
   * jewellery case at the realism of the mall (Poly Haven has wall shelves
   * and crates only; Kenney's kits are flat-colour low-poly, which fails
   * `docs/design/VISUAL-REBOOT.md` check 2).
   */
  {
    set: 'mall',
    id: 'rm-gondola-stocked',
    prompt: `a supermarket gondola shelving unit, double sided, four shelves, about two metres long and one and a half metres tall, fully stocked with boxes, jars and bottles in ${UNBRANDED}, ${STYLE}`,
    texture: `light grey powder-coated steel shelving, warm assorted product colours, ${UNBRANDED}`,
    polycount: 3000,
  },
  {
    set: 'mall',
    id: 'rm-wall-bay-stocked',
    prompt: `a modern retail wall bay, tall back panel with five shelves of folded goods, boxes and accessories, light oak shelves on a black steel frame, ${UNBRANDED}, ${STYLE}`,
    texture: `light oak shelves, matte black steel uprights, muted assorted goods, ${UNBRANDED}`,
    polycount: 3000,
  },
  {
    set: 'mall',
    id: 'rm-checkout-counter',
    prompt: `a modern supermarket checkout counter with a black conveyor belt, a small card terminal and a flat screen till, a bagging area at the end, ${STYLE}`,
    texture:
      'warm white laminate body, black rubber belt, brushed steel trim, dark screen with nothing on it',
    polycount: 2500,
  },
  {
    set: 'mall',
    id: 'rm-shop-counter-marble',
    prompt: `a modern boutique shop service counter, a long block with a thick pale marble top and a fluted oak front, ${STYLE}`,
    texture:
      'pale warm white marble top with soft grey veining, fluted light oak front, black plinth',
    polycount: 1500,
  },
  {
    set: 'mall',
    id: 'rm-jewellery-case',
    prompt: `a modern jewellery display case, a glass box on a slim pale stone plinth, small rings and necklaces on dark velvet stands inside, ${STYLE}`,
    texture: 'clear glass, pale travertine plinth, dark navy velvet, small gold and silver pieces',
    polycount: 2000,
  },
  {
    set: 'mall',
    id: 'rm-clothing-rail',
    prompt: `a modern shop clothing rail, a slim black steel frame on a low oak base, hung with a row of shirts and jackets on wooden hangers, ${STYLE}`,
    texture:
      'matte black steel, light oak base, garments in cream, sage, navy, camel and charcoal fabric',
    polycount: 3000,
  },
  {
    set: 'mall',
    id: 'rm-produce-stand',
    prompt: `a supermarket fresh produce stand, three tiers of angled wooden crates full of apples, oranges, lemons, peppers and greens, ${STYLE}`,
    texture: 'weathered light wooden crates, glossy fresh fruit and vegetables in natural colours',
    polycount: 3000,
  },
  {
    set: 'mall',
    id: 'rm-chiller-open',
    prompt: `a supermarket open-front refrigerated display case, tall, four lit shelves of milk bottles, juice cartons and yoghurt pots in ${UNBRANDED}, ${STYLE}`,
    texture: `black steel body, bright white lit interior, cool white and pastel packaging, ${UNBRANDED}`,
    polycount: 2500,
  },
  /* The last of the ref-16 set: the sink and the washer the coordinator
     ordered replaced on 15 December. Both are sim devices, so they keep
     their objects and only their look changes. */
  {
    set: 'ref16',
    id: 'rm-sink-unit-dark',
    prompt: `one modern kitchen sink base cabinet sixty centimetres wide, a stone worktop with an inset square steel sink basin and a tall black arched mixer tap, a single flat handleless door, recessed kick plinth, ${STYLE}`,
    texture:
      'matte charcoal black flat cabinet door with fine wood grain, warm beige stone worktop, brushed steel basin, matte black tap',
    polycount: 2000,
  },
  {
    set: 'ref16',
    id: 'rm-washer-graphite',
    prompt: `a compact modern front loading washing machine, square body, round glass door with a dark rim, small control panel strip along the top with one dial, ${STYLE}`,
    texture: 'matte graphite grey body, smoked dark glass door, black dial, no text and no logo',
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
  if (name === 'living' || name === 'home' || name === 'ref16' || name === 'mall') return name;
  console.error('Name the set: --set living, home, ref16 or mall.');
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
  if (toSpend > SET_CAP[set] || spent + toSpend > CREDIT_BUDGET) {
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
