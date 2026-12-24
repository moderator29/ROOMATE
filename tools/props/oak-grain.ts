/**
 * The dining table's oak given its grain.
 *
 *   pnpm tsx tools/props/oak-grain.ts rm-dining-table-oak
 *
 * The table came with a top that was nearly one flat pink-brown: by lamplight
 * a plank of plastic. Only its colour picture is touched, in every level of
 * the file: the wood is moved to the honey of the flat's other oak, what
 * grain it has is brought up, and long wavering lines are drawn along the
 * board. The black legs share the picture and are left alone. The colour the
 * wood ends on is set and not multiplied, so running it twice deepens
 * the lines and never the wood: run it on the model as it came.
 */

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createIO } from '../perf/intake/pipeline.ts';

const GALLERY = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../apps/client/public/assets/gallery',
);

/** The honey oak of the floor and the island, as red, green and blue. */
const OAK = [180, 142, 101] as const;
/** Darker than this is a leg. */
const LEG = 70;
/** How much of the board's own light and dark is brought up. */
const OWN_GRAIN = 1.5;
/** The deepest drawn line, as a share of the wood's brightness. */
const LINE = 0.17;

/** A smooth run of values in 0..1 along `t`, the same on every machine. */
function drift(t: number, seed: number): number {
  const at = (n: number): number => {
    const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const i = Math.floor(t);
  const f = t - i;
  const s = f * f * (3 - 2 * f);
  return at(i) * (1 - s) + at(i + 1) * s;
}

/** How dark the drawn grain is at a place on the board, both in shares of the picture. */
function grainAt(u: number, v: number): number {
  const wander = (drift(u * 5, 1) - 0.5) * 0.016 + (drift(u * 13, 2) - 0.5) * 0.008;
  const y = v + wander;
  const broad = drift(y * 34, 3);
  const fine = drift(y * 170 + drift(u * 9, 5) * 1.5, 4);
  return broad * 0.55 + fine ** 2 * 0.45;
}

async function grained(picture: Uint8Array): Promise<Uint8Array> {
  const { data, info } = await sharp(picture)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const light = (i: number): number =>
    (data[i] ?? 0) * 0.3 + (data[i + 1] ?? 0) * 0.59 + (data[i + 2] ?? 0) * 0.11;
  let [sum, count] = [0, 0];
  for (let i = 0; i < data.length; i += channels) {
    if (light(i) < LEG) continue;
    sum += light(i);
    count += 1;
  }
  const mean = sum / Math.max(1, count);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * channels;
      if (light(i) < LEG) continue;
      const own = 1 + (light(i) / mean - 1) * OWN_GRAIN;
      const drawn = 1 + LINE * (0.5 - grainAt(x / width, y / height)) * 2;
      OAK.forEach((channel, c) => {
        data[i + c] = Math.max(0, Math.min(255, Math.round(channel * own * drawn)));
      });
    }
  }
  return new Uint8Array(
    await sharp(data, { raw: { width, height, channels } }).webp({ quality: 82 }).toBuffer(),
  );
}

const [name] = process.argv.slice(2);
if (name === undefined) throw new Error('Usage: oak-grain.ts <gallery id>');
const io = await createIO();
for (const level of ['', '.lod1', '.lod2']) {
  const file = join(GALLERY, name, `${name}${level}.glb`);
  const document = await io.read(file);
  for (const material of document.getRoot().listMaterials()) {
    const picture = material.getBaseColorTexture();
    const image = picture?.getImage();
    if (picture === null || !image) continue;
    picture.setImage(await grained(image)).setMimeType('image/webp');
  }
  await io.write(file, document);
  console.log(`${name}${level}: done`);
}
