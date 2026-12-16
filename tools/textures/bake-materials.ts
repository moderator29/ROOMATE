/**
 * Bakes the shared material library's maps (MAT-010): for each shared map
 * in `packages/content/src/materials/library.ts`, a grain, a normal and a
 * roughness map at 512 px in KTX2, made from the same maps the prop kit
 * wears, so a lane's oak and the kit's oak are one texture.
 *
 *   NODE_USE_ENV_PROXY=1 pnpm textures:materials
 *
 * - `grain.ktx2`: luminance with a mid-grey mean, multiplied (times two) into
 *   the material's own colour, as the street's surfaces are.
 * - `normal.ktx2`: OpenGL normal, UASTC so the slopes survive.
 * - `rough.ktx2`: roughness, greyscale, its mean at mid-grey like the grain.
 *
 * The street's plaster is already baked (`bake-surfaces.ts`) and is shared,
 * not baked again.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { encodeToKTX2 } from 'ktx2-encoder';
import {
  SHARED_MAP_SIZE,
  SHARED_MAPS,
  type SharedMap,
  type SharedMapId,
} from '../../packages/content/src/materials/library.ts';
import { surfaceImages, type SurfaceId } from '../props/surfaces.ts';

/** The kit surface each shared map is baked from. */
const FROM: Readonly<Record<Exclude<SharedMapId, 'plaster'>, SurfaceId>> = {
  'wood-grain': 'walnut',
  'linen-weave': 'linen',
  'wool-knit': 'knit',
  boucle: 'nubby',
  leather: 'leather',
  brushed: 'brushed',
  'marble-veins': 'marble-veined',
  terrazzo: 'terrazzo',
  concrete: 'concrete',
};

const OUT = 'apps/client/public/assets/textures/materials';
const SIZE = SHARED_MAP_SIZE;

async function rgba(image: Buffer): Promise<Uint8Array> {
  const { data } = await sharp(image)
    .resize(SIZE, SIZE)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return new Uint8Array(data);
}

const png = (data: Uint8Array): Promise<Buffer> =>
  sharp(Buffer.from(data), { raw: { width: SIZE, height: SIZE, channels: 4 } })
    .png()
    .toBuffer();

/** Luminance with its mean brought to mid-grey. */
async function grain(colour: Buffer): Promise<Buffer> {
  const data = await rgba(colour);
  const luma = new Float32Array(SIZE * SIZE);
  let sum = 0;
  for (let i = 0; i < luma.length; i += 1) {
    const o = i * 4;
    const v = 0.2126 * (data[o] ?? 0) + 0.7152 * (data[o + 1] ?? 0) + 0.0722 * (data[o + 2] ?? 0);
    luma[i] = v;
    sum += v;
  }
  const scale = 128 / Math.max(1, sum / luma.length);
  const out = new Uint8Array(data.length);
  for (let i = 0; i < luma.length; i += 1) {
    const v = Math.max(0, Math.min(255, Math.round((luma[i] ?? 0) * scale)));
    out.set([v, v, v, 255], i * 4);
  }
  return png(out);
}

/**
 * The roughness channel (green) of an occlusion-roughness-metal map, as grey
 * with its mean brought to mid-grey: the game doubles the library's own
 * roughness into it, so the library number is the surface's mean.
 */
async function roughness(orm: Buffer): Promise<Buffer> {
  const data = await rgba(orm);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += data[i + 1] ?? 0;
  const scale = 128 / Math.max(1, sum / (data.length / 4));
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const v = Math.max(0, Math.min(255, Math.round((data[i + 1] ?? 0) * scale)));
    out.set([v, v, v, 255], i);
  }
  return png(out);
}

async function encode(image: Buffer, uastc: boolean): Promise<Uint8Array> {
  return encodeToKTX2(new Uint8Array(image), {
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
  for (const [id, surface] of Object.entries(FROM) as [
    Exclude<SharedMapId, 'plaster'>,
    SurfaceId,
  ][]) {
    const map: SharedMap = SHARED_MAPS[id];
    const images = await surfaceImages(surface);
    const dir = join(OUT, map.folder);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'grain.ktx2'), await encode(await grain(images.colour), false));
    await writeFile(
      join(dir, 'normal.ktx2'),
      await encode(await png(await rgba(images.normal)), true),
    );
    await writeFile(join(dir, 'rough.ktx2'), await encode(await roughness(images.orm), false));
    process.stdout.write(`${id}: from the kit's ${surface}\n`);
  }
}

await main();
