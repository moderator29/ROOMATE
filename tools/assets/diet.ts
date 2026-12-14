/**
 * Bring every candidate's pictures inside the preview policy.
 *
 *   pnpm assets:diet            re-encode, prune and rewrite
 *   pnpm assets:diet --check    list what breaks the policy, exit 1 if anything does
 *
 * The policy (`previewPolicy` in `packages/shared/src/assetRegister.ts`):
 *
 * - Shortlisted or decided: up to five pictures (four views and a close
 *   view), `.webp`, 800 px, 90 kB for the set.
 * - Discovered only: one three-quarter view, `.webp`, 480 px, 15 kB.
 *
 * For each candidate this keeps the pictures the policy allows, re-encodes
 * them only if they are over it, deletes every other picture in the
 * candidate's folder, and rewrites the paths in the register and in the
 * inbox batches. Licence notes, facts and the cache of models are not
 * touched. It is safe to run twice: a candidate already inside the policy is
 * left byte for byte as it is.
 */

import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import {
  candidateFolder,
  previewPolicy,
  type AssetEntry,
} from '../../packages/shared/src/assetRegister.ts';
import { encodeToBudget, longestSide } from './picture-budget.ts';
import { INBOX_DIR, readRegister, repoFile, writeJson, writeRegister } from './register-file.ts';

const PICTURE = /\.(jpe?g|png|webp)$/i;

function picturesIn(dir: string): string[] {
  if (!existsSync(repoFile(dir))) return [];
  return readdirSync(repoFile(dir)).flatMap((name) => {
    const path = `${dir}/${name}`;
    if (statSync(repoFile(path)).isDirectory()) return picturesIn(path);
    return PICTURE.test(name) ? [path] : [];
  });
}

/** The one picture a Discovered candidate keeps: its three-quarter view if it has one. */
function recognisable(previews: readonly string[]): string[] {
  const best =
    previews.find((path) => /three-quarter/.test(path)) ??
    previews.find((path) => /angle-1\./.test(path)) ??
    previews[0];
  return best === undefined ? [] : [best];
}

interface Plan {
  readonly entry: AssetEntry;
  readonly keep: readonly string[];
  readonly drop: readonly string[];
  readonly reencode: boolean;
  readonly reasons: readonly string[];
}

async function planFor(entry: AssetEntry): Promise<Plan> {
  const policy = previewPolicy(entry.status);
  const present = entry.previews.filter((path) => existsSync(repoFile(path)));
  const keep =
    policy.maxPictures === 1 ? recognisable(present) : present.slice(0, policy.maxPictures);
  const drop = picturesIn(candidateFolder(entry.id)).filter((path) => !keep.includes(path));
  const reasons: string[] = [];
  if (present.length > keep.length) {
    reasons.push(`${String(present.length)} pictures, the policy keeps ${String(keep.length)}`);
  }
  if (drop.length > present.length - keep.length)
    reasons.push('pictures the register does not list');
  let bytes = 0;
  let oversize = false;
  let foreign = false;
  for (const path of keep) {
    const picture = readFileSync(repoFile(path));
    bytes += picture.byteLength;
    if (!path.toLowerCase().endsWith('.webp')) foreign = true;
    else if ((await longestSide(picture)) > policy.maxSide) oversize = true;
  }
  if (foreign) reasons.push('not .webp');
  if (oversize) reasons.push(`wider than ${String(policy.maxSide)} px`);
  if (bytes > policy.maxBytes) {
    reasons.push(
      `${String(Math.round(bytes / 1000))} kB, over ${String(policy.maxBytes / 1000)} kB`,
    );
  }
  return { entry, keep, drop, reencode: foreign || oversize || bytes > policy.maxBytes, reasons };
}

async function apply(plan: Plan): Promise<string[]> {
  const policy = previewPolicy(plan.entry.status);
  const targets = plan.keep.map((path) => path.replace(PICTURE, '.webp'));
  if (plan.reencode) {
    const sources = plan.keep.map((path) => readFileSync(repoFile(path)));
    // Everything is encoded before anything is written: a picture that will
    // not decode stops this candidate with its files as they were.
    const encoded = await encodeToBudget(sources, policy.maxSide, policy.maxBytes);
    for (const [index, target] of targets.entries()) {
      const picture = encoded[index];
      const from = plan.keep[index];
      if (picture === undefined || from === undefined) continue;
      if (from !== target) rmSync(repoFile(from));
      writeFileSync(repoFile(target), picture);
    }
  }
  for (const path of plan.drop) {
    if (!targets.includes(path)) rmSync(repoFile(path), { force: true });
  }
  return targets;
}

async function main(): Promise<void> {
  const check = process.argv.includes('--check');
  const register = readRegister();
  const plans: Plan[] = [];
  for (const entry of register.assets) plans.push(await planFor(entry));
  const broken = plans.filter((plan) => plan.reasons.length > 0);
  if (broken.length === 0) {
    console.log('Every candidate is inside the preview policy.');
    return;
  }
  if (check) {
    for (const plan of broken) console.error(`${plan.entry.id}: ${plan.reasons.join('; ')}`);
    console.error(
      `${String(broken.length)} candidates break the preview policy. Run pnpm assets:diet.`,
    );
    process.exit(1);
  }

  const previews = new Map<string, string[]>();
  let failed = 0;
  for (const plan of broken) {
    try {
      previews.set(plan.entry.id, await apply(plan));
    } catch (error) {
      failed += 1;
      console.error(`${plan.entry.id}: ${error instanceof Error ? error.message : 'failed'}`);
    }
  }
  await writeRegister(
    register.assets.map((asset) => {
      const kept = previews.get(asset.id);
      return kept === undefined ? asset : { ...asset, previews: kept };
    }),
  );
  // The batches name the same pictures; keep them pointing at files that exist.
  for (const name of readdirSync(repoFile(INBOX_DIR)).filter((file) => file.endsWith('.json'))) {
    const path = `${INBOX_DIR}/${name}`;
    const batch = JSON.parse(readFileSync(repoFile(path), 'utf8')) as {
      assets?: { id?: string; previews?: string[] }[];
    };
    let changed = false;
    for (const candidate of batch.assets ?? []) {
      const kept = candidate.id === undefined ? undefined : previews.get(candidate.id);
      if (kept !== undefined) {
        candidate.previews = kept;
        changed = true;
      }
    }
    if (changed) await writeJson(path, batch);
  }
  console.log(
    `${String(previews.size)} candidates brought inside the policy, ${String(failed)} failed.`,
  );
  if (failed > 0) process.exit(1);
}

await main();
