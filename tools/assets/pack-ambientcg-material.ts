/**
 * Download one ambientCG material (the 1K JPG zip), and pack it as a review
 * ball for the Asset Gallery, like pack-polyhaven-material.ts does.
 *
 *   NODE_USE_ENV_PROXY=1 pnpm tsx tools/assets/pack-ambientcg-material.ts <AssetId> <asset-id> <tile-metres> <scratch-dir>
 *
 * The zip is unpacked into the scratch directory given, never into the
 * repository. Every ambientCG asset is CC0 (https://docs.ambientcg.com/license/).
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { writeMaterialBall } from './material-ball.ts';

const USER_AGENT = 'roomate-asset-research/1.0';
const SIZE = 1024;

function find(dir: string, suffix: string): string | undefined {
  const name = readdirSync(dir).find((f) => f.endsWith(`_${suffix}.jpg`));
  return name === undefined ? undefined : join(dir, name);
}

/** One channel of a map as a raw grey image, or a flat value where the set has no such map. */
async function channel(path: string | undefined, fallback: number): Promise<Buffer> {
  if (path === undefined) return Buffer.alloc(SIZE * SIZE, fallback);
  return sharp(path).resize(SIZE, SIZE).greyscale().raw().toBuffer();
}

async function main(): Promise<void> {
  const [assetId, id, tile, scratch] = process.argv.slice(2);
  if (assetId === undefined || id === undefined || tile === undefined || scratch === undefined) {
    console.error(
      'Usage: tsx tools/assets/pack-ambientcg-material.ts <AssetId> <asset-id> <tile-metres> <scratch-dir>',
    );
    process.exit(1);
  }
  mkdirSync(scratch, { recursive: true });
  const zip = join(scratch, `${assetId}_1K-JPG.zip`);
  if (!existsSync(zip)) {
    const response = await fetch(`https://ambientcg.com/get?file=${assetId}_1K-JPG.zip`, {
      headers: { 'User-Agent': USER_AGENT },
    });
    if (!response.ok) throw new Error(`${assetId}: HTTP ${response.status}`);
    writeFileSync(zip, Buffer.from(await response.arrayBuffer()));
  }
  // -j drops any folders in the archive, so nothing can be written outside the scratch directory.
  execFileSync('unzip', ['-o', '-j', '-q', zip, '*.jpg', '-d', scratch]);

  const colour = find(scratch, 'Color');
  const normal = find(scratch, 'NormalGL');
  if (colour === undefined || normal === undefined) throw new Error(`${assetId}: maps missing`);
  const [occlusion, roughness, metal] = await Promise.all([
    channel(find(scratch, 'AmbientOcclusion'), 255),
    channel(find(scratch, 'Roughness'), 255),
    channel(find(scratch, 'Metalness'), 0),
  ]);
  const orm = Buffer.alloc(SIZE * SIZE * 3);
  for (let i = 0; i < SIZE * SIZE; i += 1) {
    orm[i * 3] = occlusion[i] ?? 255;
    orm[i * 3 + 1] = roughness[i] ?? 255;
    orm[i * 3 + 2] = metal[i] ?? 0;
  }
  const webp = (path: string): Promise<Buffer> =>
    sharp(path).resize(SIZE, SIZE).webp({ quality: 82 }).toBuffer();
  const emission = find(scratch, 'Emission');
  const bytes = await writeMaterialBall({
    id,
    name: assetId,
    tileMetres: Number(tile),
    colour: await webp(colour),
    normal: await webp(normal),
    orm: await sharp(orm, { raw: { width: SIZE, height: SIZE, channels: 3 } })
      .webp({ quality: 82 })
      .toBuffer(),
    ...(emission === undefined ? {} : { emission: await webp(emission) }),
    facts: {
      source: assetId,
      maps: readdirSync(scratch)
        .filter((f) => f.endsWith('.jpg'))
        .map((f) => f.replace(`${assetId}_1K-JPG_`, '').replace('.jpg', '')),
      resolution: '1k',
    },
  });
  console.log(`${id}: ${assetId}, tile ${tile} m, ${(bytes / 1_048_576).toFixed(2)} MB`);
}

await main();
