/**
 * Download one Poly Haven model through the public API (the way Poly Haven
 * asks tools to: https://polyhaven.com/llms.txt), check every file against
 * the md5 the API gives, and leave a plain .gltf folder ready for
 * pack-candidate.ts.
 *
 *   NODE_USE_ENV_PROXY=1 pnpm tsx tools/assets/fetch-polyhaven.ts <slug> <out-dir> [resolution]
 *
 * Nothing here needs a key or an account. Every Poly Haven asset is CC0
 * (https://polyhaven.com/license).
 */

import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const USER_AGENT = 'roomate-asset-research/1.0';

type FileEntry = { url: string; md5: string; size: number };
type GltfEntry = FileEntry & { include?: Record<string, FileEntry> };
type FilesResponse = { gltf?: Record<string, { gltf?: GltfEntry }> };

async function download(entry: FileEntry, target: string): Promise<void> {
  const response = await fetch(entry.url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`${entry.url}: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const md5 = createHash('md5').update(bytes).digest('hex');
  if (md5 !== entry.md5) throw new Error(`${entry.url}: md5 ${md5}, expected ${entry.md5}`);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, bytes);
}

async function main(): Promise<void> {
  const [slug, outDir, resolution = '1k'] = process.argv.slice(2);
  if (slug === undefined || outDir === undefined) {
    console.error('Usage: tsx tools/assets/fetch-polyhaven.ts <slug> <out-dir> [1k|2k|4k]');
    process.exit(1);
  }
  const response = await fetch(`https://api.polyhaven.com/files/${slug}`, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!response.ok) throw new Error(`files/${slug}: HTTP ${response.status}`);
  const files = (await response.json()) as FilesResponse;
  const gltf = files.gltf?.[resolution]?.gltf;
  if (gltf === undefined) throw new Error(`${slug}: no glTF at ${resolution}`);

  let total = gltf.size;
  await download(gltf, join(outDir, `${slug}.gltf`));
  for (const [path, entry] of Object.entries(gltf.include ?? {})) {
    // The API's own relative paths; refuse anything that would leave the folder.
    if (path.startsWith('/') || path.split('/').includes('..')) {
      throw new Error(`${slug}: unsafe path ${path}`);
    }
    await download(entry, join(outDir, path));
    total += entry.size;
  }
  console.log(`${slug}: ${(total / 1_048_576).toFixed(2)} MB at ${resolution} into ${outDir}`);
}

await main();
