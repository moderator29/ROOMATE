/**
 * Bakes the building kit's CC0 facade sets into the three maps the client
 * streams once a building is on screen.
 *
 * Usage: `pnpm textures:building`
 *
 * Each set is downloaded from Poly Haven (every asset there is CC0, checked
 * on https://polyhaven.com/license and on each asset page) and becomes:
 * - `grain.webp`: the colour map as luminance only, normalised so its mean
 *   is mid-grey. The shader multiplies it into the kit's own tint, so one
 *   set serves cream, timber-honey and charcoal alike and the palette stays
 *   in `packages/content`.
 * - `normal.webp`: the OpenGL normal map.
 * - `rough.webp`: roughness, greyscale.
 *
 * WebP rather than KTX2 for now: the KTX2 encoder is arriving with Lane 2's
 * surface pipeline, and the building sets move onto it the day it lands.
 * Logged in `ASSETS.csv`.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { FACADE_SETS } from '../../packages/content/src/building/kit.ts';

/** Edge of every baked map. Four sets, twelve maps, about half a megabyte. */
const SIZE = 512;
const OUT = 'apps/client/public/assets/textures/building';
const BASE = 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k';

async function fetchBuffer(url: string): Promise<Buffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

/** The colour map as luminance with a mid-grey mean. */
async function grain(source: Buffer): Promise<Buffer> {
  const { data } = await sharp(source)
    .resize(SIZE, SIZE)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0;
  for (const value of data) sum += value;
  const scale = 128 / Math.max(1, sum / data.length);
  const out = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 1) {
    out[i] = Math.max(0, Math.min(255, Math.round((data[i] ?? 0) * scale)));
  }
  return sharp(out, { raw: { width: SIZE, height: SIZE, channels: 1 } })
    .webp({ quality: 82 })
    .toBuffer();
}

async function plain(source: Buffer, grey: boolean): Promise<Buffer> {
  let image = sharp(source).resize(SIZE, SIZE);
  if (grey) image = image.greyscale();
  return image.webp({ quality: grey ? 80 : 90 }).toBuffer();
}

async function main(): Promise<void> {
  for (const [id, set] of Object.entries(FACADE_SETS)) {
    const asset = set.source;
    const dir = join(OUT, id);
    await mkdir(dir, { recursive: true });
    const diff = await fetchBuffer(`${BASE}/${asset}/${asset}_diff_1k.jpg`);
    const normal = await fetchBuffer(`${BASE}/${asset}/${asset}_nor_gl_1k.jpg`);
    const rough = await fetchBuffer(`${BASE}/${asset}/${asset}_rough_1k.jpg`);
    await writeFile(join(dir, 'grain.webp'), await grain(diff));
    await writeFile(join(dir, 'normal.webp'), await plain(normal, false));
    await writeFile(join(dir, 'rough.webp'), await plain(rough, true));
    process.stdout.write(`${id}: ${asset}\n`);
  }
}

await main();
