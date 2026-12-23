/**
 * Fills the empty space between a texture's patches with the colour beside it.
 *
 * The models' textures are black wherever no triangle lies. The full model
 * never reaches there; the far copy, simplified to a tenth of the triangles
 * and shrunk to 256 px, does, and showed it as black slits down every seam
 * (22 December). What is a patch and what is not is read off the full
 * model's own triangles, because a dark shoe is as black as a gap.
 *
 * Plain arithmetic on the original, so the same model gives the same bytes.
 */

import type { Document } from '@gltf-transform/core';

/** Every pixel some triangle of the document's texture layout covers, 1 or 0. */
export function coveredPixels(doc: Document, width: number, height: number): Uint8Array {
  const covered = new Uint8Array(width * height);
  for (const mesh of doc.getRoot().listMeshes())
    for (const prim of mesh.listPrimitives()) {
      const uv = prim.getAttribute('TEXCOORD_0');
      const indices = prim.getIndices();
      if (uv === null) continue;
      const count = indices?.getCount() ?? uv.getCount();
      const corner = (i: number): Point => {
        const [u = 0, v = 0] = uv.getElement(indices === null ? i : indices.getScalar(i), []);
        return [u * width, v * height];
      };
      for (let i = 0; i + 2 < count; i += 3)
        coverTriangle(covered, width, height, corner(i), corner(i + 1), corner(i + 2));
    }
  return covered;
}

type Point = readonly [number, number];

function coverTriangle(
  covered: Uint8Array,
  width: number,
  height: number,
  a: Point,
  b: Point,
  c: Point,
): void {
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (Math.abs(area) < 1e-9) return;
  const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
  const x1 = Math.min(width - 1, Math.floor(Math.max(a[0], b[0], c[0])));
  const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
  const y1 = Math.min(height - 1, Math.floor(Math.max(a[1], b[1], c[1])));
  for (let y = y0; y <= y1; y += 1)
    for (let x = x0; x <= x1; x += 1) {
      /* By its middle: an edge pixel half in the gap already holds some of the gap's black. */
      const [px, py] = [x + 0.5, y + 0.5];
      const u = ((px - a[0]) * (c[1] - a[1]) - (py - a[1]) * (c[0] - a[0])) / area;
      const v = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / area;
      if (u >= 0 && v >= 0 && u + v <= 1) covered[y * width + x] = 1;
    }
}

/** Pixels in from a patch's edge that are taken for gap: compression smears the black that far. */
const EDGE_PX = 2;

/**
 * `rgb` with every pixel outside the patches given the colour of the nearest
 * one inside, spreading a pixel at a time.
 */
export function fillGutters(
  rgb: Uint8Array,
  covered: Uint8Array,
  width: number,
  height: number,
): Uint8Array {
  const out = Uint8Array.from(rgb);
  let inside = covered;
  for (let step = 0; step < EDGE_PX; step += 1) inside = eroded(inside, width, height);
  const known = Uint8Array.from(inside);
  let front: number[] = [];
  for (let i = 0; i < known.length; i += 1) if (known[i] === 1) front.push(i);
  while (front.length > 0) {
    const next: number[] = [];
    for (const from of front)
      for (const to of beside(from, width, height)) {
        if (known[to] === 1) continue;
        known[to] = 1;
        for (let k = 0; k < 3; k += 1) out[to * 3 + k] = out[from * 3 + k] ?? 0;
        next.push(to);
      }
    front = next;
  }
  return out;
}

function beside(i: number, width: number, height: number): number[] {
  const x = i % width;
  const y = (i - x) / width;
  const out: number[] = [];
  if (x > 0) out.push(i - 1);
  if (x < width - 1) out.push(i + 1);
  if (y > 0) out.push(i - width);
  if (y < height - 1) out.push(i + width);
  return out;
}

function eroded(mask: Uint8Array, width: number, height: number): Uint8Array {
  return mask.map((on, i) =>
    on === 1 && beside(i, width, height).every((next) => mask[next] === 1) ? 1 : 0,
  );
}
