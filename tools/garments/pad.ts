/**
 * Cloth to the edge of its picture, and past it.
 *
 *   pnpm exec tsx tools/garments/pad.ts <garment.glb>
 *
 * A lifted garment keeps the raccoon's own colour map, and round each island
 * of cloth lie scraps of what was next to it: fur, a grey ground. From across
 * a room the graphics card reads a smaller copy of the map, those scraps run
 * in over the edge, and every seam shows as a thin pale line. So every texel
 * no triangle covers, and the last one inside the edge, takes the colour of
 * the nearest cloth. The file is written over; its shape is not touched.
 */

import sharp from 'sharp';
import { glbIO, readBody } from './lib/skin.ts';

/** Texels each way round a point that paints a whole sheet. */
const DAB = 6;

const [file] = process.argv.slice(2);
if (file === undefined) throw new Error('pad.ts <garment.glb>');

const { uv, index, picture } = await readBody(file);
const { width, height } = picture;
const size = width * height;

/* The texels whose middles lie under a triangle. */
const cloth = new Uint8Array(size);

/** The sheets that close a collar and the cuffs are painted from one point: that keeps a dab round it. */
function dab([atX, atY]: readonly [number, number]): void {
  for (let y = Math.round(atY) - DAB; y <= Math.round(atY) + DAB; y += 1)
    for (let x = Math.round(atX) - DAB; x <= Math.round(atX) + DAB; x += 1)
      if (x >= 0 && y >= 0 && x < width && y < height) cloth[y * width + x] = 1;
}

for (let t = 0; t < index.length; t += 3) {
  const [a, b, c] = [0, 1, 2].map((k) => {
    const v = index[t + k] ?? 0;
    return [(uv[v * 2] ?? 0) * width - 0.5, (uv[v * 2 + 1] ?? 0) * height - 0.5] as const;
  });
  if (a === undefined || b === undefined || c === undefined) continue;
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  if (area === 0) {
    dab(a);
    continue;
  }
  const side = (p: typeof a, q: typeof a, x: number, y: number): boolean =>
    ((q[0] - p[0]) * (y - p[1]) - (x - p[0]) * (q[1] - p[1])) / area >= 0;
  const right = Math.min(width - 1, Math.floor(Math.max(a[0], b[0], c[0])));
  const bottom = Math.min(height - 1, Math.floor(Math.max(a[1], b[1], c[1])));
  for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))); y <= bottom; y += 1)
    for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))); x <= right; x += 1)
      if (side(a, b, x, y) && side(b, c, x, y) && side(c, a, x, y)) cloth[y * width + x] = 1;
}

/** The texels round one, on the map. */
function round(at: number): number[] {
  const x = at % width;
  const y = (at - x) / width;
  const out: number[] = [];
  if (x > 0) out.push(at - 1);
  if (x < width - 1) out.push(at + 1);
  if (y > 0) out.push(at - width);
  if (y < height - 1) out.push(at + width);
  return out;
}

/* Outwards from the cloth proper: each texel reached takes the colour it was reached from. */
const data = Uint8Array.from(picture.data);
const known = new Uint8Array(size);
const spread = (from: number[]): void => {
  for (let edge = from; edge.length > 0;) {
    const next: number[] = [];
    for (const at of edge)
      for (const to of round(at)) {
        if (known[to] === 1) continue;
        known[to] = 1;
        data.copyWithin(to * 4, at * 4, at * 4 + 4);
        next.push(to);
      }
    edge = next;
  }
};
const inner: number[] = [];
for (let at = 0; at < size; at += 1)
  if (cloth[at] === 1 && round(at).every((to) => cloth[to] === 1)) {
    known[at] = 1;
    inner.push(at);
  }
/* A strip too thin to have an inside keeps its own colours. */
for (let at = 0; at < size; at += 1)
  if (cloth[at] === 1 && known[at] !== 1 && round(at).every((to) => known[to] !== 1)) {
    known[at] = 1;
    inner.push(at);
  }
spread(inner);

const io = await glbIO();
const doc = await io.read(file);
const [map] = doc.getRoot().listTextures();
if (map === undefined) throw new Error(`${file} has no colour map.`);
map.setImage(
  await sharp(data, { raw: { width, height, channels: 4 } })
    .removeAlpha()
    .webp({ quality: 88 })
    .toBuffer(),
);
await io.write(file, doc);
console.log(`${file}: ${String(inner.length)} of ${String(size)} texels are cloth`);
