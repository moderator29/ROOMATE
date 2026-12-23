/**
 * The asset intake: one command every imported model goes through (R-28).
 *
 *   pnpm asset:intake <source.glb|.gltf> --kind <kind> --name <id> --out <dir> \
 *     --licence <SPDX> --source-url <download page> --author <name> \
 *     [--title <text>] [--credit <text>] [--hero] [--levels lod1,lod2] [--no-clips]
 *     [--colour etc1s|uastc] [--no-ktx2] [--dry-run] [--no-log]
 *
 * It cleans the model, simplifies each level to its kind's triangle budget
 * (`packages/content/src/perf/assetBudgets.ts`), merges what can be drawn
 * together, resizes and compresses textures to KTX2, compresses geometry
 * with meshopt, and writes `<name>.glb` (LOD0), `<name>.lod1.glb`,
 * `<name>.lod2.glb` (and `<name>.hero.glb` for a vehicle with `--hero`)
 * plus `<name>.intake.json`. Each file gets its `ASSETS.csv` row; a CC-BY
 * model gets its `CREDITS.md` line. Nothing is written when the licence is
 * refused or any level misses its budget. The whole interface:
 * `docs/design/ASSET-INTAKE.md`.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ASSET_BUDGETS,
  isAssetKind,
  type AssetKind,
  type AssetLevel,
} from '../../../packages/content/src/perf/assetBudgets.ts';
import { cloneDocument } from '@gltf-transform/functions';
import { parseArgs } from './args.ts';
import { checkProvenance, withCredit, withRows, type AssetRow, type Provenance } from './ledger.ts';
import {
  clean,
  compress,
  createIO,
  judgeLevel,
  measure,
  merge,
  resizeTextures,
  simplifyTo,
  toKtx2,
  type LevelResult,
} from './pipeline.ts';
import { brokenVertices, mendNormals } from './vertices.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

const SUFFIX: Readonly<Record<AssetLevel, string>> = {
  hero: '.hero.glb',
  lod0: '.glb',
  lod1: '.lod1.glb',
  lod2: '.lod2.glb',
};

const TOOL =
  'tools/perf/intake (gltf-transform: dedup, weld, meshopt simplify, join; KTX2 Basis; meshopt)';

export interface IntakeReport {
  readonly name: string;
  readonly kind: AssetKind;
  readonly source: string;
  readonly provenance: Provenance;
  readonly sourceTriangles: number;
  readonly levels: readonly (LevelResult & { readonly file: string })[];
  readonly totalBytes: number;
  readonly downloadBudget: number;
  readonly pass: boolean;
  readonly date: string;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const source = args.positional[0];
  const kind = args.values.get('kind') ?? '';
  const name = args.values.get('name') ?? '';
  const out = args.values.get('out') ?? '';
  if (args.flags.has('help') || source === undefined) {
    fail(
      'Usage: pnpm asset:intake <source.glb> --kind <kind> --name <id> --out <dir> --licence <SPDX> --source-url <url> --author <name>. See docs/design/ASSET-INTAKE.md.',
    );
  }
  if (!existsSync(source)) fail(`No such file: ${source}`);
  if (!isAssetKind(kind))
    fail(`Unknown --kind "${kind}". Kinds: ${Object.keys(ASSET_BUDGETS).join(', ')}.`);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name))
    fail('--name must be lower-case letters, digits and hyphens.');
  if (out === '') fail('--out is required: the folder the files go in.');
  const outDir = resolve(out);
  if (relative(ROOT, outDir).startsWith('..')) fail('--out must be inside the repository.');

  const provenanceCheck = checkProvenance({
    licence: args.values.get('licence'),
    sourceUrl: args.values.get('source-url'),
    author: args.values.get('author'),
    title: args.values.get('title') ?? name,
    credit: args.values.get('credit'),
  });
  if (!provenanceCheck.ok) fail(`Refused: ${provenanceCheck.reason}`);
  const { provenance } = provenanceCheck;

  const budget = ASSET_BUDGETS[kind];
  const hero = args.flags.has('hero');
  if (hero && budget.levels.hero === undefined)
    fail(`--hero is for vehicles; ${kind} has no hero level.`);
  const allLevels: readonly AssetLevel[] = hero
    ? ['hero', 'lod0', 'lod1', 'lod2']
    : ['lod0', 'lod1', 'lod2'];
  /* `--levels lod1,lod2` writes only those: the far levels for a model whose LOD0 is kept as it is. */
  const asked = args.values
    .get('levels')
    ?.split(',')
    .map((level) => level.trim());
  const unknownLevel = asked?.find((level) => !allLevels.includes(level as AssetLevel));
  if (unknownLevel !== undefined)
    fail(`Unknown level "${unknownLevel}" in --levels: ${allLevels.join(', ')}.`);
  const levels: readonly AssetLevel[] = asked === undefined ? allLevels : (asked as AssetLevel[]);
  const ktx2 = !args.flags.has('no-ktx2');
  const colour = args.values.get('colour') ?? 'etc1s';
  if (colour !== 'etc1s' && colour !== 'uastc') fail('--colour is etc1s or uastc.');
  const noClips = args.flags.has('no-clips');

  const io = await createIO();
  const original = await io.read(source);
  if (noClips) {
    /* Far levels that borrow the LOD0 skeleton and mixer at run time carry no clips of their own. */
    for (const animation of original.getRoot().listAnimations()) animation.dispose();
  }
  await clean(original);
  const sourceTriangles = measure(original).triangles;

  const results: (LevelResult & { readonly file: string; readonly data: Uint8Array })[] = [];
  for (const level of levels) {
    const levelBudget = budget.levels[level];
    if (levelBudget === undefined) continue;
    const file = join(outDir, `${name}${SUFFIX[level]}`);
    const simplified = await simplifyTo(cloneDocument(original), levelBudget.triangles);
    if (simplified === null) {
      const measured = measure(original);
      results.push({
        ...judgeLevel(level, measured, levelBudget, 0),
        problem: `cannot be simplified to ${levelBudget.triangles} triangles without breaking the shape; model a lighter source`,
        pass: false,
        file,
        data: new Uint8Array(),
      });
      continue;
    }
    await merge(simplified, level);
    mendNormals(simplified);
    await resizeTextures(simplified, levelBudget.textureSize, ktx2 ? 'png' : 'webp');
    const measured = measure(simplified);
    if (ktx2) await toKtx2(simplified, colour);
    await compress(simplified);
    const data = await io.writeBinary(simplified);
    /* Read back: packing rounds, and what ships is what the file says. */
    const broken = brokenVertices(await io.readBinary(data));
    results.push({
      ...judgeLevel(level, measured, levelBudget, data.byteLength, broken),
      file,
      data,
    });
  }

  if (results.length === 0) fail('No level to write: check --levels.');
  const totalBytes = results.reduce((sum, result) => sum + result.bytes, 0);
  const pass = results.every((result) => result.pass) && totalBytes <= budget.downloadBytes;
  const report: IntakeReport = {
    name,
    kind,
    source: relative(ROOT, resolve(source)),
    provenance,
    sourceTriangles,
    levels: results.map(({ data: _data, file, ...rest }) => ({
      ...rest,
      file: relative(ROOT, file),
    })),
    totalBytes,
    downloadBudget: budget.downloadBytes,
    pass,
    date: today(),
  };

  console.log(`${name} (${kind}) from ${sourceTriangles.toLocaleString('en-GB')} triangles:`);
  for (const result of results) {
    const m = result.measured;
    console.log(
      `  ${result.level.padEnd(5)} ${result.pass ? 'pass' : 'FAIL'}  ${m.triangles.toLocaleString('en-GB')} / ${result.budget.triangles.toLocaleString('en-GB')} tris  ${m.materials} mat  ${m.textureSize} px  ${(result.bytes / 1000).toFixed(0)} KB${result.problem === null ? '' : `  (${result.problem})`}`,
    );
  }
  console.log(
    `  total ${(totalBytes / 1000).toFixed(0)} KB of ${(budget.downloadBytes / 1000).toFixed(0)} KB. ${pass ? 'PASS' : 'FAIL'}`,
  );

  if (!pass) fail('Nothing written: fix the source or the level above, then run again.');
  if (args.flags.has('dry-run')) {
    console.log('Dry run: nothing written.');
    return;
  }

  mkdirSync(outDir, { recursive: true });
  for (const result of results) writeFileSync(result.file, result.data);
  writeFileSync(join(outDir, `${name}.intake.json`), `${JSON.stringify(report, null, 2)}\n`);

  if (args.flags.has('no-log')) return;
  const rows: AssetRow[] = results.map((result) => ({
    file: relative(ROOT, result.file),
    source: provenance.sourceUrl,
    licence: provenance.licence,
    author: provenance.author,
    tool: TOOL,
    date: report.date,
    notes: `${result.level.toUpperCase()} of ${name} (${kind}) from ${basename(source)}: ${result.measured.triangles} triangles, ${result.measured.materials} materials, ${result.measured.textureSize} px ${ktx2 ? 'KTX2' : 'WebP'}, ${(result.bytes / 1_000_000).toFixed(2)} MB`,
  }));
  const csvPath = join(ROOT, 'ASSETS.csv');
  writeFileSync(csvPath, withRows(readFileSync(csvPath, 'utf8'), rows));
  if (provenance.credit !== null) {
    const creditsPath = join(ROOT, 'CREDITS.md');
    writeFileSync(creditsPath, withCredit(readFileSync(creditsPath, 'utf8'), provenance));
  }
  console.log(`Written to ${relative(ROOT, outDir)}/ and logged in ASSETS.csv.`);
}

main().catch((error: unknown) => {
  fail(error instanceof Error ? error.message : String(error));
});
