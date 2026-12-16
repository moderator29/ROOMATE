/**
 * Take an approved candidate into the game, through Lane 23's intake.
 *
 *   pnpm assets:intake <id> --kind <kind> [--out <folder>] [--hero] [--dry-run]
 *
 * The gallery's side of the intake is three steps, and none of them is
 * optimisation:
 *
 * `--no-ktx2` keeps the source's WebP textures (Poly Haven ships them at 1k),
 * which for a normal map is a fifth of its UASTC KTX2 size.
 *
 * 1. **The gate.** Refuses unless the register says the candidate is Approved
 *    (or Assigned, the same approval one step on) by the main coordinator,
 *    the licence allows commercial use, modification and serving to a
 *    browser, and the file is in the local cache. A conditional approval is
 *    refused by name.
 * 2. **The hand-over.** Runs `pnpm asset:intake` (Lane 23, contract in
 *    `docs/design/ASSET-INTAKE.md`) with the provenance taken from the
 *    register, so the licence, source page, author and credit are never typed
 *    twice. That script simplifies, writes the levels of detail, encodes
 *    KTX2 and meshopt, judges the budgets, and writes `ASSETS.csv` and
 *    `CREDITS.md` itself.
 * 3. **The register.** Reads the script's `<name>.intake.json` and records the
 *    written files as the entry's `productionFiles`.
 *
 * `--kind` is Lane 23's budget kind (prop-small, prop, furniture, tree,
 * building, vehicle-car, …). Run it through `tools/dev/heavy.sh` on the
 * shared machines.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import {
  STATUS_LABELS,
  checkEntry,
  type AssetEntry,
} from '../../packages/shared/src/assetRegister.ts';
import { intakeRefusal } from './intake-gate.ts';
import { REPO, readRegister, repoFile, repoFileExists, writeRegister } from './register-file.ts';

const INTAKE_SCRIPT = 'tools/perf/intake/intake.ts';
const PRODUCTION_ROOT = 'apps/client/public/assets';

/** The licence names lanes write, as the SPDX ids Lane 23's intake accepts. */
const SPDX: Readonly<Record<string, string>> = {
  'cc0 1.0': 'CC0-1.0',
  'cc0-1.0': 'CC0-1.0',
  cc0: 'CC0-1.0',
  'cc by 4.0': 'CC-BY-4.0',
  'cc-by-4.0': 'CC-BY-4.0',
  'cc by 3.0': 'CC-BY-3.0',
  'cc-by-3.0': 'CC-BY-3.0',
  'roomate-owned': 'ROOMATE-owned',
};

export function spdxFor(licenceName: string): string | undefined {
  return SPDX[licenceName.trim().toLowerCase()];
}

/** The arguments for Lane 23's `asset:intake`, from one register entry. */
export function intakeArguments(
  entry: AssetEntry,
  options: {
    readonly kind: string;
    readonly out: string;
    readonly hero: boolean;
    readonly dryRun: boolean;
    /** Keep the source's WebP textures: a 1k normal map in UASTC KTX2 is about a megabyte. */
    readonly noKtx2?: boolean;
  },
): string[] | string {
  if (entry.candidateFile === null) return `${entry.id} has no candidate file.`;
  const licence = spdxFor(entry.licence.name);
  if (licence === undefined) {
    return `"${entry.licence.name}" is not a licence the intake accepts (CC0 1.0, CC BY 4.0, CC BY 3.0, ROOMATE-owned).`;
  }
  if (licence.startsWith('CC-BY') && entry.licence.attribution === null) {
    return `${entry.id} is ${entry.licence.name} but the register has no credit line.`;
  }
  return [
    entry.candidateFile,
    '--kind',
    options.kind,
    '--name',
    entry.id,
    '--out',
    options.out,
    '--licence',
    licence,
    '--source-url',
    entry.source.url,
    '--author',
    entry.source.creator,
    '--title',
    entry.name,
    ...(entry.licence.attribution === null ? [] : ['--credit', entry.licence.attribution]),
    ...(options.hero ? ['--hero'] : []),
    ...(options.dryRun ? ['--dry-run'] : []),
    ...(options.noKtx2 === true ? ['--no-ktx2'] : []),
  ];
}

/** The files a finished intake wrote, from its report. */
export function writtenFiles(report: unknown): string[] | null {
  if (typeof report !== 'object' || report === null || !('levels' in report)) return null;
  const { levels } = report;
  if (!Array.isArray(levels)) return null;
  const files: string[] = [];
  for (const level of levels as unknown[]) {
    if (typeof level !== 'object' || level === null || !('file' in level)) return null;
    if (typeof level.file !== 'string') return null;
    files.push(level.file);
  }
  return files.length === 0 ? null : files;
}

function flag(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
}

function fail(message: string, code = 1): never {
  console.error(message);
  process.exit(code);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const id = args[0];
  const kind = flag(args, '--kind');
  if (id === undefined || id.startsWith('--') || kind === undefined) {
    fail(
      'Usage: pnpm assets:intake <id> --kind <kind> [--out <folder>] [--hero] [--dry-run] [--no-ktx2]',
      2,
    );
  }
  const dryRun = args.includes('--dry-run');
  const register = readRegister();
  const entry = register.assets.find((asset) => asset.id === id);
  if (entry === undefined) fail(`No candidate with the id "${id}" in the register.`);

  const refusal = intakeRefusal(entry, repoFileExists);
  if (refusal !== null) fail(`Refused: ${refusal}`);
  const problems = checkEntry(entry);
  if (problems.length > 0) {
    fail(`Refused: the register entry breaks its rules.\n${problems.join('\n')}`);
  }

  const out = flag(args, '--out') ?? `${PRODUCTION_ROOT}/gallery/${entry.id}`;
  if (!out.startsWith(`${PRODUCTION_ROOT}/`) || out.includes('..')) {
    fail(`--out must be a folder under ${PRODUCTION_ROOT}/.`);
  }
  const intakeArgs = intakeArguments(entry, {
    kind,
    out,
    hero: args.includes('--hero'),
    dryRun,
    noKtx2: args.includes('--no-ktx2'),
  });
  if (typeof intakeArgs === 'string') fail(`Refused: ${intakeArgs}`);

  console.log(
    `${entry.id}: ${STATUS_LABELS[entry.status]}, approved by ${String(entry.decision.approvedBy)} on ${String(entry.decision.approvedOn)}.`,
  );
  if (!repoFileExists(INTAKE_SCRIPT)) {
    fail(
      `The gate passed, but Lane 23's intake (${INTAKE_SCRIPT}) is not in this checkout. Nothing was written.`,
      3,
    );
  }

  const run = spawnSync('pnpm', ['exec', 'tsx', INTAKE_SCRIPT, ...intakeArgs], {
    cwd: REPO,
    stdio: 'inherit',
  });
  if (run.status !== 0) {
    fail(
      `The intake refused it (exit ${String(run.status)}); it wrote nothing. Send it back with:\n  pnpm assets:status ${entry.id} needs-improvement --by <lane> --why "<what failed>"`,
    );
  }
  if (dryRun) {
    console.log('Dry run: the register is unchanged.');
    return;
  }

  const reportPath = `${out}/${entry.id}.intake.json`;
  const files = existsSync(repoFile(reportPath))
    ? writtenFiles(JSON.parse(readFileSync(repoFile(reportPath), 'utf8')))
    : null;
  if (files === null) {
    fail(`The intake ran, but ${reportPath} is missing or not the report the contract describes.`);
  }
  const productionFiles = [...new Set([...entry.productionFiles, ...files, reportPath])].sort();
  await writeRegister(
    register.assets.map((asset) => (asset.id === entry.id ? { ...asset, productionFiles } : asset)),
  );
  for (const file of files) console.log(`  recorded ${file}`);
  console.log(
    `When it is in the game: pnpm assets:status ${entry.id} integrated --by <lane> --why "<where>"`,
  );
}

if (process.argv[1]?.endsWith('intake.ts') === true) await main();
