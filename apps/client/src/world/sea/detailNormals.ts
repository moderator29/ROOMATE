/**
 * The water's small ripples: a tileable normal texture made once on the
 * CPU, so there is nothing to download and nothing to decode.
 *
 * The height field is a sum of sine waves whose frequencies are whole
 * numbers of cycles across the tile, which is what makes it repeat without
 * a seam; the seeded generator keeps it the same on every device.
 */

import {
  DataTexture,
  LinearMipmapLinearFilter,
  LinearFilter,
  NoColorSpace,
  RGBAFormat,
  RepeatWrapping,
  UnsignedByteType,
} from 'three';

/** Mulberry32: small, seeded, and the same everywhere. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Ripple {
  readonly fx: number;
  readonly fy: number;
  readonly amp: number;
  readonly phase: number;
}

/** The heights, 0-based row-major, side by side. Exported for the test. */
export function rippleHeights(side: number, count = 48, seed = 38): Float32Array {
  const random = seeded(seed);
  const ripples: Ripple[] = [];
  for (let i = 0; i < count; i += 1) {
    const radius = 2 + Math.floor(random() * 22);
    const angle = random() * Math.PI * 2;
    const fx = Math.round(Math.cos(angle) * radius);
    const fy = Math.round(Math.sin(angle) * radius);
    if (fx === 0 && fy === 0) continue;
    ripples.push({ fx, fy, amp: 1 / Math.hypot(fx, fy), phase: random() * Math.PI * 2 });
  }
  /* A whole number of waves fits the tile, so each has only `side` heights: looked up, not worked out. */
  const wave = new Float64Array(side);
  const heights = new Float64Array(side * side);
  for (const r of ripples) {
    for (let i = 0; i < side; i += 1)
      wave[i] = Math.sin((i / side) * Math.PI * 2 + r.phase) * r.amp;
    const across = ((r.fx % side) + side) % side;
    const down = ((r.fy % side) + side) % side;
    for (let y = 0; y < side; y += 1) {
      let i = (down * y) % side;
      for (let x = 0; x < side; x += 1) {
        const at = y * side + x;
        heights[at] = (heights[at] ?? 0) + (wave[i] ?? 0);
        i += across;
        if (i >= side) i -= side;
      }
    }
  }
  return Float32Array.from(heights);
}

export function makeDetailNormals(side = 256): DataTexture {
  const heights = rippleHeights(side);
  const at = (x: number, y: number): number =>
    heights[((y + side) % side) * side + ((x + side) % side)] ?? 0;
  const data = new Uint8Array(side * side * 4);
  const lift = side / 24;
  for (let y = 0; y < side; y += 1) {
    for (let x = 0; x < side; x += 1) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * lift;
      const dy = (at(x, y + 1) - at(x, y - 1)) * lift;
      const length = Math.hypot(dx, dy, 1);
      const i = (y * side + x) * 4;
      data[i] = Math.round(((-dx / length) * 0.5 + 0.5) * 255);
      data[i + 1] = Math.round(((-dy / length) * 0.5 + 0.5) * 255);
      data[i + 2] = Math.round(((1 / length) * 0.5 + 0.5) * 255);
      data[i + 3] = 255;
    }
  }
  const texture = new DataTexture(data, side, side, RGBAFormat, UnsignedByteType);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.colorSpace = NoColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
