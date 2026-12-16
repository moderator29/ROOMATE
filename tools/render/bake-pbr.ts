/**
 * Bake the PBR material sets the render foundation loads (`PBR_SETS` in
 * `packages/content/src/render/look.ts`) from their approved ambientCG
 * sources: `color`, `normal` (OpenGL) and `orm` (occlusion, roughness,
 * metalness in R, G, B) at 1k and 2k, as WebP, logged in ASSETS.csv.
 *
 *   NODE_USE_ENV_PROXY=1 pnpm tsx tools/render/bake-pbr.ts <scratch-dir>            # every set
 *   NODE_USE_ENV_PROXY=1 pnpm tsx tools/render/bake-pbr.ts <scratch-dir> paving-slabs
 *
 * The zips unpack into the scratch directory, never into the repository.
 * Every ambientCG asset is CC0 (https://docs.ambientcg.com/license/).
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import {
  PBR_SETS,
  pbrUrl,
  type PbrSetId,
  type TextureSize,
} from '../../packages/content/src/render/look.ts';
import { repoFile } from '../assets/register-file.ts';
import { USER_AGENT, approvedEntry, logAsset, today } from './shared.ts';

const SIZES: readonly { readonly size: TextureSize; readonly px: number; readonly zip: string }[] =
  [
    { size: '1k', px: 1024, zip: '1K' },
    { size: '2k', px: 2048, zip: '2K' },
  ];

function find(dir: string, suffix: string): string | undefined {
  const name = readdirSync(dir).find((f) => f.endsWith(`_${suffix}.jpg`));
  return name === undefined ? undefined : join(dir, name);
}

async function channel(path: string | undefined, px: number, fallback: number): Promise<Buffer> {
  if (path === undefined) return Buffer.alloc(px * px, fallback);
  return sharp(path).resize(px, px).greyscale().raw().toBuffer();
}

async function unpack(source: string, zipSize: string, scratch: string): Promise<string> {
  const dir = join(scratch, `${source}_${zipSize}`);
  mkdirSync(dir, { recursive: true });
  const zip = join(dir, `${source}_${zipSize}-JPG.zip`);
  if (!existsSync(zip)) {
    const response = await fetch(`https://ambientcg.com/get?file=${source}_${zipSize}-JPG.zip`, {
      headers: { 'User-Agent': USER_AGENT },
    });
    if (!response.ok) throw new Error(`${source} ${zipSize}: HTTP ${String(response.status)}`);
    writeFileSync(zip, Buffer.from(await response.arrayBuffer()));
  }
  // -j drops any folders in the archive, so nothing is written outside the scratch directory.
  execFileSync('unzip', ['-o', '-j', '-q', zip, '*.jpg', '-d', dir]);
  return dir;
}

async function bake(id: PbrSetId, scratch: string): Promise<void> {
  const set = PBR_SETS[id];
  if (!('gallery' in set)) {
    console.log(`${id}: baked by ${set.baker}, skipped`);
    return;
  }
  const entry = approvedEntry(set.gallery);
  for (const { size, px, zip } of SIZES) {
    const dir = await unpack(set.source, zip, scratch);
    const colour = find(dir, 'Color');
    const normal = find(dir, 'NormalGL');
    if (colour === undefined || normal === undefined)
      throw new Error(`${set.source}: maps missing`);
    const [occlusion, roughness, metal] = await Promise.all([
      channel(find(dir, 'AmbientOcclusion'), px, 255),
      channel(find(dir, 'Roughness'), px, 255),
      channel(find(dir, 'Metalness'), px, 0),
    ]);
    const orm = Buffer.alloc(px * px * 3);
    for (let i = 0; i < px * px; i += 1) {
      orm[i * 3] = occlusion[i] ?? 255;
      orm[i * 3 + 1] = roughness[i] ?? 255;
      orm[i * 3 + 2] = metal[i] ?? 0;
    }
    const files: Record<'color' | 'normal' | 'orm', Promise<Buffer>> = {
      color: sharp(colour).resize(px, px).webp({ quality: 82 }).toBuffer(),
      normal: sharp(normal).resize(px, px).webp({ quality: 90 }).toBuffer(),
      orm: sharp(orm, { raw: { width: px, height: px, channels: 3 } })
        .webp({ quality: 86 })
        .toBuffer(),
    };
    for (const map of ['color', 'normal', 'orm'] as const) {
      const target = `apps/client/public${pbrUrl(id, size, map)}`;
      mkdirSync(join(repoFile(target), '..'), { recursive: true });
      writeFileSync(repoFile(target), await files[map]);
      logAsset({
        file: target,
        source: entry.url,
        author: entry.creator,
        tool: `sharp (ambientCG ${zip}-JPG to ${String(px)} px WebP${map === 'orm' ? ', AO/rough/metal packed' : ''})`,
        date: today(),
        notes: `Render foundation PBR set "${id}" (gallery ${set.gallery})`,
      });
    }
    console.log(`${id}: ${size} baked`);
  }
}

const [scratch, ...asked] = process.argv.slice(2);
if (scratch === undefined) {
  console.error('Usage: tsx tools/render/bake-pbr.ts <scratch-dir> [set-id ...]');
  process.exit(1);
}
const ids = (Object.keys(PBR_SETS) as PbrSetId[]).filter(
  (id) => asked.length === 0 || asked.includes(id),
);
for (const id of ids) await bake(id, scratch);
