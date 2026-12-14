/**
 * Fold the inbox into the register.
 *
 *   pnpm assets:ingest                       every batch in assets/gallery/inbox/
 *   pnpm assets:ingest path/to/batch.json    one more file, same shape
 *   pnpm assets:ingest --refresh <id>        rewrite one candidate's facts from its batch
 *   pnpm assets:ingest --refresh-all
 *   pnpm assets:ingest --check               report, write nothing
 *
 * Research lanes never edit `register.json`. Lane 33 writes
 * `assets/gallery/inbox/lane33-batch-NN.json`; Lane 30 may write
 * `docs/design/vehicle-shortlist.json`, which is read too when it exists.
 * The shape is `inboxBatchSchema` in `packages/shared/src/assetRegister.ts`,
 * described in `assets/gallery/README.md`.
 *
 * Exit code 1 when a batch does not parse or the result would break the
 * register's rules. A refused duplicate is reported and is not an error.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import {
  checkRegister,
  inboxBatchSchema,
  type AssetEntry,
} from '../../packages/shared/src/assetRegister.ts';
import { foldBatch } from './fold.ts';
import {
  INBOX_DIR,
  readRegister,
  repoFile,
  repoFileExists,
  today,
  writeRegister,
} from './register-file.ts';

const VEHICLE_SHORTLIST = 'docs/design/vehicle-shortlist.json';

function batchFiles(extra: readonly string[]): string[] {
  const inbox = existsSync(repoFile(INBOX_DIR))
    ? readdirSync(repoFile(INBOX_DIR))
        .filter((name) => name.endsWith('.json'))
        .sort()
        .map((name) => `${INBOX_DIR}/${name}`)
    : [];
  const shortlist = repoFileExists(VEHICLE_SHORTLIST) ? [VEHICLE_SHORTLIST] : [];
  return [...new Set([...inbox, ...shortlist, ...extra])];
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const refreshAll = args.includes('--refresh-all');
  const refreshIds = new Set<string>();
  const extra: string[] = [];
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === undefined) continue;
    if (arg === '--refresh') {
      const id = args[i + 1];
      if (id === undefined) throw new Error('--refresh needs an id');
      refreshIds.add(id);
      i += 1;
    } else if (!arg.startsWith('--')) {
      extra.push(arg);
    }
  }

  let assets: AssetEntry[] = [...readRegister().assets];
  let failed = false;
  const files = batchFiles(extra);
  if (files.length === 0) console.log(`No batches in ${INBOX_DIR}/.`);

  for (const file of files) {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(repoFile(file), 'utf8'));
    } catch (error) {
      console.error(`${file}: not JSON (${error instanceof Error ? error.message : 'unreadable'})`);
      failed = true;
      continue;
    }
    const batch = inboxBatchSchema.safeParse(raw);
    if (!batch.success) {
      failed = true;
      console.error(`${file}: does not match the inbox shape`);
      for (const issue of batch.error.issues) {
        console.error(`  ${issue.path.join('.')}: ${issue.message}`);
      }
      continue;
    }
    const result = foldBatch(assets, batch.data, {
      on: today(),
      fileExists: repoFileExists,
      refresh: refreshAll ? 'all' : refreshIds,
    });
    assets = result.assets;
    console.log(
      `${file}: ${String(result.added.length)} added, ${String(result.refreshed.length)} refreshed, ${String(result.unchanged.length)} unchanged, ${String(result.refused.length)} refused`,
    );
    for (const id of result.added) console.log(`  + ${id}`);
    for (const id of result.refreshed) console.log(`  ~ ${id}`);
    for (const refusal of result.refused) console.log(`  refused ${refusal.id}: ${refusal.reason}`);
  }

  const problems = checkRegister({ version: 1, assets }, repoFileExists);
  if (problems.length > 0) {
    console.error('The register would break its rules; nothing written:');
    for (const problem of problems) console.error(`  ${problem}`);
    process.exit(1);
  }
  if (!check) await writeRegister(assets);
  console.log(
    `${String(assets.length)} candidates in the register${check ? ' (check only)' : ''}.`,
  );
  if (failed) process.exit(1);
}

await main();
