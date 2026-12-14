/**
 * Leaves and grass, drawn once on a canvas: no download, no licence.
 *
 * A clipped hedge is thousands of small leaves catching light at different
 * angles, with dark gaps between clumps. That is what is drawn here, as a
 * luminance grain the kit's tint multiplies, and a normal map taken from the
 * same height field so the sun picks out the clumps. Lawn is the same idea,
 * finer and flatter.
 */

import { CanvasTexture, NoColorSpace, RepeatWrapping, type Texture } from 'three';

/** A small deterministic generator: the same hedge on every device. */
function random(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Leafy {
  readonly grain: Texture;
  readonly normal: Texture;
}

function heightField(
  size: number,
  seed: number,
  leaves: number,
  leafSize: number,
  depth: number,
): Float32Array {
  const rand = random(seed);
  const height = new Float32Array(size * size).fill(0.18);
  for (let i = 0; i < leaves; i += 1) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = leafSize * (0.6 + rand() * 0.8);
    const angle = rand() * Math.PI;
    const level = 0.35 + rand() * depth;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const reach = Math.ceil(r);
    for (let dy = -reach; dy <= reach; dy += 1) {
      for (let dx = -reach; dx <= reach; dx += 1) {
        /* An ellipse twice as long as it is wide: a leaf. */
        const u = (dx * ca + dy * sa) / r;
        const v = (-dx * sa + dy * ca) / (r * 0.5);
        const d = u * u + v * v;
        if (d > 1) continue;
        const x = (Math.floor(cx + dx) + size) % size;
        const y = (Math.floor(cy + dy) + size) % size;
        const value = level + (1 - d) * 0.25;
        const at = y * size + x;
        if (value > (height[at] ?? 0)) height[at] = value;
      }
    }
  }
  return height;
}

function texturesFrom(height: Float32Array, size: number, strength: number): Leafy {
  const grainCanvas = document.createElement('canvas');
  const normalCanvas = document.createElement('canvas');
  grainCanvas.width = grainCanvas.height = size;
  normalCanvas.width = normalCanvas.height = size;
  const g = grainCanvas.getContext('2d');
  const n = normalCanvas.getContext('2d');
  if (g === null || n === null) throw new Error('No 2D canvas for the leaf texture.');
  const grain = g.createImageData(size, size);
  const normal = n.createImageData(size, size);
  let mean = 0;
  for (const h of height) mean += h;
  mean /= height.length;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const at = y * size + x;
      const h = height[at] ?? 0;
      const v = Math.max(0, Math.min(255, Math.round((h / mean) * 128)));
      grain.data.set([v, v, v, 255], at * 4);
      const hx =
        (height[y * size + ((x + 1) % size)] ?? 0) -
        (height[y * size + ((x - 1 + size) % size)] ?? 0);
      const hy =
        (height[((y + 1) % size) * size + x] ?? 0) -
        (height[((y - 1 + size) % size) * size + x] ?? 0);
      const nx = -hx * strength;
      const ny = hy * strength;
      const len = Math.hypot(nx, ny, 1);
      normal.data.set(
        [
          ((nx / len) * 0.5 + 0.5) * 255,
          ((ny / len) * 0.5 + 0.5) * 255,
          ((1 / len) * 0.5 + 0.5) * 255,
          255,
        ],
        at * 4,
      );
    }
  }
  g.putImageData(grain, 0, 0);
  n.putImageData(normal, 0, 0);
  const wrap = (canvas: HTMLCanvasElement): Texture => {
    const texture = new CanvasTexture(canvas);
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.colorSpace = NoColorSpace;
    texture.anisotropy = 8;
    return texture;
  };
  return { grain: wrap(grainCanvas), normal: wrap(normalCanvas) };
}

let hedge: Leafy | null = null;
let lawn: Leafy | null = null;

/** Clipped-hedge leaves: about forty leaves a hand across in every metre. */
export function hedgeTexture(): Leafy {
  hedge ??= texturesFrom(heightField(256, 11, 2600, 7, 0.55), 256, 5);
  return hedge;
}

/** Mown grass: fine, flat, a little clumpy. */
export function lawnTexture(): Leafy {
  lawn ??= texturesFrom(heightField(256, 23, 9000, 3, 0.25), 256, 2.5);
  return lawn;
}
