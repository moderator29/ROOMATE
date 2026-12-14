/**
 * Fetch one Poly Haven texture set through the public API and pack it as a
 * review GLB for the Asset Gallery: a 1 m sphere standing on a slab, both
 * wearing the material at its real-world tiling, so a ground or wall surface
 * can be judged from the same four angles as a model.
 *
 *   NODE_USE_ENV_PROXY=1 pnpm tsx tools/assets/pack-polyhaven-material.ts <slug> <asset-id> [resolution]
 *
 * Output: assets/gallery/candidates/<asset-id>/<asset-id>.glb and facts.json.
 * Maps packed: base colour, OpenGL normal, and the AO/roughness/metal map.
 * Every Poly Haven asset is CC0 (https://polyhaven.com/license).
 */

import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { writeMaterialBall } from './material-ball.ts';

const USER_AGENT = 'roomate-asset-research/1.0';

type FileEntry = { url: string; md5: string; size: number };
type MapFiles = Record<string, Record<string, FileEntry>>;
type FilesResponse = Record<string, MapFiles | undefined>;
type InfoResponse = { name: string; dimensions?: number[]; authors: Record<string, string> };

async function json<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return (await response.json()) as T;
}

async function map(files: FilesResponse, key: string, resolution: string): Promise<Buffer> {
  const entry = files[key]?.[resolution]?.['jpg'];
  if (entry === undefined) throw new Error(`no ${key} map at ${resolution}`);
  const response = await fetch(entry.url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`${entry.url}: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (createHash('md5').update(bytes).digest('hex') !== entry.md5) {
    throw new Error(`${entry.url}: md5 mismatch`);
  }
  return sharp(bytes).webp({ quality: 82 }).toBuffer();
}

async function main(): Promise<void> {
  const [slug, id, resolution = '1k'] = process.argv.slice(2);
  if (slug === undefined || id === undefined) {
    console.error('Usage: tsx tools/assets/pack-polyhaven-material.ts <slug> <asset-id> [1k|2k]');
    process.exit(1);
  }
  const info = await json<InfoResponse>(`https://api.polyhaven.com/info/${slug}`);
  const files = await json<FilesResponse>(`https://api.polyhaven.com/files/${slug}`);
  const metres = (info.dimensions?.[0] ?? 2000) / 1000;

  const bytes = await writeMaterialBall({
    id,
    name: info.name,
    tileMetres: metres,
    colour: await map(files, 'Diffuse', resolution),
    normal: await map(files, 'nor_gl', resolution),
    orm: await map(files, 'arm', resolution),
    facts: {
      source: slug,
      creator: Object.keys(info.authors).join(', '),
      maps: ['base colour', 'normal (OpenGL)', 'AO + roughness + metal'],
      resolution,
    },
  });
  console.log(`${id}: ${info.name}, tile ${metres} m, ${(bytes / 1_048_576).toFixed(2)} MB`);
}

await main();
