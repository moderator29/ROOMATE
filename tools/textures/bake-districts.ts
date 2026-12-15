/**
 * Bakes the districts' CC0 surface sets (DISTRICTS, `docs/design/DISTRICTS-LEVEL.md`).
 *
 * Usage: `NODE_USE_ENV_PROXY=1 pnpm textures:districts [set ...]`
 *
 * Each set is fetched from Poly Haven's public API at 1K (every file checked
 * against the md5 the API gives) and written to
 * `apps/client/public/assets/districts/textures/<set>/` as three WebP maps:
 *
 * - `color.webp`: the albedo, sRGB.
 * - `normal.webp`: the OpenGL normal map.
 * - `orm.webp`: ambient occlusion in red, roughness in green, metalness in
 *   blue (zero), the packing three reads for `aoMap`, `roughnessMap` and
 *   `metalnessMap` from one texture.
 *
 * Only sets the main coordinator has approved in the Asset Gallery are listed
 * here. Every one is CC0 (https://polyhaven.com/license) and logged in
 * `ASSETS.csv`. The files are loaded only when a district is visited.
 */

import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { DISTRICT_SURFACES } from '../../packages/content/src/districts/surfaces.ts';

const USER_AGENT = 'roomate-asset-research/1.0';
const SIZE = 1024;
const OUT = 'apps/client/public/assets/districts/textures';

type FileEntry = { url: string; md5: string; size: number };
type FilesResponse = Record<string, Record<string, Record<string, FileEntry>> | undefined>;

async function fetchChecked(entry: FileEntry): Promise<Buffer> {
  const response = await fetch(entry.url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`${entry.url}: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (createHash('md5').update(bytes).digest('hex') !== entry.md5) {
    throw new Error(`${entry.url}: md5 mismatch`);
  }
  return bytes;
}

async function map(files: FilesResponse, keys: readonly string[]): Promise<Buffer | null> {
  for (const key of keys) {
    const entry = files[key]?.['1k']?.['jpg'];
    if (entry !== undefined) return fetchChecked(entry);
  }
  return null;
}

async function grey(bytes: Buffer | null, fallback: number): Promise<Buffer> {
  if (bytes === null) return Buffer.alloc(SIZE * SIZE, fallback);
  return sharp(bytes).resize(SIZE, SIZE).greyscale().raw().toBuffer();
}

async function bake(id: string, slug: string): Promise<void> {
  const response = await fetch(`https://api.polyhaven.com/files/${slug}`, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!response.ok) throw new Error(`files/${slug}: HTTP ${response.status}`);
  const files = (await response.json()) as FilesResponse;
  const colour = await map(files, ['Diffuse', 'diffuse']);
  const normal = await map(files, ['nor_gl']);
  if (colour === null || normal === null) throw new Error(`${slug}: no colour or normal map`);
  const ao = await grey(await map(files, ['AO', 'ao']), 255);
  const rough = await grey(await map(files, ['Rough', 'rough', 'arm']), 200);

  const orm = Buffer.alloc(SIZE * SIZE * 3);
  for (let i = 0; i < SIZE * SIZE; i++) {
    orm[i * 3] = ao[i] ?? 255;
    orm[i * 3 + 1] = rough[i] ?? 200;
    orm[i * 3 + 2] = 0;
  }
  const dir = join(OUT, id);
  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, 'color.webp'),
    await sharp(colour).resize(SIZE, SIZE).webp({ quality: 80 }).toBuffer(),
  );
  await writeFile(
    join(dir, 'normal.webp'),
    await sharp(normal).resize(SIZE, SIZE).webp({ quality: 78 }).toBuffer(),
  );
  await writeFile(
    join(dir, 'orm.webp'),
    await sharp(orm, { raw: { width: SIZE, height: SIZE, channels: 3 } })
      .webp({ quality: 72 })
      .toBuffer(),
  );
  process.stdout.write(`${id}: ${slug}\n`);
}

async function main(): Promise<void> {
  const only = new Set(process.argv.slice(2));
  for (const [id, surface] of Object.entries(DISTRICT_SURFACES)) {
    if (only.size > 0 && !only.has(id)) continue;
    await bake(id, surface.slug);
  }
}

await main();
