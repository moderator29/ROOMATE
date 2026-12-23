/**
 * Brings a character's baked colour map back to their approved sheet.
 *
 *   pnpm tsx tools/characters/regrade-to-sheet.ts boss
 *
 * Reads the untouched files in `assets/characters/original/raccoon/` and the
 * patches measured in `sheets/<id>.json`, and writes the full model, its two
 * far levels and its crowd copy. Only the picture inside each file changes
 * (`glbImage.ts`), and the same inputs always write the same bytes. The
 * originals are never written, so running it twice grades once.
 *
 * It prints the same shift applied to the face's own colours
 * (`packages/content/src/face/rigs.ts`), which are painted over the map and
 * have to move with it.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import { toKtx2 } from '../perf/intake/pipeline.ts';
import { withImage } from './glbImage.ts';
import { rgbFromHex, rgbOf, shadeOf, type Rgb } from './oklab.ts';
import { fitGrade, regrade, type SheetSpot } from './regrade.ts';
import { forwardMap } from './uvForward.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const FROM = join(ROOT, 'assets/characters/original/raccoon');
const TO = join(ROOT, 'apps/client/public/assets/raccoon');

const WEBP_QUALITY = 85;
const FAR_SIZE = 512;
const CROWD_SIZE = 256;

/** What is surely the gold paint: strong colour, yellower than any fur (OKLab chroma, hue in radians). */
const GOLD = { chroma: 0.05, hue: 1.3 } as const;
/** And its edge, where it is blended into what is beside it: within so many texels, still yellow. */
const GOLD_EDGE = { reach: 3, chroma: 0.012, hue: 1.1 } as const;

interface Sheet {
  readonly spots: Readonly<Record<string, SheetSpot>>;
  readonly glassesArms?: {
    readonly frame: string;
    readonly hingeFrom: number;
    readonly soft: number;
  };
  readonly face: Readonly<Record<string, string>>;
}

/** Which texels are the gold paint, its blended edge among them. */
function goldMap(data: Buffer, width: number, height: number): Uint8Array {
  const shades = Array.from({ length: width * height }, (_, i) =>
    shadeOf([data[i * 3] ?? 0, data[i * 3 + 1] ?? 0, data[i * 3 + 2] ?? 0]),
  );
  const out = new Uint8Array(width * height);
  const { reach } = GOLD_EDGE;
  shades.forEach(({ chroma, hue }, i) => {
    if (chroma < GOLD.chroma || hue < GOLD.hue) return;
    const [x, y] = [i % width, Math.floor(i / width)];
    for (let v = Math.max(0, y - reach); v <= Math.min(height - 1, y + reach); v += 1)
      for (let u = Math.max(0, x - reach); u <= Math.min(width - 1, x + reach); u += 1) {
        const near = shades[v * width + u];
        if (near !== undefined && near.chroma > GOLD_EDGE.chroma && near.hue > GOLD_EDGE.hue)
          out[v * width + u] = 1;
      }
  });
  return out;
}

const ramp = (value: number, low: number, high: number): number =>
  Math.min(1, Math.max(0, (value - low) / (high - low)));

const hexOf = (rgb: Rgb): string => rgb.map((v) => v.toString(16).padStart(2, '0')).join('');

async function main(): Promise<void> {
  const id = process.argv[2];
  if (id === undefined) throw new Error('regrade-to-sheet.ts <character>');
  const sheet = JSON.parse(
    readFileSync(join(ROOT, `tools/characters/sheets/${id}.json`), 'utf8'),
  ) as Sheet;
  const grade = fitGrade(Object.values(sheet.spots));

  await MeshoptDecoder.ready;
  const original = await new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
    .read(join(FROM, `${id}.glb`));
  const map = original.getRoot().listTextures()[0]?.getImage();
  if (map === null || map === undefined) throw new Error('This model has no colour map.');
  const { data, info } = await sharp(map).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  await original.transform(dequantize());
  const forward = forwardMap(original, width, height);

  const arms = sheet.glassesArms;
  const frame = arms === undefined ? null : shadeOf(rgbFromHex(arms.frame));
  const isGold = arms === undefined ? null : goldMap(data, width, height);
  const graded = Buffer.alloc(data.length);
  for (let texel = 0; texel < width * height; texel += 1) {
    const at = texel * 3;
    const rgb: Rgb = [data[at] ?? 0, data[at + 1] ?? 0, data[at + 2] ?? 0];
    let paint = regrade(rgb, grade);
    if (isGold?.[texel] === 1 && arms !== undefined && frame !== null) {
      /* The hinge keeps its gold as painted; behind it the arm is the frame's black, still shaded. */
      const z = forward[texel] ?? Number.NaN;
      const hinge = Number.isNaN(z)
        ? 0
        : ramp(z, arms.hingeFrom - arms.soft, arms.hingeFrom + arms.soft);
      const black = rgbOf({ ...frame, light: frame.light * (0.7 + 0.35 * shadeOf(rgb).light) });
      const mix = (k: 0 | 1 | 2): number => Math.round(hinge * rgb[k] + (1 - hinge) * black[k]);
      paint = [mix(0), mix(1), mix(2)];
    }
    graded.set(paint, at);
  }

  const picture = sharp(graded, { raw: { width, height, channels: 3 } });
  const webp = (size: number): Promise<Buffer> =>
    picture.clone().resize(size, size).webp({ quality: WEBP_QUALITY, effort: 6 }).toBuffer();
  const holder = new Document();
  const texture = holder
    .createTexture('map')
    .setMimeType('image/png')
    .setImage(await picture.clone().resize(FAR_SIZE, FAR_SIZE).png().toBuffer());
  holder.createMaterial('map').setBaseColorTexture(texture);
  await toKtx2(holder);
  const far = texture.getImage();
  if (far === null) throw new Error('The far map did not encode.');

  for (const [file, image] of [
    [`${id}.glb`, await webp(width)],
    [`lod/${id}.lod1.glb`, far],
    [`lod/${id}.lod2.glb`, far],
    [`crowd/${id}.glb`, await webp(CROWD_SIZE)],
  ] as const) {
    const bytes = withImage(readFileSync(join(FROM, file)), image);
    writeFileSync(join(TO, file), bytes);
    console.log(`${file}: ${String(bytes.length)} bytes`);
  }
  console.log('grade', grade);
  for (const [part, was] of Object.entries(sheet.face))
    console.log(`face ${part}: ${was} becomes ${hexOf(regrade(rgbFromHex(was), grade))}`);
}

await main();
