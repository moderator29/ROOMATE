/**
 * The road kit's default textures, generated at load instead of downloaded.
 *
 * Asphalt with its stones, concrete slabs with their joints, granite kerb,
 * tactile blisters, grass, and one shared noise map for everything that
 * varies over the city (tone, patches, puddles, worn paint). Each is a
 * small tiling `DataTexture` built from a seeded hash, so every device grinds
 * the same street and the first load carries no image bytes for the road.
 *
 * This is the stand-in for Lane 2's CC0 material sets (Poly Haven, ambientCG,
 * KTX2, streamed after first load): `roadMaterials.ts` takes a set through
 * one hook, and the generated set is only what it uses until one arrives.
 * The look the numbers aim at is in `packages/content/src/road/surface.ts`.
 *
 * Generation is pure arithmetic over typed arrays (`*Pixels` functions are
 * tested without a renderer); only `toTexture` touches three.js.
 */

import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  type Texture,
  UnsignedByteType,
} from 'three';
import { ASPHALT, KERB_STONE, PAVEMENT, PAVING, TACTILE, VERGE } from '@roomate/content';

/** A stable 0..1 for an integer lattice point, wrapped to `period`. */
function lattice(x: number, y: number, period: number, salt: number): number {
  let h = 2_166_136_261 ^ salt;
  h = Math.imul(h ^ (((x % period) + period) % period), 16_777_619);
  h = Math.imul(h ^ (((y % period) + period) % period), 16_777_619);
  h ^= h >>> 13;
  h = Math.imul(h, 1_274_126_177);
  h ^= h >>> 16;
  return (h >>> 0) / 4_294_967_296;
}

const ease = (t: number): number => t * t * (3 - 2 * t);

/** Tileable value noise at (u, v) in 0..1, `cells` lattice cells across. */
function valueNoise(u: number, v: number, cells: number, salt: number): number {
  const x = u * cells;
  const y = v * cells;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = ease(x - x0);
  const fy = ease(y - y0);
  const a = lattice(x0, y0, cells, salt);
  const b = lattice(x0 + 1, y0, cells, salt);
  const c = lattice(x0, y0 + 1, cells, salt);
  const d = lattice(x0 + 1, y0 + 1, cells, salt);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/** Fractal noise, tileable, 0..1. */
function fbm(u: number, v: number, cells: number, octaves: number, salt: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let c = cells;
  for (let o = 0; o < octaves; o += 1) {
    sum += valueNoise(u, v, c, salt + o * 97) * amp;
    norm += amp;
    amp *= 0.5;
    c *= 2;
  }
  return sum / norm;
}

/** An sRGB hex as 0..255 channels. */
function rgb(hex: string): readonly [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const clamp255 = (v: number): number => Math.max(0, Math.min(255, Math.round(v)));

/** Albedo, roughness (in green, as three reads it) and height, at one size. */
export interface SurfacePixels {
  readonly size: number;
  readonly albedo: Uint8Array;
  readonly rough: Uint8Array;
  readonly height: Float32Array;
}

function blank(size: number): SurfacePixels {
  return {
    size,
    albedo: new Uint8Array(size * size * 4),
    rough: new Uint8Array(size * size * 4),
    height: new Float32Array(size * size),
  };
}

function put(
  px: SurfacePixels,
  i: number,
  colour: readonly [number, number, number],
  k: number,
  rough: number,
  height: number,
): void {
  px.albedo[i * 4] = clamp255(colour[0] * k);
  px.albedo[i * 4 + 1] = clamp255(colour[1] * k);
  px.albedo[i * 4 + 2] = clamp255(colour[2] * k);
  px.albedo[i * 4 + 3] = 255;
  px.rough[i * 4] = 255;
  px.rough[i * 4 + 1] = clamp255(rough * 255);
  px.rough[i * 4 + 2] = 255;
  px.rough[i * 4 + 3] = 255;
  px.height[i] = height;
}

const mix3 = (
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): [number, number, number] => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/**
 * Asphalt: dark binder, a scatter of light and dark stones, a little fine
 * mottling. The stones stand up out of the binder in the height, so the
 * surface glints at a low sun and in the wet.
 */
/** One colour and no relief: what a surface wears for the moment before its own maps. */
export function plainPixels(colour: string): SurfacePixels {
  const px = blank(1);
  px.albedo.set([...rgb(colour), 255]);
  px.rough.set([235, 235, 235, 255]);
  return px;
}

export function asphaltPixels(size = 512): SurfacePixels {
  const px = blank(size);
  const base = rgb(ASPHALT.base);
  const light = rgb(ASPHALT.aggregateLight);
  const dark = rgb(ASPHALT.aggregateDark);
  /* Stones about two pixels across; a whole number of cells so the tile wraps. */
  const chips = Math.round(size / 2.2);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const v = y / size;
      const i = y * size + x;
      const mottle = fbm(u, v, 16, 4, 11);
      /* Stones: a coarse lattice of chips, each a few pixels, each its own tone. */
      const chip = valueNoise(u, v, chips, 23);
      const pick = lattice(Math.floor(u * chips), Math.floor(v * chips), chips, 41);
      let colour: readonly [number, number, number] = base;
      let height = 0.35 + mottle * 0.2;
      let rough = ASPHALT.roughness;
      if (chip > 0.67) {
        const tone = pick;
        colour = tone > 0.55 ? mix3(base, light, 0.15 + tone * 0.3) : mix3(base, dark, 0.45);
        height = 0.55 + (chip - 0.67) * 1.4;
        rough = ASPHALT.roughness - 0.15;
      }
      const grain = 0.93 + lattice(x, y, size, 7) * 0.1;
      put(px, i, colour, (0.86 + mottle * 0.28) * grain, rough, height);
    }
  }
  return px;
}

/**
 * Concrete slabs, 4 by 4 to a tile, each a slightly different shade, with
 * recessed joints and a softened arris either side of them.
 */
export function pavingPixels(size = 512): SurfacePixels {
  const px = blank(size);
  const base = rgb(PAVING.base);
  const joint = rgb(PAVING.joint);
  const slabs = Math.round(PAVING.tile / PAVEMENT.slab);
  const per = size / slabs;
  const jointPx = Math.max(1.2, (PAVEMENT.joint / PAVING.tile) * size * 1.6);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = y * size + x;
      const u = x / size;
      const v = y / size;
      const sx = Math.floor(x / per);
      const sy = Math.floor(y / per);
      const fx = x - sx * per;
      const fy = y - sy * per;
      const edge = Math.min(fx, fy, per - 1 - fx, per - 1 - fy);
      const tint = 1 + (lattice(sx, sy, slabs, 5) - 0.5) * 2 * PAVING.slabSpread;
      const grit = fbm(u, v, 32, 3, 17);
      const pores = lattice(x, y, size, 29) > 0.985 ? 0.75 : 1;
      if (edge < jointPx) {
        put(px, i, joint, 0.9 + grit * 0.2, 0.95, 0.0);
        continue;
      }
      const arris = Math.min(1, (edge - jointPx) / 3);
      const k = tint * (0.9 + grit * 0.18) * pores * (0.92 + 0.08 * arris);
      put(
        px,
        i,
        base,
        k,
        PAVING.roughness + (1 - arris) * 0.05,
        0.6 + arris * 0.4 - (1 - grit) * 0.08,
      );
    }
  }
  return px;
}

/** Granite: a pale ground speckled with mica-light and hornblende-dark grains. */
export function kerbStonePixels(size = 256): SurfacePixels {
  const px = blank(size);
  const base = rgb(KERB_STONE.base);
  const light = rgb(KERB_STONE.speckleLight);
  const dark = rgb(KERB_STONE.speckleDark);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = y * size + x;
      const u = x / size;
      const v = y / size;
      const cloud = fbm(u, v, 8, 3, 3);
      const grain = lattice(x, y, size, 13);
      let colour: readonly [number, number, number] = base;
      let rough = KERB_STONE.roughness;
      if (grain > 0.9) {
        colour = mix3(base, light, 0.7);
        rough -= 0.25;
      } else if (grain < 0.12) colour = mix3(base, dark, 0.65);
      put(px, i, colour, 0.9 + cloud * 0.2, rough, 0.5 + cloud * 0.3 + (grain - 0.5) * 0.1);
    }
  }
  return px;
}

/** Tactile paving: buff slabs, blisters on a square grid, raised in the height. */
export function tactilePixels(size = 256): SurfacePixels {
  const px = blank(size);
  const base = rgb(TACTILE.base);
  const grid = 6;
  const cell = size / grid;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = y * size + x;
      const cx = ((x % cell) - cell / 2) / (cell / 2);
      const cy = ((y % cell) - cell / 2) / (cell / 2);
      const r = Math.hypot(cx, cy);
      const blister = r < 0.55 ? Math.sqrt(1 - (r / 0.55) ** 2) : 0;
      const edge = Math.min(x, y, size - 1 - x, size - 1 - y);
      const grit = fbm(x / size, y / size, 16, 2, 31);
      const k = (edge < 2 ? 0.6 : 1) * (0.9 + grit * 0.15) * (1 + blister * 0.08);
      put(px, i, base, k, TACTILE.roughness - blister * 0.15, edge < 2 ? 0 : 0.3 + blister * 0.7);
    }
  }
  return px;
}

/** Grass: two greens in blades of noise, never a flat field. */
export function vergePixels(size = 256): SurfacePixels {
  const px = blank(size);
  const base = rgb(VERGE.base);
  const tip = rgb(VERGE.tip);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = y * size + x;
      const u = x / size;
      const v = y / size;
      const blades = valueNoise(u * 1.0, v * 0.35, 96, 3);
      const clump = fbm(u, v, 6, 3, 9);
      const colour = mix3(base, tip, Math.max(0, blades * 0.8 + clump * 0.4 - 0.3));
      put(px, i, colour, 0.8 + clump * 0.35, VERGE.roughness, blades * 0.6 + clump * 0.4);
    }
  }
  return px;
}

/**
 * The shared world noise: four independent tiling fields, one per channel,
 * read in world space by the surface shader (tone, puddles, wear, paint).
 */
export function worldNoisePixels(size = 256): Uint8Array {
  const out = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const v = y / size;
      const i = (y * size + x) * 4;
      out[i] = clamp255(fbm(u, v, 4, 4, 101) * 255);
      out[i + 1] = clamp255(fbm(u, v, 8, 4, 202) * 255);
      out[i + 2] = clamp255(fbm(u, v, 24, 3, 303) * 255);
      out[i + 3] = clamp255(fbm(u, v, 64, 2, 404) * 255);
    }
  }
  return out;
}

/** A tangent-space normal map from a height field, wrapping at the edges. */
export function normalPixels(height: Float32Array, size: number, strength: number): Uint8Array {
  const out = new Uint8Array(size * size * 4);
  const at = (x: number, y: number): number =>
    height[((y + size) % size) * size + ((x + size) % size)] ?? 0;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      out[i] = clamp255((-dx / l) * 127.5 + 127.5);
      out[i + 1] = clamp255((dy / l) * 127.5 + 127.5);
      out[i + 2] = clamp255((1 / l) * 127.5 + 127.5);
      out[i + 3] = 255;
    }
  }
  return out;
}

export function toTexture(
  data: Uint8Array,
  size: number,
  colour: boolean,
  metresPerTile: number,
): Texture {
  const texture = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
  /* The kit's UVs are in metres; one tile covers `metresPerTile`. */
  texture.repeat.set(1 / metresPerTile, 1 / metresPerTile);
  texture.needsUpdate = true;
  return texture;
}

/** The three maps of a generated surface, as textures. */
export interface SurfaceMaps {
  readonly map: Texture;
  readonly roughnessMap: Texture;
  readonly normalMap: Texture;
}

export function surfaceMaps(
  px: SurfacePixels,
  metresPerTile: number,
  normalStrength: number,
): SurfaceMaps {
  return {
    map: toTexture(px.albedo, px.size, true, metresPerTile),
    roughnessMap: toTexture(px.rough, px.size, false, metresPerTile),
    normalMap: toTexture(
      normalPixels(px.height, px.size, normalStrength * 6),
      px.size,
      false,
      metresPerTile,
    ),
  };
}

/**
 * A gully grate seen from above: a cast frame, a ladder of slots, the dark
 * of the drain beneath. One tile is one grate.
 */
export function gratePixels(size = 128): SurfacePixels {
  const px = blank(size);
  const iron = rgb('#4d4b48');
  const hole = rgb('#0e0e0f');
  const frame = Math.round(size * 0.08);
  const slots = 9;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = y * size + x;
      const rust = fbm(x / size, y / size, 6, 3, 61);
      const inFrame = x < frame || y < frame || x >= size - frame || y >= size - frame;
      const slotPhase = ((x - frame) / (size - 2 * frame)) * slots;
      const inSlot = !inFrame && slotPhase % 1 > 0.42 && y > frame * 1.6 && y < size - frame * 1.6;
      if (inSlot) put(px, i, hole, 1, 0.9, 0);
      else put(px, i, iron, 0.85 + rust * 0.35, 0.5 + rust * 0.3, inFrame ? 0.7 : 1);
    }
  }
  return px;
}

/** A round manhole cover: a raised ring, a grid of studs, a worn centre. */
export function coverPixels(size = 128): SurfacePixels {
  const px = blank(size);
  const iron = rgb('#555350');
  const rim = rgb('#3a3937');
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = y * size + x;
      const u = (x + 0.5) / size - 0.5;
      const v = (y + 0.5) / size - 0.5;
      const r = Math.hypot(u, v) * 2;
      const wear = fbm(x / size, y / size, 5, 3, 71);
      if (r > 0.94) {
        put(px, i, rim, 0.9, 0.7, 0.2);
        continue;
      }
      const ring = r > 0.82 && r < 0.88;
      const stud =
        r < 0.8 && Math.abs(((u * 16) % 1) - 0.5) < 0.14 && Math.abs(((v * 16) % 1) - 0.5) < 0.14;
      const polish = 1 - r * 0.4;
      put(
        px,
        i,
        iron,
        (0.8 + wear * 0.3) * (stud || ring ? 1.18 : 1),
        0.55 - polish * 0.2,
        stud || ring ? 1 : 0.6,
      );
    }
  }
  return px;
}
