/**
 * Refill the local cache of candidate files.
 *
 *   pnpm assets:fetch <id> [<id> …]     one or more candidates
 *   pnpm assets:fetch --all             every candidate that can be fetched
 *   pnpm assets:fetch --missing         only those whose file is not in the cache
 *
 * Candidate models are not kept in git: the repository holds each one's
 * licence note, its measured facts and its preview pictures, and the file
 * itself (`assets/gallery/candidates/<id>/<id>.glb`, gitignored) is fetched
 * again from the source page the register records.
 *
 * Only sources that hand files to anyone are fetched: Poly Haven's public
 * API and public GitHub repositories. Nothing here logs in, and a candidate
 * whose source needs an account or costs money is refused, not attempted.
 * Every download goes into its own empty temporary folder and is repacked
 * with Lane 33's tools; nothing downloaded is ever run.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { AssetEntry } from '../../packages/shared/src/assetRegister.ts';
import { REPO, readRegister, repoFile, repoFileExists } from './register-file.ts';

const USER_AGENT = 'roomate-asset-research/1.0';

type Recipe = 'polyhaven-model' | 'polyhaven-material' | 'github-gltf';

export type FetchPlan =
  | { readonly recipe: Recipe }
  | { readonly recipe: null; readonly refused: string };

const refused = (reason: string): FetchPlan => ({ recipe: null, refused: reason });

/** How a candidate is fetched, or why it is not. */
export function recipeFor(asset: AssetEntry): FetchPlan {
  if (asset.candidateFile === null) return refused('the register records no candidate file for it');
  if (asset.source.paid) return refused('it is paid; nothing is bought');
  if (asset.source.needsAccount) {
    return refused('its download needs an account; no account is used');
  }
  let url: URL;
  try {
    url = new URL(asset.source.url);
  } catch {
    return refused('its source link does not parse');
  }
  if (url.hostname === 'polyhaven.com' && url.pathname.startsWith('/a/')) {
    return { recipe: asset.id.startsWith('ph-mat-') ? 'polyhaven-material' : 'polyhaven-model' };
  }
  if (url.hostname === 'github.com' && /\/blob\/.+\.(gltf|glb)$/.test(url.pathname)) {
    return { recipe: 'github-gltf' };
  }
  return refused(`${url.hostname} is not a source this tool fetches`);
}

function run(script: string, args: readonly string[]): void {
  const result = spawnSync('pnpm', ['exec', 'tsx', script, ...args], {
    cwd: REPO,
    stdio: ['ignore', 'ignore', 'inherit'],
    env: { ...process.env, NODE_USE_ENV_PROXY: '1' },
  });
  if (result.status !== 0) throw new Error(`${script} failed (exit ${String(result.status)})`);
}

async function download(url: string, target: string): Promise<Buffer> {
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`${url}: HTTP ${String(response.status)}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, bytes);
  return bytes;
}

/** A .gltf on GitHub, with the buffers and images it points at, into one folder. */
async function fetchGithubGltf(pageUrl: string, into: string): Promise<string> {
  const raw = pageUrl
    .replace('https://github.com/', 'https://raw.githubusercontent.com/')
    .replace('/blob/', '/');
  const name = decodeURIComponent(raw.slice(raw.lastIndexOf('/') + 1));
  const base = raw.slice(0, raw.lastIndexOf('/') + 1);
  const main = await download(raw, join(into, name));
  if (!name.toLowerCase().endsWith('.gltf')) return join(into, name);
  const gltf = JSON.parse(main.toString('utf8')) as {
    buffers?: { uri?: string }[];
    images?: { uri?: string }[];
  };
  for (const item of [...(gltf.buffers ?? []), ...(gltf.images ?? [])]) {
    const uri = item.uri;
    if (uri === undefined || uri.startsWith('data:')) continue;
    if (uri.startsWith('/') || uri.split('/').includes('..') || /^[a-z]+:/i.test(uri)) {
      throw new Error(`unsafe path in the glTF: ${uri}`);
    }
    await download(`${base}${uri}`, join(into, decodeURIComponent(uri)));
  }
  return join(into, name);
}

async function fetchOne(asset: AssetEntry, recipe: Recipe): Promise<string> {
  const slug = new URL(asset.source.url).pathname.split('/').filter(Boolean).pop() ?? '';
  const factsPath = repoFile(`assets/gallery/candidates/${asset.id}/facts.json`);
  // The committed facts are the record; the pack tools rewrite the file, so it is put back.
  const recorded = existsSync(factsPath) ? readFileSync(factsPath, 'utf8') : null;
  const temp = mkdtempSync(join(tmpdir(), `roomate-fetch-${asset.id}-`));
  try {
    if (recipe === 'polyhaven-material') {
      run('tools/assets/pack-polyhaven-material.ts', [slug, asset.id]);
    } else if (recipe === 'polyhaven-model') {
      run('tools/assets/fetch-polyhaven.ts', [slug, temp]);
      run('tools/assets/pack-candidate.ts', [join(temp, `${slug}.gltf`), asset.id]);
    } else {
      const source = await fetchGithubGltf(asset.source.url, temp);
      run('tools/assets/pack-candidate.ts', [source, asset.id]);
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  const fresh = JSON.parse(readFileSync(factsPath, 'utf8')) as { triangles?: number };
  if (recorded === null) return 'fetched; facts.json written for the first time';
  writeFileSync(factsPath, recorded);
  const before = (JSON.parse(recorded) as { triangles?: number }).triangles;
  return before === fresh.triangles
    ? 'fetched; matches the recorded triangle count'
    : `fetched, but the source has changed: ${String(fresh.triangles)} triangles now, ${String(before)} recorded`;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const all = args.includes('--all');
  const missing = args.includes('--missing');
  const ids = args.filter((arg) => !arg.startsWith('--'));
  if (!all && !missing && ids.length === 0) {
    console.error('Usage: pnpm assets:fetch <id> [<id> …] | --all | --missing');
    process.exit(2);
  }
  const register = readRegister().assets;
  const unknown = ids.filter((id) => !register.some((asset) => asset.id === id));
  if (unknown.length > 0) {
    console.error(`Not in the register: ${unknown.join(', ')}`);
    process.exit(2);
  }
  const wanted = register.filter((asset) => {
    if (ids.length > 0) return ids.includes(asset.id);
    if (asset.candidateFile === null) return false;
    return all || !repoFileExists(asset.candidateFile);
  });

  let failed = 0;
  let fetched = 0;
  for (const asset of wanted) {
    const plan = recipeFor(asset);
    if (plan.recipe === null) {
      console.log(`${asset.id}: not fetched, ${plan.refused}`);
      if (ids.length > 0) failed += 1;
      continue;
    }
    const { recipe } = plan;
    try {
      console.log(`${asset.id}: ${await fetchOne(asset, recipe)}`);
      fetched += 1;
    } catch (error) {
      failed += 1;
      console.error(`${asset.id}: failed, ${error instanceof Error ? error.message : 'unknown'}`);
    }
  }
  console.log(`${String(fetched)} fetched, ${String(failed)} failed, of ${String(wanted.length)}.`);
  if (failed > 0) process.exit(1);
}

if (process.argv[1]?.endsWith('fetch.ts') === true) await main();
