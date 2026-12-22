/**
 * The interior kit's floors, generated rather than downloaded.
 *
 * One tiling colour map per floor material in `FLOOR_SURFACES`: oak boards
 * with staggered end joints and a grain, porcelain tiles in a grout, stone
 * in two colours laid like a board game,
 * terrazzo and clinical vinyl flecked, a poured floor clouded. Same idea as
 * `world/detailMap.ts`: no bytes on the first load, a few milliseconds at
 * start-up, and a seeded hash rather than `Math.random`, so every device
 * lays the same floor and a screenshot taken twice looks the same twice.
 */

import {
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  UnsignedByteType,
} from 'three';
import { FLOOR_SURFACES, type FloorSurface, type FloorSurfaceDef } from '@roomate/content';

/** Pixels along each side of a map. */
const SIZE = 512;

/** A stable value in 0..1 for two integers and a salt. */
function hash(a: number, b: number, salt: number): number {
  let h = 2_166_136_261 ^ salt;
  h = Math.imul(h ^ a, 16_777_619);
  h = Math.imul(h ^ b, 16_777_619);
  h ^= h >>> 13;
  h = Math.imul(h, 1_274_126_177);
  return ((h >>> 0) % 65_536) / 65_536;
}

/** Each lattice's values, once: a map asks for the same few thousand a million times over. */
const lattices = new Map<number, Float32Array>();

function latticeOf(cells: number, salt: number): Float32Array {
  const key = cells * 1_000 + salt;
  const known = lattices.get(key);
  if (known !== undefined) return known;
  const made = new Float32Array(cells * cells);
  for (let j = 0; j < cells; j += 1) {
    for (let i = 0; i < cells; i += 1) made[j * cells + i] = hash(i, j, salt);
  }
  lattices.set(key, made);
  return made;
}

/** Smooth value noise on a wrapping lattice of `cells` cells. */
function noise(u: number, v: number, cells: number, salt: number): number {
  const x = u * cells;
  const y = v * cells;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = x - x0;
  const ty = y - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const lattice = latticeOf(cells, salt);
  const left = ((x0 % cells) + cells) % cells;
  const right = (left + 1) % cells;
  const upper = (((y0 % cells) + cells) % cells) * cells;
  const lower = (upper + cells) % (cells * cells);
  const a = lattice[upper + left] ?? 0;
  const c = lattice[lower + left] ?? 0;
  const top = a + ((lattice[upper + right] ?? 0) - a) * sx;
  const bottom = c + ((lattice[lower + right] ?? 0) - c) * sx;
  return top + (bottom - top) * sy;
}

/**
 * The world span one map covers, in metres: a whole number of modules, so
 * the pattern tiles without a seam.
 */
export function floorSpan(def: FloorSurfaceDef): number {
  switch (def.pattern) {
    case 'planks':
      return def.module[1] * 2;
    case 'tiles':
    case 'checks':
      return def.module[0] * 4;
    case 'flecks':
      return 1.6;
    case 'cloud':
      return def.module[0] * 2;
  }
}

/** How light or dark this pixel is against the mean, and whether it is a seam. */
function shade(def: FloorSurfaceDef, u: number, v: number): { tone: number; seam: number } {
  const span = floorSpan(def);
  switch (def.pattern) {
    case 'planks': {
      // Boards run along v. Each column of boards has its own end-joint offset.
      const across = Math.max(1, Math.round(span / def.module[0]));
      const column = Math.floor(u * across);
      const inBoard = u * across - column;
      const offset = hash(column, 7, 11) * 0.5;
      const along = (v + offset) % 1;
      const piece = Math.floor(along * 2);
      const inPiece = along * 2 - piece;
      const boardTone = (hash(column, piece, 3) - 0.5) * 2 * def.variation;
      // Grain: long streaks along the board, broken up a little.
      const grain =
        (noise(inBoard * 0.6 + column * 0.37, v * 0.25, 24, column + 5) - 0.5) * 0.16 +
        (noise(u * 40, v * 3, 64, 9) - 0.5) * 0.06;
      const edge = Math.min(inBoard, 1 - inBoard) * (span / across);
      const end = Math.min(inPiece, 1 - inPiece) * (span / 2);
      const seam = edge < 0.0035 || end < 0.003 ? 1 : 0;
      return { tone: boardTone + grain, seam };
    }
    case 'tiles': {
      const count = 4;
      const cu = Math.floor(u * count);
      const cv = Math.floor(v * count);
      const iu = u * count - cu;
      const iv = v * count - cv;
      const grout = Math.min(iu, 1 - iu, iv, 1 - iv) * def.module[0];
      const tone = (hash(cu, cv, 5) - 0.5) * 2 * def.variation + (noise(u, v, 32, 2) - 0.5) * 0.05;
      return { tone, seam: grout < 0.0028 ? 1 : 0 };
    }
    case 'checks': {
      /* Two stones laid turn and turn about, each square its own cut: veined, and dulled where it is walked on. */
      const count = 4;
      const cu = Math.floor(u * count);
      const cv = Math.floor(v * count);
      const iu = u * count - cu;
      const iv = v * count - cv;
      const turned = hash(cu, cv, 21) > 0.5;
      const [a, b] = turned ? [u, v] : [v, u];
      const vein = Math.abs(noise(a + noise(u, v, 8, 22) * 0.22, b, 8, 23 + cu) - 0.5);
      const edge = Math.min(iu, 1 - iu, iv, 1 - iv) * def.module[0];
      const dark = (cu + cv) % 2;
      const tone =
        (hash(cu, cv, 5) - 0.5) * 2 * def.variation +
        (noise(u, v, 16, 24) - 0.5) * 0.09 +
        (noise(u, v, 128, 6) - 0.5) * 0.04 +
        (vein < 0.018 ? (dark === 1 ? 0.16 : -0.09) : 0) -
        (edge < 0.0032 ? 0.3 : edge < 0.007 ? 0.07 : 0);
      return { tone, seam: dark };
    }
    case 'flecks': {
      const cells = Math.round(span / def.module[0]);
      const cu = Math.floor(u * cells);
      const cv = Math.floor(v * cells);
      const pick = hash(cu, cv, 13);
      const iu = u * cells - cu - 0.5;
      const iv = v * cells - cv - 0.5;
      const inFleck = iu * iu + iv * iv < 0.09;
      const cloud = (noise(u, v, 6, 4) - 0.5) * 2 * def.variation;
      if (inFleck && pick < 0.16) return { tone: cloud, seam: 1 };
      if (inFleck && pick > 0.9) return { tone: cloud + 0.14, seam: 0 };
      return { tone: cloud + (noise(u, v, 128, 6) - 0.5) * 0.03, seam: 0 };
    }
    case 'cloud': {
      const tone =
        (noise(u, v, 4, 1) - 0.5) * 2 * def.variation +
        (noise(u, v, 16, 2) - 0.5) * def.variation +
        (noise(u, v, 128, 3) - 0.5) * 0.04;
      return { tone, seam: 0 };
    }
  }
}

/** Builds one material's colour map. */
function buildMap(def: FloorSurfaceDef): DataTexture {
  const base = new Color(def.base).convertLinearToSRGB();
  const detail = new Color(def.detail).convertLinearToSRGB();
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const { tone, seam } = shade(def, (x + 0.5) / SIZE, (y + 0.5) / SIZE);
      const from = seam > 0 ? detail : base;
      const lift = 1 + tone;
      const i = (y * SIZE + x) * 4;
      data[i] = Math.min(255, Math.max(0, from.r * lift * 255));
      data[i + 1] = Math.min(255, Math.max(0, from.g * lift * 255));
      data[i + 2] = Math.min(255, Math.max(0, from.b * lift * 255));
      data[i + 3] = 255;
    }
  }
  const texture = new DataTexture(data, SIZE, SIZE, RGBAFormat, UnsignedByteType);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

const maps = new Map<FloorSurface, DataTexture>();

/** The colour map for a floor material, built the first time it is asked for. */
export function floorMap(surface: FloorSurface): DataTexture {
  const found = maps.get(surface);
  if (found) return found;
  const built = buildMap(FLOOR_SURFACES[surface]);
  maps.set(surface, built);
  lattices.clear();
  return built;
}
