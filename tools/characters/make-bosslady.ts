/**
 * Builds the Boss Lady's model from an approved raccoon body.
 *
 * DECISIONS (15 December 2026): until the founder approves a sheet for
 * Meshy, she is our raccoon body plus the wardrobe. The body is the
 * Student's (cardigan, round glasses, a neat build); this re-dyes its baked
 * colour map and swaps the trainers for bare paws; the rest of the mesh,
 * the skin and the clips are the approved file's own:
 *
 * - the green cardigan becomes plum, her colour;
 * - the khaki trousers become charcoal;
 * - the trainers are cut away and the Boss's own bare paws put in their
 *   place, on the same joints (`bossladyFeet.ts`; barefoot by default);
 * - the grey fur warms to taupe, so she is never read as the Student;
 * - the pale back of the head is painted in the front fur's colour, with
 *   the eye mask fading round the sides (`bossladyHead.ts`).
 *
 * The female read, the glasses chain, the whistle and the clipboard come
 * from the wardrobe and the face rig, not from this file.
 *
 *   pnpm tsx tools/characters/make-bosslady.ts
 *   pnpm tsx tools/characters/soften-fur.ts apps/client/public/assets/raccoon/bosslady.glb apps/client/public/assets/raccoon/bosslady.glb 0.05 0 0
 *   pnpm tsx tools/characters/slim-glb.ts apps/client/public/assets/raccoon/bosslady.glb apps/client/public/assets/raccoon/bosslady.glb 75
 *
 * The second step turns the front of the face to face the front: the
 * Student's sculpted brow faced sideways and caught the cool kicker as a
 * blue-violet smear over her left brow (16 December, `docs/screens/
 * bosslady-brow/`). The third brings her under the late-load budget (16 December:
 * 609 KB to 334 KB, faces checked before and after in
 * `docs/screens/bosslady-slim/`).
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { NodeIO, type Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, prune, quantize } from '@gltf-transform/functions';
import { paintHeadBack } from './bossladyHead.ts';
import { bossFeet, fitFeet, paintRamp, removeShoes, type Ramp } from './bossladyFeet.ts';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

const FROM = 'apps/client/public/assets/raccoon/student.glb';
/** The barefoot paws come from the Boss: the same 28-joint rig, fur toes and dark pads. */
const FEET_FROM = 'apps/client/public/assets/raccoon/boss.glb';
const TO = 'apps/client/public/assets/raccoon/bosslady.glb';

/** Plum cardigan, charcoal trousers, paw brown, taupe fur: linear multipliers on luminance. */
const DYE = {
  cardigan: [0.5, 0.28, 0.48],
  trousers: [0.57, 0.55, 0.63],
  paw: [0.42, 0.33, 0.29],
  fur: [1.1, 0.97, 0.86],
} as const;

/** Pixels around a trainer's olive canvas that are its white sole and laces. */
const SOLE_REACH = 14;

interface Hsv {
  readonly h: number;
  readonly s: number;
  readonly v: number;
}

function hsv(r: number, g: number, b: number): Hsv {
  const high = Math.max(r, g, b);
  const low = Math.min(r, g, b);
  const span = Math.max(high - low, 1e-5);
  let h: number;
  if (high === r) h = ((((g - b) / span) % 6) + 6) % 6;
  else if (high === g) h = (b - r) / span + 2;
  else h = (r - g) / span + 4;
  return { h: h / 6, s: high > 1e-5 ? (high - low) / high : 0, v: high };
}

/** A square dilation of a mask, done as two passes of a running window. */
function dilate(mask: Uint8Array, width: number, height: number, reach: number): Uint8Array {
  const across = new Uint8Array(mask.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let hit = 0;
      for (let k = Math.max(0, x - reach); k <= Math.min(width - 1, x + reach) && hit === 0; k += 1)
        hit = mask[y * width + k] ?? 0;
      across[y * width + x] = hit;
    }
  }
  const out = new Uint8Array(mask.length);
  for (let x = 0; x < width; x += 1) {
    for (let y = 0; y < height; y += 1) {
      let hit = 0;
      for (
        let k = Math.max(0, y - reach);
        k <= Math.min(height - 1, y + reach) && hit === 0;
        k += 1
      )
        hit = across[k * width + x] ?? 0;
      out[y * width + x] = hit;
    }
  }
  return out;
}

/** Feet: every triangle lower than this share of the body's height off the floor is shoe. */
const SHOE_SHARE = 0.085;
/**
 * Bare paws in her own fur colour. The trainer's stitching and laces are
 * kept, darkened, as the lines between the toes.
 */
const PAW = [0.6, 0.53, 0.47] as const;

/**
 * Marks the texels the shoes are painted on, by rasterising every
 * triangle near the floor into texture space. The colour masks cannot find
 * a white sole (the collar is white too); the mesh knows where the feet are.
 */
function shoeTexels(doc: Document, width: number, height: number): Uint8Array {
  const mask = new Uint8Array(width * height);
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const position = prim.getAttribute('POSITION');
      const uv = prim.getAttribute('TEXCOORD_0');
      const indices = prim.getIndices();
      if (position === null || uv === null) continue;
      let low = Infinity;
      let high = -Infinity;
      for (let i = 0; i < position.getCount(); i += 1) {
        const y = position.getElement(i, [0, 0, 0])[1] ?? 0;
        low = Math.min(low, y);
        high = Math.max(high, y);
      }
      const cut = low + (high - low) * SHOE_SHARE;
      const count = indices === null ? position.getCount() : indices.getCount();
      const corner = (k: number): number => (indices === null ? k : indices.getScalar(k));
      for (let t = 0; t + 2 < count; t += 3) {
        const ids = [corner(t), corner(t + 1), corner(t + 2)];
        if (ids.some((id) => (position.getElement(id, [0, 0, 0])[1] ?? 0) > cut)) continue;
        const pts = ids.map((id) => {
          const [u = 0, v = 0] = uv.getElement(id, [0, 0]);
          return [u * width, v * height] as const;
        });
        fillTriangle(mask, width, height, pts);
      }
    }
  }
  return dilate(mask, width, height, 2);
}

function fillTriangle(
  mask: Uint8Array,
  width: number,
  height: number,
  pts: readonly (readonly [number, number])[],
): void {
  const [a, b, c] = pts;
  if (a === undefined || b === undefined || c === undefined) return;
  const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
  const x1 = Math.min(width - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
  const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
  const y1 = Math.min(height - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  if (Math.abs(area) < 1e-9) return;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const px = x + 0.5;
      const py = y + 0.5;
      const w0 = ((b[0] - px) * (c[1] - py) - (c[0] - px) * (b[1] - py)) / area;
      const w1 = ((c[0] - px) * (a[1] - py) - (a[0] - px) * (c[1] - py)) / area;
      const w2 = 1 - w0 - w1;
      if (w0 >= -0.01 && w1 >= -0.01 && w2 >= -0.01) mask[y * width + x] = 1;
    }
  }
}

async function redye(
  image: Uint8Array,
  doc: Document,
): Promise<{ readonly image: Uint8Array; readonly ramp: Ramp }> {
  const { data, info } = await sharp(image)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const count = width * height;
  const olive = new Uint8Array(count);
  for (let i = 0; i < count; i += 1) {
    const c = hsv(
      (data[i * 3] ?? 0) / 255,
      (data[i * 3 + 1] ?? 0) / 255,
      (data[i * 3 + 2] ?? 0) / 255,
    );
    olive[i] = c.h > 0.17 && c.h < 0.34 && c.s > 0.18 && c.v > 0.15 ? 1 : 0;
  }
  const nearShoe = dilate(olive, width, height, SOLE_REACH);
  const feet = shoeTexels(doc, width, height);
  const out = Buffer.from(data);
  for (let i = 0; i < count; i += 1) {
    if (feet[i] === 1) {
      /* Bare paws: the shoe's own shading kept, gently, under one fur colour. */
      const lum =
        (0.3 * (data[i * 3] ?? 0) + 0.59 * (data[i * 3 + 1] ?? 0) + 0.11 * (data[i * 3 + 2] ?? 0)) /
        255;
      for (let k = 0; k < 3; k += 1) {
        out[i * 3 + k] = Math.round(Math.min(1, (PAW[k] ?? 0) * (0.35 + 0.75 * lum * lum)) * 255);
      }
      continue;
    }
    const r = (data[i * 3] ?? 0) / 255;
    const g = (data[i * 3 + 1] ?? 0) / 255;
    const b = (data[i * 3 + 2] ?? 0) / 255;
    const c = hsv(r, g, b);
    const lum = 0.3 * r + 0.59 * g + 0.11 * b;
    let dye: readonly number[] | null = null;
    let scale = lum;
    if (c.h > 0.36 && c.h < 0.5 && c.s > 0.35 && c.v > 0.12) {
      dye = DYE.cardigan;
      scale = lum / (0.3 * 0.5 + 0.59 * 0.28 + 0.11 * 0.48);
    } else if (olive[i] === 1 || (nearShoe[i] === 1 && c.s < 0.3 && c.v > 0.5)) {
      dye = DYE.paw;
    } else if (c.h > 0.07 && c.h < 0.16 && c.s > 0.2 && c.s < 0.6 && c.v > 0.4) {
      dye = DYE.trousers;
      scale = (lum * 0.55) / 0.6;
    } else if (c.s < 0.22 && c.v > 0.18 && c.v < 0.92) {
      dye = DYE.fur;
    }
    if (dye === null) continue;
    for (let k = 0; k < 3; k += 1) {
      out[i * 3 + k] = Math.round(Math.min(1, Math.max(0, scale * (dye[k] ?? 1))) * 255);
    }
  }
  paintHeadBack(doc, out, width, height);
  const ramp = paintRamp(out, width, height, feet);
  const webp = await sharp(out, { raw: { width, height, channels: 3 } })
    .webp({ quality: 88 })
    .toBuffer();
  return { image: new Uint8Array(webp), ramp };
}

/** How high the Boss's paws are cut: a little above the trainers, so the ankle tucks into the trouser cuff. */
const PAW_SHARE = 0.085;

async function rawRgb(doc: Document): Promise<{ rgb: Uint8Array; width: number; height: number }> {
  const image = doc.getRoot().listTextures()[0]?.getImage();
  if (image === null || image === undefined) throw new Error('the Boss has no colour map');
  const { data, info } = await sharp(image)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { rgb: new Uint8Array(data), width: info.width, height: info.height };
}

async function main(): Promise<void> {
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
  const doc = await io.readBinary(readFileSync(FROM));
  const boss = await io.readBinary(readFileSync(FEET_FROM));
  await doc.transform(dequantize());
  await boss.transform(dequantize());
  const texture = doc.getRoot().listTextures()[0];
  const image = texture?.getImage();
  if (texture === undefined || image === null || image === undefined)
    throw new Error('no colour map');
  const dyed = await redye(image, doc);
  texture.setImage(dyed.image).setMimeType('image/webp');
  const shoes = removeShoes(doc, SHOE_SHARE);
  const { rgb, width, height } = await rawRgb(boss);
  const paws = fitFeet(doc, boss, bossFeet(boss, PAW_SHARE, rgb, width, height), dyed.ramp);
  await doc.transform(prune(), quantize());
  writeFileSync(TO, await io.writeBinary(doc));
  console.log(
    `wrote ${TO}: re-dyed, ${String(shoes)} trainer triangles out, ${String(paws)} paw triangles in`,
  );
}

void main();
