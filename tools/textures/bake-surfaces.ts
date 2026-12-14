/**
 * Bakes the street's CC0 surface sets into the three KTX2 maps the client
 * streams after first load.
 *
 * Usage: `pnpm textures:surfaces <folder of unzipped ambientCG 1K-JPG sets>`
 *
 * Each surface becomes:
 * - `grain.ktx2`: the colour map as luminance only, normalised so its mean
 *   is mid-grey. The shader multiplies it (times two) into the instance's own
 *   colour, so a texture adds tooth without replacing the game's palette.
 * - `normal.ktx2`: the OpenGL normal map, UASTC so the slopes survive.
 * - `rough.ktx2`: roughness, greyscale.
 *
 * Every set is CC0 from ambientCG and is logged in `ASSETS.csv`.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { encodeToKTX2 } from 'ktx2-encoder';

/** Which ambientCG set each surface is baked from. */
const SOURCES = {
  asphalt: 'Asphalt031',
  paving: 'Tiles038',
  plaster: 'Plaster001',
} as const;

/** Edge of every baked map. A phone budget: three surfaces, nine maps. */
const SIZE = 512;
const OUT = 'apps/client/public/assets/textures/surfaces';

async function rgba(path: string, grey: boolean): Promise<{ data: Uint8Array; png: Buffer }> {
  let image = sharp(path).resize(SIZE, SIZE);
  if (grey) image = image.greyscale();
  const png = await image.png().toBuffer();
  const { data } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), png };
}

/** The colour map as luminance with a mid-grey mean. */
async function grain(path: string): Promise<Buffer> {
  const { data } = await rgba(path, true);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += data[i] ?? 0;
  const mean = sum / (data.length / 4);
  const scale = 128 / Math.max(1, mean);
  const out = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const v = Math.max(0, Math.min(255, Math.round((data[i] ?? 0) * scale)));
    out[i] = v;
    out[i + 1] = v;
    out[i + 2] = v;
    out[i + 3] = 255;
  }
  return sharp(out, { raw: { width: SIZE, height: SIZE, channels: 4 } })
    .png()
    .toBuffer();
}

async function encode(png: Buffer, uastc: boolean): Promise<Uint8Array> {
  return encodeToKTX2(new Uint8Array(png), {
    isUASTC: uastc,
    isNormalMap: false,
    isSetKTX2SRGBTransferFunc: false,
    generateMipmap: true,
    qualityLevel: 160,
    enableRDO: uastc,
    needSupercompression: true,
    imageDecoder: async (buffer: Uint8Array) => {
      const { data, info } = await sharp(buffer)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      return { data: new Uint8Array(data), width: info.width, height: info.height };
    },
  });
}

async function main(): Promise<void> {
  const from = process.argv[2];
  if (from === undefined) throw new Error('Pass the folder of unzipped ambientCG sets.');
  for (const [surface, set] of Object.entries(SOURCES)) {
    const base = join(from, set, `${set}_1K-JPG`);
    const dir = join(OUT, surface);
    await mkdir(dir, { recursive: true });
    const normal = (await rgba(`${base}_NormalGL.jpg`, false)).png;
    const rough = (await rgba(`${base}_Roughness.jpg`, true)).png;
    await writeFile(join(dir, 'grain.ktx2'), await encode(await grain(`${base}_Color.jpg`), false));
    await writeFile(join(dir, 'normal.ktx2'), await encode(normal, true));
    await writeFile(join(dir, 'rough.ktx2'), await encode(rough, false));
    process.stdout.write(`${surface}: ${set}\n`);
  }
}

await main();
