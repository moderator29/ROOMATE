/**
 * The showroom's street: asphalt with grain, lane paint, kerbs and a row of
 * tall blocks either side with lit windows, so a car is shot in a city and
 * never against a void. A harness set, not the game's street (Lanes 2 and
 * 21 build that); it exists to judge the cars beside the references.
 */

import {
  DataTexture,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
} from 'three';

/** A small seeded generator, so every shot of the set is the same. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function texture(
  size: number,
  painter: (x: number, y: number) => [number, number, number],
): DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const [r, g, b] = painter(x, y);
      const i = (y * size + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  const t = new DataTexture(data, size, size, RGBAFormat);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** Asphalt: grey with aggregate grain and the odd darker patch. */
export function asphalt(): DataTexture {
  const rand = seeded(7);
  return texture(256, (x, y) => {
    const grain = rand() * 26 - 13;
    const patch = Math.sin(x * 0.05) * Math.cos(y * 0.04) * 6;
    const v = Math.max(0, Math.min(255, 86 + grain + patch));
    return [v, v, v * 1.02];
  });
}

/** A façade: a grid of windows, some lit warm, some cool, most dark. */
export function facade(lit: boolean): DataTexture {
  const rand = seeded(lit ? 21 : 22);
  const cells = 16;
  const size = 256;
  const cell = size / cells;
  const state: number[] = [];
  for (let i = 0; i < cells * cells; i += 1) state.push(rand());
  return texture(size, (x, y) => {
    const cx = Math.floor(x / cell);
    const cy = Math.floor(y / cell);
    const inX = (x % cell) / cell;
    const inY = (y % cell) / cell;
    const glass = inX > 0.12 && inX < 0.88 && inY > 0.18 && inY < 0.86;
    if (!glass) return lit ? [28, 30, 36] : [118, 122, 128];
    const s = state[cy * cells + cx] ?? 0;
    if (lit) {
      if (s > 0.72) return [255, 214, 150];
      if (s > 0.6) return [190, 220, 255];
      return [18, 22, 30];
    }
    return s > 0.5 ? [70, 88, 104] : [96, 116, 132];
  });
}
