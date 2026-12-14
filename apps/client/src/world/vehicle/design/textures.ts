/**
 * The small patterns a car is finished with, drawn in code.
 *
 * Grille lattices, intake honeycomb, the number plate and the soft shadow
 * under the car. Masks are drawn in grey, because three reads an alpha map
 * from the green channel. Each is a few kilobytes of `DataTexture`, made once and
 * shared by every car, so a showroom of twenty adds nothing to the first
 * load and needs no canvas (the builders also run under test, without a
 * document).
 */

import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  type Texture,
} from 'three';
import type { PlateStyle } from '@roomate/content';

/** `#rrggbb` to three bytes. */
function rgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

type Painter = (u: number, v: number) => readonly [number, number, number, number];

function paint(
  size: number,
  height: number,
  painter: Painter,
  repeat: boolean,
  colour: boolean,
): DataTexture {
  const data = new Uint8Array(size * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const [r, g, b, a] = painter((x + 0.5) / size, (y + 0.5) / height);
      const i = (y * size + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = a;
    }
  }
  const texture = new DataTexture(data, size, height, RGBAFormat);
  if (colour) texture.colorSpace = SRGBColorSpace;
  texture.wrapS = repeat ? RepeatWrapping : ClampToEdgeWrapping;
  texture.wrapT = repeat ? RepeatWrapping : ClampToEdgeWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** Distance from `t` to the nearest whole number. */
const frac = (t: number): number => Math.abs(t - Math.round(t));

/**
 * The lattice grille: rows of small overlapping crescents, like scales, each
 * row offset by half — the maker's crescent repeated, and no real grille.
 */
function lattice(): DataTexture {
  return paint(
    64,
    64,
    (u, v) => {
      // Two rows per tile, the second shifted half a cell.
      const row = Math.floor(v * 2);
      const cu = (u * 2 + (row % 2) * 0.5) % 1;
      const cv = (v * 2) % 1;
      const d = Math.hypot(cu - 0.5, cv - 0.05);
      const ring = Math.abs(d - 0.5) < 0.07 && cv > 0.02 ? 255 : 0;
      return [ring, ring, ring, 255];
    },
    true,
    false,
  );
}

/** Hexagonal cells: dark webs round open cells. */
function honeycomb(): DataTexture {
  return paint(
    64,
    64,
    (u, v) => {
      // Two offset rows of cells in one tile.
      const row = v * 2;
      const shift = Math.floor(row) % 2 === 0 ? 0 : 0.5;
      const cu = frac(u * 2 + shift);
      const cv = frac(row);
      const edge = Math.max(cu * 1.15 + cv * 0.6, cv * 1.2);
      const web = edge > 0.52 ? 255 : 0;
      return [web, web, web, 255];
    },
    true,
    false,
  );
}

/** Horizontal bars with soft gaps, for a bar-stack grille or a slot. */
function bars(): DataTexture {
  return paint(
    16,
    64,
    (_u, v) => {
      const bar = frac(v) > 0.32 ? 255 : 0;
      return [bar, bar, bar, 255];
    },
    true,
    false,
  );
}

/**
 * The digits and the few letters a plate uses, five by seven, one string
 * per row. Only letters that never spell a word together appear on plates.
 */
const GLYPHS: Readonly<Record<string, readonly string[]>> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

/** A plate: pale field, a thin dark border, a fleet number in the middle. */
function plate(text: string, style: PlateStyle): DataTexture {
  const field = rgb(style.field);
  const ink = rgb(style.ink);
  const edge = rgb(style.border);
  const w = 256;
  const h = 64;
  const cell = 5;
  const glyphW = 5 * cell + cell;
  const startX = Math.round((w - text.length * glyphW + cell) / 2);
  const startY = Math.round((h - 7 * cell) / 2);
  return paint(
    w,
    h,
    (u, v) => {
      const px = Math.floor(u * w);
      const py = Math.floor((1 - v) * h);
      const border = px < 4 || px >= w - 4 || py < 4 || py >= h - 4;
      if (border) return [...edge, 255];
      const gx = px - startX;
      const gy = py - startY;
      if (gx >= 0 && gy >= 0 && gy < 7 * cell) {
        const index = Math.floor(gx / glyphW);
        const inX = Math.floor((gx % glyphW) / cell);
        const glyph = GLYPHS[text[index] ?? ' '];
        const row = glyph?.[Math.floor(gy / cell)];
        if (row !== undefined && inX < 5 && row[inX] === '1') return [...ink, 255];
      }
      return [...field, 255];
    },
    false,
    true,
  );
}

/** A soft round shadow, darkest in the middle, for under a car. */
function contactShadow(): DataTexture {
  return paint(
    64,
    64,
    (u, v) => {
      const dx = (u - 0.5) * 2;
      const dy = (v - 0.5) * 2;
      const d = Math.min(1, Math.hypot(dx * 0.92, dy));
      const a = Math.round(Math.pow(1 - d, 1.6) * 235);
      return [a, a, a, 255];
    },
    false,
    false,
  );
}

let shared: {
  lattice: Texture;
  honeycomb: Texture;
  bars: Texture;
  shadow: Texture;
} | null = null;

/** The patterns, made on first use and shared after. */
export function vehicleTextures(): NonNullable<typeof shared> {
  shared ??= { lattice: lattice(), honeycomb: honeycomb(), bars: bars(), shadow: contactShadow() };
  return shared;
}

const plates = new Map<string, Texture>();

/** A plate for a fleet number, made once per number. */
export function plateTexture(text: string, style: PlateStyle): Texture {
  const key = `${text}|${style.field}|${style.ink}`;
  let texture = plates.get(key);
  if (texture === undefined) {
    texture = plate(text, style);
    plates.set(key, texture);
  }
  return texture;
}

/**
 * A fleet number for a design: two letters from the plate set and four
 * digits, the same every time for the same id, never a word.
 */
export function fleetNumber(id: string): string {
  let hash = 2166136261;
  for (const ch of id) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619) >>> 0;
  const letters = 'KNRTVXZ';
  const a = letters[hash % letters.length] ?? 'K';
  const b = letters[(hash >>> 5) % letters.length] ?? 'X';
  const digits = String(1000 + ((hash >>> 9) % 9000));
  return `${a}${b} ${digits}`;
}
