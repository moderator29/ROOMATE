/**
 * A tower facade, painted in code: colour, surface, relief and lit rooms.
 *
 * One tile is a few bays by a few storeys. Every pixel knows what it is —
 * wall, slab edge, frame, mullion, fin, balcony rail or glass — and each
 * map is written from that: the colour, a roughness and metalness pair so
 * glass mirrors the sky and stone does not, a height that becomes a normal
 * map so frames and fins catch the sun, and the rooms that light after
 * dark. Hashes, never `Math.random`, so every device paints the same city.
 *
 * Pure arrays, no canvas and no three.js, so a test can read a pixel.
 */

import type { TowerFacadeDef } from '@roomate/content';

/** Pixels on a side of one painted tile. */
export const FACADE_SIZE = 512;

export type FacadeMaterial = 'wall' | 'slab' | 'frame' | 'glass' | 'rail' | 'fin';

export interface FacadeMaps {
  readonly size: number;
  /** sRGB colour. */
  readonly colour: Uint8Array;
  /** R occlusion, G roughness, B metalness: three's own channel order. */
  readonly surface: Uint8Array;
  /** Tangent-space normal, from the relief. */
  readonly normal: Uint8Array;
  /** The rooms that light after dark, sRGB. */
  readonly glow: Uint8Array;
}

function hexToRgb(hex: string): readonly [number, number, number] {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function hash(a: number, b: number, salt: number): number {
  const h = Math.imul((a * 73_856_093) ^ (b * 19_349_663) ^ (salt * 83_492_791), 2_654_435_761);
  return ((h >>> 0) % 10_000) / 10_000;
}

const clamp = (v: number): number => Math.max(0, Math.min(255, Math.round(v)));

/** What a point in one bay-by-storey cell is, from 0..1 across and up. */
export function facadeMaterialAt(
  def: TowerFacadeDef,
  fx: number,
  fy: number,
  storey: number,
): FacadeMaterial {
  const slab = def.slab / storey;
  if (def.fin && (fx < 0.06 || fx > 0.94)) return 'fin';
  if (fy < slab) return 'slab';
  if (def.balcony && fy < slab + 0.3 && fx > 0.04 && fx < 0.96) return 'rail';
  const gw = def.glassWide;
  const gh = def.glassTall;
  const left = (1 - gw) / 2;
  const bottom = slab + (1 - slab - gh) * 0.45;
  const inX = fx >= left && fx <= 1 - left;
  const inY = fy >= bottom && fy <= bottom + gh;
  if (!inX || !inY) return 'wall';
  const frame = 0.028;
  if (
    fx < left + frame ||
    fx > 1 - left - frame ||
    fy < bottom + frame * 1.6 ||
    fy > bottom + gh - frame * 1.6
  )
    return 'frame';
  /* Curtain glass is divided: a mullion down the middle of a wide pane, a transom low down. */
  const mid = Math.abs(fx - 0.5) < 0.012 && def.bay > 2.4;
  const transom = def.glassMetal > 0.8 && Math.abs(fy - (bottom + gh * 0.18)) < 0.01;
  if (mid || transom) return 'frame';
  return 'glass';
}

const RELIEF: Readonly<Record<FacadeMaterial, number>> = {
  wall: 0.55,
  slab: 0.8,
  frame: 0.62,
  glass: 0.2,
  rail: 0.72,
  fin: 1,
};

/** Warm rooms, mostly; a few cool screens; never one colour repeated. */
const ROOM_LIGHTS: readonly (readonly [number, number, number])[] = [
  [255, 214, 150],
  [255, 226, 176],
  [255, 196, 120],
  [255, 236, 200],
  [214, 232, 255],
  [255, 206, 140],
];

/** The fallback for an empty table, which the tables below never are. */
const WARM_SHOP: readonly [number, number, number] = [242, 214, 168];

/** Warm shop light, and the goods on the shelves, by bay. */
const SHOP_TONES: readonly (readonly [number, number, number])[] = [
  [242, 214, 168],
  [236, 226, 206],
  [250, 222, 180],
  [226, 232, 236],
];
const GOODS: readonly (readonly [number, number, number])[] = [
  [196, 88, 64],
  [64, 118, 150],
  [222, 178, 72],
  [92, 140, 96],
  [176, 92, 140],
  [230, 230, 222],
];

/**
 * What is seen through a shop's glass: a lit back wall, shelves of goods in
 * rows, a ceiling strip light, and the darker shop floor. Read from 0..1
 * across and up the bay; the bay index varies the goods.
 */
export function shopInterior(
  bay: number,
  fx: number,
  fy: number,
): readonly [number, number, number] {
  const tone = SHOP_TONES[Math.floor(hash(bay, 0, 21) * SHOP_TONES.length)] ?? WARM_SHOP;
  if (fy > 0.8)
    return fy > 0.86 && fy < 0.89 ? [255, 250, 236] : [tone[0] * 0.9, tone[1] * 0.9, tone[2] * 0.9];
  if (fy < 0.22) return [tone[0] * 0.45, tone[1] * 0.42, tone[2] * 0.4];
  /* Three shelves of goods, a gap of wall between each. */
  const row = Math.floor((fy - 0.22) / 0.19);
  const inRow = ((fy - 0.22) / 0.19) % 1;
  if (inRow > 0.62) return [tone[0] * 0.62, tone[1] * 0.58, tone[2] * 0.54];
  const item = Math.floor(fx * 9);
  const good = GOODS[Math.floor(hash(bay * 9 + item, row, 23) * GOODS.length)] ?? WARM_SHOP;
  const shade = 0.75 + hash(bay * 9 + item, row, 29) * 0.25;
  /* Goods read as colour, never as a test card: halfway back to the shop's own light. */
  return [
    (good[0] * shade + tone[0] * 0.7) / 2,
    (good[1] * shade + tone[1] * 0.7) / 2,
    (good[2] * shade + tone[2] * 0.7) / 2,
  ];
}

/**
 * Some floors are out for the night and some are working late: a floor's
 * own share of lit rooms, from none to nearly double the family's.
 */
function floorLit(floor: number): number {
  const mood = hash(floor, 0, 31);
  return mood < 0.3 ? 0.15 : mood > 0.85 ? 1.9 : 1;
}

export function paintFacade(
  def: TowerFacadeDef,
  storey: number,
  size: number = FACADE_SIZE,
): FacadeMaps {
  const colour = new Uint8Array(size * size * 4);
  const surface = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);
  const glow = new Uint8Array(size * size * 4);
  const wall = hexToRgb(def.wall);
  const frame = hexToRgb(def.frame);
  const glass = hexToRgb(def.glass);
  const cellW = size / def.bays;
  const cellH = size / def.storeys;
  for (let py = 0; py < size; py += 1) {
    /* Row 0 is the bottom of the texture in three's convention (flipY off for data). */
    const cy = Math.floor(py / cellH);
    const fy = (py - cy * cellH) / cellH;
    for (let px = 0; px < size; px += 1) {
      const cx = Math.floor(px / cellW);
      const fx = (px - cx * cellW) / cellW;
      const what = facadeMaterialAt(def, fx, fy, storey);
      const at = (py * size + px) * 4;
      const grain = (hash(px, py, 7) - 0.5) * 10;
      let r: number;
      let g: number;
      let b: number;
      let rough = def.wallRough;
      let metal = 0;
      switch (what) {
        case 'glass': {
          if (def.interior) {
            const shop = shopInterior(cx, fx, fy);
            /* The glass over it: a little of the street mirrored, mostly the shop. */
            r = shop[0] * 0.78 + glass[0] * 0.22;
            g = shop[1] * 0.78 + glass[1] * 0.22;
            b = shop[2] * 0.78 + glass[2] * 0.22;
            rough = def.glassRough;
            metal = def.glassMetal;
            break;
          }
          /* Sky at the top of the pane, darker below; a blind drawn in some rooms. */
          const room = hash(cx, cy, 11);
          const blind = room > 0.72 && fy > 0.62;
          const lift = 0.82 + fy * 0.3 + (room - 0.5) * 0.12;
          r = glass[0] * lift;
          g = glass[1] * lift;
          b = glass[2] * lift;
          if (blind) {
            r = r * 0.5 + 105;
            g = g * 0.5 + 100;
            b = b * 0.5 + 92;
          }
          rough = blind ? 0.5 : def.glassRough;
          metal = blind ? 0.1 : def.glassMetal;
          break;
        }
        case 'frame':
        case 'fin':
          [r, g, b] = frame;
          r += grain * 0.4;
          g += grain * 0.4;
          b += grain * 0.4;
          rough = 0.38;
          metal = 0.7;
          break;
        case 'rail':
          r = glass[0] * 0.55 + 120;
          g = glass[1] * 0.55 + 124;
          b = glass[2] * 0.55 + 128;
          rough = 0.15;
          metal = 0.5;
          break;
        case 'slab':
          r = wall[0] * 1.06 + grain;
          g = wall[1] * 1.06 + grain;
          b = wall[2] * 1.06 + grain;
          break;
        case 'wall':
          r = wall[0] + grain;
          g = wall[1] + grain;
          b = wall[2] + grain;
          break;
      }
      colour[at] = clamp(r);
      colour[at + 1] = clamp(g);
      colour[at + 2] = clamp(b);
      colour[at + 3] = 255;
      surface[at] = what === 'glass' ? 255 : 230;
      surface[at + 1] = clamp(rough * 255);
      surface[at + 2] = clamp(metal * 255);
      surface[at + 3] = 255;
      height[py * size + px] = RELIEF[what];
      if (what === 'glass' && def.interior) {
        const shop = shopInterior(cx, fx, fy);
        glow[at] = clamp(shop[0]);
        glow[at + 1] = clamp(shop[1]);
        glow[at + 2] = clamp(shop[2]);
      } else if (what === 'glass' && hash(cx, cy, 3) < def.lit * floorLit(cy)) {
        const pick =
          ROOM_LIGHTS[Math.floor(hash(cx, cy, 5) * ROOM_LIGHTS.length)] ?? ROOM_LIGHTS[0];
        /* Brighter at the ceiling, where the room's own light is. */
        const fall = 0.55 + 0.45 * fy;
        const level = 0.3 + hash(cx, cy, 9) ** 2 * 0.7;
        glow[at] = clamp((pick?.[0] ?? 255) * fall * level);
        glow[at + 1] = clamp((pick?.[1] ?? 214) * fall * level);
        glow[at + 2] = clamp((pick?.[2] ?? 150) * fall * level);
      }
      glow[at + 3] = 255;
    }
  }
  /* The relief, as a normal: frames and fins stand out, glass sits back. */
  const normal = new Uint8Array(size * size * 4);
  const strength = 6;
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      const l = height[py * size + ((px - 1 + size) % size)] ?? 0;
      const rr = height[py * size + ((px + 1) % size)] ?? 0;
      const d = height[((py - 1 + size) % size) * size + px] ?? 0;
      const u = height[((py + 1) % size) * size + px] ?? 0;
      const nx = (l - rr) * strength;
      const ny = (d - u) * strength;
      const len = Math.hypot(nx, ny, 1);
      const at = (py * size + px) * 4;
      normal[at] = clamp((nx / len) * 127.5 + 127.5);
      normal[at + 1] = clamp((ny / len) * 127.5 + 127.5);
      normal[at + 2] = clamp((1 / len) * 127.5 + 127.5);
      normal[at + 3] = 255;
    }
  }
  return { size, colour, surface, normal, glow };
}
