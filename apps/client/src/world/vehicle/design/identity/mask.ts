/**
 * A light signature as a texture: the drawing rasterised into a grey mask,
 * for a sourced lamp lens that already has UVs across its face (u from the
 * lamp's inner edge outwards, v from its foot up). Used as the lens
 * material's `emissiveMap`, it lights the maker's shape and nothing else.
 */

import { DataTexture, LinearFilter, RGBAFormat, type Vector2 } from 'three';
import type { LightSignature } from '@roomate/content';
import type { Slot } from '../materials.ts';
import { lampDrawing } from './signatures.ts';

function inside(x: number, y: number, ring: readonly Vector2[]): boolean {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const a = ring[i];
    const b = ring[j];
    if (a === undefined || b === undefined) continue;
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

/**
 * The parts of a maker's cluster that use `slots`, white on black, `size`
 * pixels across and as tall as the lamp's shape needs.
 */
export function signatureMask(
  signature: LightSignature,
  end: 'head' | 'tail',
  slots: readonly (Slot | 'indicator')[],
  aspect: number,
  size = 128,
): DataTexture {
  const w = 1;
  const h = 1 / aspect;
  const parts = lampDrawing(signature, end, w, h).filter((p) => slots.includes(p.slot));
  const height = Math.max(8, Math.round(size / aspect));
  const data = new Uint8Array(size * height * 4);
  for (let py = 0; py < height; py += 1) {
    for (let px = 0; px < size; px += 1) {
      const x = ((px + 0.5) / size) * w;
      const y = ((py + 0.5) / height) * h;
      let lit = false;
      for (const part of parts) {
        if (inside(x, y, part.contour) && !(part.holes ?? []).some((hole) => inside(x, y, hole))) {
          lit = true;
        }
      }
      const i = (py * size + px) * 4;
      const v = lit ? 255 : 0;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  const texture = new DataTexture(data, size, height, RGBAFormat);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
