/**
 * Hand an approved candidate to the intake, then write down what happened.
 *
 *   pnpm assets:intake <id> [--dest <folder under apps/client/public/assets>] [--dry-run]
 *
 * This is the gallery's side of the intake, and it does three things only:
 *
 * 1. **The gate.** It refuses unless the register says the candidate is
 *    Approved (or Assigned, which is the same approval one step on), the
 *    approval names the main coordinator, and the candidate file is in the
 *    repository. Nothing unapproved reaches `apps/client/public/`.
 * 2. **The hand-over.** It runs Lane 23's intake script, which owns the real
 *    work: validation, simplification, LODs, KTX2 and meshopt. Lane 23 owns
 *    that script and its budgets; this file does not optimise anything.
 * 3. **The bookkeeping.** After a successful run it logs each written file
 *    in `ASSETS.csv`, adds the credit to `CREDITS.md`, and records the
 *    production paths on the register entry.
 *
 * The contract with Lane 23's script is in `assets/gallery/README.md`:
 *
 *   tsx <script> --in <candidate> --out-dir <folder> --id <id> --json
 *
 * exits 0 on success and prints, as its last line of stdout, one JSON object
 * `{ "files": [{ "file": "<repo path>", "notes": "<what it is>" }] }`.
 * A non-zero exit means the asset failed validation or a budget; this
 * wrapper then writes nothing, and the candidate goes back for a decision.
 */

import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { STATUS_LABELS, checkEntry } from '../../packages/shared/src/assetRegister.ts';
import { appendAssetsCsv, appendCredit, assetsCsvRow, type IntakeOutput } from './bookkeeping.ts';
import { intakeRefusal } from './intake-gate.ts';
import {
  readRegister,
  repoFile,
  repoFileExists,
  today,
  writeRegister,
  REPO,
} from './register-file.ts';

/**
 * Where Lane 23's intake script is looked for, first match wins.
 * `ROOMATE_INTAKE_SCRIPT` overrides the list while the two lanes are being joined.
 */
const INTAKE_SCRIPTS = ['tools/assets/intake-optimise.ts', 'tools/perf/intake.ts'] as const;
const PRODUCTION_ROOT = 'apps/client/public/assets';

interface IntakeResult {
  readonly files: readonly IntakeOutput[];
}

/** Reads the script's last line of output against the contract. */
function parseResult(line: string): IntakeResult | null {
  let data: unknown;
  try {
    data = JSON.parse(line);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null || !('files' in data)) return null;
  const { files } = data;
  if (!Array.isArray(files) || files.length === 0) return null;
  const outputs: IntakeOutput[] = [];
  for (const item of files as unknown[]) {
    if (typeof item !== 'object' || item === null) return null;
    const file: unknown = 'file' in item ? item.file : undefined;
    const notes: unknown = 'notes' in item ? item.notes : '';
    if (typeof file !== 'string' || file === '' || typeof notes !== 'string') return null;
    outputs.push({ file, notes });
  }
  return { files: outputs };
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
  if (id === undefined || id.startsWith('--')) {
    fail('Usage: pnpm assets:intake <id> [--dest <folder>] [--dry-run]', 2);
  }
  const dryRun = args.includes('--dry-run');
  const register = readRegister();
  const entry = register.assets.find((asset) => asset.id === id);
  if (entry === undefined) fail(`No candidate with the id "${id}" in the register.`);

  const refusal = intakeRefusal(entry, repoFileExists);
  if (refusal !== null) fail(`Refused: ${refusal}`);
  const problems = checkEntry(entry);
  if (problems.length > 0)
    fail(`Refused: the register entry breaks its rules.\n${problems.join('\n')}`);
  const candidate = entry.candidateFile;
  if (candidate === null) fail('Refused: no candidate file.');

  const destination = flag(args, '--dest') ?? `${PRODUCTION_ROOT}/gallery/${entry.id}`;
  if (!destination.startsWith(`${PRODUCTION_ROOT}/`) || destination.includes('..')) {
    fail(`--dest must be a folder under ${PRODUCTION_ROOT}/.`);
  }

  const named = process.env['ROOMATE_INTAKE_SCRIPT'];
  const script =
    named !== undefined && named !== ''
      ? named
      : INTAKE_SCRIPTS.find((path) => repoFileExists(path));
  console.log(
    `${entry.id}: ${STATUS_LABELS[entry.status]}, approved by ${String(entry.decision.approvedBy)} on ${String(entry.decision.approvedOn)}.`,
  );
  if (script === undefined) {
    fail(
      `The gate passed, but Lane 23's intake script is not in this checkout (looked for ${INTAKE_SCRIPTS.join(', ')}). Nothing was written.`,
      3,
    );
  }
  if (dryRun) {
    console.log(`Dry run: would run ${script} on ${candidate} into ${destination}/.`);
    return;
  }

  const run = spawnSync(
    'pnpm',
    [
      'exec',
      'tsx',
      script,
      '--in',
      candidate,
      '--out-dir',
      destination,
      '--id',
      entry.id,
      '--json',
    ],
    { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
  );
  if (run.status !== 0) {
    fail(
      `The intake failed (exit ${String(run.status)}). Nothing was logged. Send it back with:\n  pnpm assets:status ${entry.id} needs-improvement --by <lane> --why "<what failed>"`,
    );
  }
  const lastLine = run.stdout.trim().split('\n').pop() ?? '';
  const parsed = parseResult(lastLine);
  if (parsed === null) {
    fail(
      'The intake script did not end with the JSON result the contract asks for. Nothing was logged.',
    );
  }
  const missing = parsed.files.filter(
    (output) => !output.file.startsWith(`${PRODUCTION_ROOT}/`) || !repoFileExists(output.file),
  );
  if (missing.length > 0) {
    fail(
      `The intake reported files that are not under ${PRODUCTION_ROOT}/: ${missing.map((m) => m.file).join(', ')}`,
    );
  }

  const date = today();
  const rows = parsed.files.map((output) => assetsCsvRow(entry, output, script, date));
  writeFileSync(
    repoFile('ASSETS.csv'),
    appendAssetsCsv(readFileSync(repoFile('ASSETS.csv'), 'utf8'), rows),
  );
  writeFileSync(
    repoFile('CREDITS.md'),
    appendCredit(readFileSync(repoFile('CREDITS.md'), 'utf8'), entry),
  );
  const productionFiles = [
    ...new Set([...entry.productionFiles, ...parsed.files.map((o) => o.file)]),
  ];
  await writeRegister(
    register.assets.map((asset) => (asset.id === entry.id ? { ...asset, productionFiles } : asset)),
  );
  for (const output of parsed.files) console.log(`  wrote ${output.file}  (${output.notes})`);
  console.log('Logged in ASSETS.csv and CREDITS.md; production paths recorded in the register.');
  console.log(
    `When it is in the game: pnpm assets:status ${entry.id} integrated --by <lane> --why "<where>"`,
  );
}

await main();
