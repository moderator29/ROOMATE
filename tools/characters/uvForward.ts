/**
 * How far forward (z, in the model's own units) each texel of a character's
 * colour map lies on the body, so paint can be told by where it is on them.
 * Spread a little past every seam, where filtering reads; NaN where nothing is.
 */

import type { Document } from '@gltf-transform/core';

/** Texels past a triangle's edge that are painted with it. */
const BLEED = 2;

type Corner = readonly [u: number, v: number, z: number];

export function forwardMap(document: Document, width: number, height: number): Float32Array {
  const out = new Float32Array(width * height).fill(Number.NaN);
  const primitives = document
    .getRoot()
    .listMeshes()
    .flatMap((mesh) => mesh.listPrimitives());
  for (const primitive of primitives) {
    const at = primitive.getAttribute('POSITION');
    const uv = primitive.getAttribute('TEXCOORD_0');
    const index = primitive.getIndices();
    if (at === null || uv === null || index === null) continue;
    const corner = (i: number): Corner => {
      const vertex = index.getScalar(i);
      const [u = 0, v = 0] = uv.getElement(vertex, []);
      return [u * width, v * height, at.getElement(vertex, [])[2] ?? 0];
    };
    for (let i = 0; i + 2 < index.getCount(); i += 3)
      fill(out, width, height, corner(i), corner(i + 1), corner(i + 2));
  }
  return out;
}

function fill(
  out: Float32Array,
  width: number,
  height: number,
  [ax, ay, az]: Corner,
  [bx, by, bz]: Corner,
  [cx, cy, cz]: Corner,
): void {
  const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
  if (area === 0) return;
  /* Each side's weight at BLEED texels outside it. */
  const least = [
    Math.hypot(cx - bx, cy - by),
    Math.hypot(ax - cx, ay - cy),
    Math.hypot(bx - ax, by - ay),
  ].map((side) => (-BLEED * side) / Math.abs(area));
  const [leastA = 0, leastB = 0, leastC = 0] = least;
  const from = (v: number): number => Math.max(0, Math.floor(v) - BLEED);
  const to = (v: number, limit: number): number => Math.min(limit - 1, Math.ceil(v) + BLEED);
  for (let y = from(Math.min(ay, by, cy)); y <= to(Math.max(ay, by, cy), height); y += 1) {
    for (let x = from(Math.min(ax, bx, cx)); x <= to(Math.max(ax, bx, cx), width); x += 1) {
      const px = x + 0.5 - ax;
      const py = y + 0.5 - ay;
      const b = (px * (cy - ay) - (cx - ax) * py) / area;
      const c = ((bx - ax) * py - px * (by - ay)) / area;
      const a = 1 - b - c;
      if (a < leastA || b < leastB || c < leastC) continue;
      const slot = y * width + x;
      const inside = a >= 0 && b >= 0 && c >= 0;
      if (inside || Number.isNaN(out[slot])) out[slot] = a * az + b * bz + c * cz;
    }
  }
}
