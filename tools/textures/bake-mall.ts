/**
 * Bakes the mall's poured terrazzo floor from the approved CC0 ambientCG set
 * (`acg-terrazzo013` in the gallery register) into the two KTX2 maps the
 * client streams once the mall is entered:
 *
 * - `color.ktx2`: the colour map as it is, sRGB (the chips are the look).
 * - `normal.ktx2`: the OpenGL normal map, UASTC so the slopes survive.
 *
 * Roughness stays a single polished value on the material, so the floor keeps
 * its mirror of the light lines.
 *
 * Usage: `pnpm textures:mall <folder holding Terrazzo013_1K>`
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { encodeToKTX2 } from 'ktx2-encoder';

const SET = 'Terrazzo013';
const SIZE = 1024;
const OUT = 'apps/client/public/assets/textures/mall/terrazzo';

async function encode(path: string, colour: boolean): Promise<Uint8Array> {
  const png = await sharp(path).resize(SIZE, SIZE).png().toBuffer();
  return encodeToKTX2(new Uint8Array(png), {
    isUASTC: !colour,
    isNormalMap: false,
    isSetKTX2SRGBTransferFunc: colour,
    generateMipmap: true,
    qualityLevel: 200,
    enableRDO: !colour,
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
  if (from === undefined) throw new Error('Pass the folder holding the unzipped set.');
  const base = join(from, `${SET}_1K`, `${SET}_1K-JPG`);
  await mkdir(OUT, { recursive: true });
  await writeFile(join(OUT, 'color.ktx2'), await encode(`${base}_Color.jpg`, true));
  await writeFile(join(OUT, 'normal.ktx2'), await encode(`${base}_NormalGL.jpg`, false));
  process.stdout.write(`terrazzo: ${SET}\n`);
}

await main();
