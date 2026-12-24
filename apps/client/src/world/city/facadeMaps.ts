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
import { paintHash as hash } from './paintHash.ts';
import { shopInterior } from './shopInterior.ts';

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

const clamp = (v: number): number => (v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v));

/** Where the glass sits in a bay-by-storey cell, in 0..1 of the cell. */
export function glassRect(
  def: TowerFacadeDef,
  storey: number,
): {
  readonly left: number;
  readonly bottom: number;
  readonly wide: number;
  readonly tall: number;
} {
  const slab = def.slab / storey;
  const wide = def.glassWide;
  const tall = def.glassTall;
  return { left: (1 - wide) / 2, bottom: slab + (1 - slab - tall) * 0.45, wide, tall };
}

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
  const { left, bottom, tall: gh } = glassRect(def, storey);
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

/**
 * What a point in a curtain-wall cell is: a stone pier, the spandrel band
 * at the floor, a mullion or transom, a fin, or a panel of glass. Metres
 * inside the cell, from 0..1 across and up.
 */
export function curtainMaterialAt(
  def: TowerFacadeDef,
  fx: number,
  fy: number,
  storey: number,
): FacadeMaterial {
  if (def.fin && (fx < 0.06 || fx > 0.94)) return 'fin';
  const xm = fx * def.bay;
  const ym = fy * storey;
  const half = def.pier / 2;
  if (def.pier > 0 && (xm < half || xm > def.bay - half)) return 'wall';
  if (ym < def.spandrel) return 'slab';
  const m = def.mullion;
  if (ym < def.spandrel + m || ym > storey - m * 0.5) return 'frame';
  const edge = Math.min(xm - half, def.bay - half - xm);
  if (edge < m / 2 + (def.pier > 0 ? m * 0.8 : 0)) return 'frame';
  /* A wide light between piers is split by a mullion of its own. */
  if (def.bay - def.pier > 2 && Math.abs(xm - def.bay / 2) < m / 2) return 'frame';
  return 'glass';
}

/**
 * How much of the sky a point on a curtain wall sees, 0..1: glass and
 * spandrel darken into the corners beside a stone pier and under the slab
 * above, the way a deep reveal does. Most of a street's light is sky light,
 * and this is what keeps a pier from reading as a painted stripe.
 */
export function curtainOcclusion(
  def: TowerFacadeDef,
  fx: number,
  fy: number,
  storey: number,
  what: FacadeMaterial,
): number {
  if (what === 'wall' || what === 'fin') return 1;
  const xm = fx * def.bay;
  const ym = fy * storey;
  let seen = 1;
  if (def.pier > 0) {
    const fromPier = Math.min(xm - def.pier / 2, def.bay - def.pier / 2 - xm);
    seen -= 0.45 * Math.exp(-Math.max(0, fromPier) / 0.22);
  }
  /* Under the next floor's slab. */
  seen -= 0.3 * Math.exp(-Math.max(0, storey - ym) / 0.35);
  return Math.max(0.35, seen);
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

/** How bright a shop's interior burns after dark, of its painted colour. */
const SHOP_GLOW = 0.82;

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
  const spandrel = hexToRgb(def.spandrelColour);
  /* Rooms on a curtain wall span about three metres of panels, not one. */
  const roomSpan = def.skin === 'curtain' ? Math.max(1, Math.round(3 / def.bay)) : 1;
  const cellW = size / def.bays;
  const cellH = size / def.storeys;
  const pane = glassRect(def, storey);
  /* A shop pane's interior, by bay and pixel, read twice: colour and glow. */
  const inside = (cx: number, fx: number, fy: number): readonly [number, number, number] =>
    shopInterior(
      cx,
      (fx - pane.left) / pane.wide,
      (fy - pane.bottom) / pane.tall,
      def.bay * pane.wide,
      storey * pane.tall,
    );
  for (let py = 0; py < size; py += 1) {
    /* Row 0 is the bottom of the texture in three's convention (flipY off for data). */
    const cy = Math.floor(py / cellH);
    const fy = (py - cy * cellH) / cellH;
    for (let px = 0; px < size; px += 1) {
      const cx = Math.floor(px / cellW);
      const fx = (px - cx * cellW) / cellW;
      const curtain = def.skin === 'curtain';
      const what = curtain
        ? curtainMaterialAt(def, fx, fy, storey)
        : facadeMaterialAt(def, fx, fy, storey);
      const at = (py * size + px) * 4;
      const grain = (hash(px, py, 7) - 0.5) * 10;
      let r: number;
      let g: number;
      let b: number;
      let rough = def.wallRough;
      let metal = 0;
      switch (what) {
        case 'glass': {
          if (curtain) {
            /* Every panel its own: a shade lighter or darker, a hair rougher or smoother. */
            const lift = 0.9 + (hash(cx, cy, 13) - 0.5) * 0.18;
            r = glass[0] * lift;
            g = glass[1] * lift;
            b = glass[2] * lift;
            rough = def.glassRough + hash(cx, cy, 17) * 0.05;
            metal = def.glassMetal;
            break;
          }
          if (def.interior) {
            const shop = inside(cx, fx, fy);
            /* The glass over it: a little of the street mirrored, mostly the shop. */
            r = shop[0] * 0.88 + glass[0] * 0.12;
            g = shop[1] * 0.88 + glass[1] * 0.12;
            b = shop[2] * 0.88 + glass[2] * 0.12;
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
          r = frame[0] + grain * 0.4;
          g = frame[1] + grain * 0.4;
          b = frame[2] + grain * 0.4;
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
          if (curtain) {
            /* The spandrel: back-painted glass, or stone between stone piers. */
            r = spandrel[0] + grain * 0.4;
            g = spandrel[1] + grain * 0.4;
            b = spandrel[2] + grain * 0.4;
            rough = def.pier > 0 ? def.wallRough : 0.3;
            metal = def.pier > 0 ? 0 : 0.55;
            break;
          }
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
      surface[at] = curtain
        ? clamp(curtainOcclusion(def, fx, fy, storey, what) * 255)
        : what === 'glass'
          ? 255
          : 230;
      surface[at + 1] = clamp(rough * 255);
      surface[at + 2] = clamp(metal * 255);
      /* Alpha marks the glass, where the shader opens a room behind the pane (`roomGlass.ts`). */
      surface[at + 3] = what === 'glass' && !def.interior ? 255 : 0;
      /*
       * Curtain glass is tilted a hair per panel, so the sky it mirrors
       * breaks into panels; piers stand proud of everything.
       */
      height[py * size + px] =
        curtain && what === 'glass'
          ? RELIEF.glass +
            (hash(cx, cy, 19) - 0.5) * def.tilt * 0.009 * (px - cx * cellW) +
            (hash(cx, cy, 23) - 0.5) * def.tilt * 0.009 * (py - cy * cellH)
          : curtain && what === 'wall'
            ? 1.1
            : RELIEF[what];
      const room = Math.floor(cx / roomSpan);
      if (what === 'glass' && def.interior) {
        /* A shop's own light, held under white so its shelves and screens still read after dark. */
        const shop = inside(cx, fx, fy);
        glow[at] = clamp(shop[0] * SHOP_GLOW);
        glow[at + 1] = clamp(shop[1] * SHOP_GLOW);
        glow[at + 2] = clamp(shop[2] * SHOP_GLOW);
      } else if (what === 'glass' && hash(room, cy, 3) < def.lit * floorLit(cy)) {
        const pick =
          ROOM_LIGHTS[Math.floor(hash(room, cy, 5) * ROOM_LIGHTS.length)] ?? ROOM_LIGHTS[0];
        /* Brighter at the ceiling, where the room's own light is. */
        const fall = 0.55 + 0.45 * fy;
        const level = 0.3 + hash(room, cy, 9) ** 2 * 0.7;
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
  const flat = clamp(127.5);
  for (let py = 0; py < size; py += 1) {
    const row = py * size;
    const under = (py === 0 ? size - 1 : py - 1) * size;
    const over = (py === size - 1 ? 0 : py + 1) * size;
    for (let px = 0; px < size; px += 1) {
      const l = height[row + (px === 0 ? size - 1 : px - 1)] ?? 0;
      const rr = height[row + (px === size - 1 ? 0 : px + 1)] ?? 0;
      const d = height[under + px] ?? 0;
      const u = height[over + px] ?? 0;
      const at = (row + px) * 4;
      /* Most of a front is flat. */
      if (l === rr && d === u) {
        normal[at] = flat;
        normal[at + 1] = flat;
        normal[at + 2] = 255;
        normal[at + 3] = 255;
        continue;
      }
      const nx = (l - rr) * strength;
      const ny = (d - u) * strength;
      const len = Math.sqrt(nx * nx + ny * ny + 1);
      normal[at] = clamp((nx / len) * 127.5 + 127.5);
      normal[at + 1] = clamp((ny / len) * 127.5 + 127.5);
      normal[at + 2] = clamp((1 / len) * 127.5 + 127.5);
      normal[at + 3] = 255;
    }
  }
  return { size, colour, surface, normal, glow };
}
