/**
 * Makes the small copies a place opens on (`FIRST_SET` in
 * `packages/content/src/arrivalFiles.ts`): for every `<name>.first.webp`
 * named there, the shipped `<name>.webp` at `FIRST_PICTURE.pixels` across. Of
 * a `<name>.ktx2` it is the picture's own level of that size, so the card has
 * the very same points before and after.
 *
 * Usage: `pnpm exec tsx tools/textures/bake-first.ts`, after baking a set.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import sharp, { type Sharp } from 'sharp';
import {
  FIRST_PICTURE,
  PLACES_MEASURED,
  firstSetOf,
  sharpOf,
} from '../../packages/content/src/arrivalFiles.ts';

const PUBLIC = 'apps/client/public';
/** The transcoder's own number for four plain bytes a point. */
const RGBA32 = 13;

interface Packed {
  startTranscoding(): number;
  getLevels(): number;
  getWidth(): number;
  getImageTranscodedSizeInBytes(level: number, layer: number, face: number, format: number): number;
  transcodeImage(
    into: Uint8Array,
    level: number,
    layer: number,
    face: number,
    format: number,
    flags: number,
    channel0: number,
    channel1: number,
  ): number;
}
interface Basis {
  initializeBasis(): void;
  readonly KTX2File: new (bytes: Uint8Array) => Packed;
}

/** The game's own transcoder, the one that opens these on a phone. */
async function transcoder(): Promise<Basis> {
  const code = readFileSync(join(PUBLIC, 'basis/basis_transcoder.js'), 'utf8');
  const make = runInNewContext(`${code};BASIS`, {
    WebAssembly,
    TextDecoder,
    Uint8Array,
    console,
  }) as (config: { readonly wasmBinary: Uint8Array }) => Promise<Basis>;
  const basis = await make({
    wasmBinary: readFileSync(join(PUBLIC, 'basis/basis_transcoder.wasm')),
  });
  basis.initializeBasis();
  return basis;
}

let basis: Promise<Basis> | null = null;

async function levelOf(url: string): Promise<Sharp> {
  const { KTX2File } = await (basis ??= transcoder());
  const file = new KTX2File(new Uint8Array(readFileSync(join(PUBLIC, url))));
  if (file.startTranscoding() === 0) throw new Error(`${url} does not open.`);
  const level = Math.log2(file.getWidth() / FIRST_PICTURE.pixels);
  if (!Number.isInteger(level) || level < 0 || level >= file.getLevels())
    throw new Error(`${url} has no level ${String(FIRST_PICTURE.pixels)} across.`);
  const points = new Uint8Array(file.getImageTranscodedSizeInBytes(level, 0, 0, RGBA32));
  if (file.transcodeImage(points, level, 0, 0, RGBA32, 0, -1, -1) === 0)
    throw new Error(`${url} does not unpack.`);
  const { pixels } = FIRST_PICTURE;
  return sharp(points, { raw: { width: pixels, height: pixels, channels: 4 } }).removeAlpha();
}

let bytes = 0;
for (const url of PLACES_MEASURED.flatMap(firstSetOf)) {
  const whole = sharpOf(url);
  if (whole === null) continue;
  const small = whole.endsWith('.ktx2')
    ? await levelOf(whole)
    : sharp(join(PUBLIC, whole)).resize(FIRST_PICTURE.pixels, FIRST_PICTURE.pixels);
  const { size } = await small.webp({ quality: FIRST_PICTURE.quality }).toFile(join(PUBLIC, url));
  bytes += size;
}
process.stdout.write(`${String(Math.round(bytes / 1024))} KB\n`);
