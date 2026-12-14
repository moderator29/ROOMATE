/**
 * Measures a model already on disk against its kind's budget, changing
 * nothing: `pnpm asset:check <file.glb> --kind <kind> [--level lod0]`.
 *
 * For a model that came in before the intake existed, for a gallery that
 * shows what an asset costs, and for a gate. Exit 1 when over budget.
 */

import { existsSync, statSync } from 'node:fs';
import {
  ASSET_BUDGETS,
  isAssetKind,
  type AssetLevel,
} from '../../../packages/content/src/perf/assetBudgets.ts';
import { parseArgs } from './args.ts';
import { createIO, judgeLevel, measure } from './pipeline.ts';

const LEVELS: readonly AssetLevel[] = ['hero', 'lod0', 'lod1', 'lod2'];

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const file = args.positional[0];
  const kind = args.values.get('kind') ?? '';
  const level = (args.values.get('level') ?? 'lod0') as AssetLevel;
  if (file === undefined || !existsSync(file))
    throw new Error('Usage: pnpm asset:check <file.glb> --kind <kind> [--level lod0].');
  if (!isAssetKind(kind))
    throw new Error(`Unknown --kind "${kind}". Kinds: ${Object.keys(ASSET_BUDGETS).join(', ')}.`);
  if (!LEVELS.includes(level)) throw new Error(`Unknown --level "${level}": ${LEVELS.join(', ')}.`);
  const budget = ASSET_BUDGETS[kind].levels[level];
  if (budget === undefined) throw new Error(`${kind} has no ${level} level.`);

  const io = await createIO();
  const document = await io.read(file);
  const result = judgeLevel(level, measure(document), budget, statSync(file).size);
  const m = result.measured;
  console.log(
    JSON.stringify({
      file,
      kind,
      level,
      pass: result.pass,
      problem: result.problem,
      triangles: m.triangles,
      budgetTriangles: budget.triangles,
      materials: m.materials,
      textures: m.textures,
      textureSize: m.textureSize,
      budgetTextureSize: budget.textureSize,
      skinned: m.skinned,
      animations: m.animations,
      bytes: result.bytes,
    }),
  );
  process.exitCode = result.pass ? 0 : 1;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
