/**
 * The district kit's own pictures, painted in code: a brick bond with its
 * relief, the rooms and shop displays that sit behind every pane, and the
 * boards a district's shops are named on. Nothing is downloaded.
 *
 * The panes are one texture, so every window and shop window of a district
 * is one draw call: eight lit rooms along the top row, eight dark ones
 * below, and four shop displays in the bottom half. A second picture of the
 * same layout says what glows, so a street at night is lit rooms beside
 * dark ones and never one colour repeated.
 */

import {
  CanvasTexture,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three';
import { hash2 } from '../districts/noise.ts';

type Pair = readonly [HTMLCanvasElement, CanvasRenderingContext2D];

function canvas(w: number, h: number): Pair | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  return g === null ? null : [c, g];
}

function textureOf(c: HTMLCanvasElement, colour: boolean, repeat: boolean): Texture {
  const t = new CanvasTexture(c);
  t.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
  t.anisotropy = 8;
  t.minFilter = LinearMipmapLinearFilter;
  if (repeat) {
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
  }
  return t;
}

/** One tile of brick is this many metres square: eight stretchers by twenty-four courses. */
export const BRICK_TILE_M = 1.8;

export interface BrickMaps {
  readonly color: Texture;
  readonly normal: Texture | null;
}

let brick: BrickMaps | null = null;

/**
 * A stretcher bond, pale so a wall's own colour multiplies over it: every
 * brick a slightly different tone, some burnt darker, mortar proud of none.
 */
export function brickMaps(): BrickMaps | null {
  if (brick !== null) return brick;
  const size = 512;
  const face = canvas(size, size);
  const relief = canvas(size, size);
  if (face === null || relief === null) return null;
  const [fc, f] = face;
  const [rc, r] = relief;
  const across = 8;
  const courses = 24;
  const bw = size / across;
  const bh = size / courses;
  const joint = 2.2;
  f.fillStyle = '#f3efe8';
  f.fillRect(0, 0, size, size);
  r.fillStyle = '#000000';
  r.fillRect(0, 0, size, size);
  for (let row = 0; row < courses; row++) {
    const shift = row % 2 === 0 ? 0 : bw / 2;
    for (let col = -1; col <= across; col++) {
      const x = col * bw + shift;
      const y = row * bh;
      const tone = hash2(col + (row % 2) * 31.7 + 3, row * 1.9 + 5);
      const burnt = hash2(col * 3.1 + 11, row * 7.3 + 2) > 0.9;
      const v = Math.round((burnt ? 150 : 188) + tone * 44);
      f.fillStyle = `rgb(${String(v)},${String(v - 3)},${String(v - 7)})`;
      f.fillRect(x + joint / 2, y + joint / 2, bw - joint, bh - joint);
      /* A darker foot and a paler head on every brick: light from above. */
      f.fillStyle = 'rgba(0,0,0,0.10)';
      f.fillRect(x + joint / 2, y + bh - joint / 2 - 2.5, bw - joint, 2.5);
      f.fillStyle = 'rgba(255,255,255,0.10)';
      f.fillRect(x + joint / 2, y + joint / 2, bw - joint, 1.6);
      r.fillStyle = '#ffffff';
      r.fillRect(x + joint / 2 + 0.6, y + joint / 2 + 0.6, bw - joint - 1.2, bh - joint - 1.2);
    }
  }
  /* Grain over the lot, so a brick is fired clay and not a flat swatch. */
  const img = f.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const px = (i / 4) % size;
    const py = Math.floor(i / 4 / size);
    const n = (hash2(px * 0.91, py * 1.13) - 0.5) * 16;
    img.data[i] = Math.max(0, Math.min(255, (img.data[i] ?? 0) + n));
    img.data[i + 1] = Math.max(0, Math.min(255, (img.data[i + 1] ?? 0) + n));
    img.data[i + 2] = Math.max(0, Math.min(255, (img.data[i + 2] ?? 0) + n));
  }
  f.putImageData(img, 0, 0);
  brick = { color: textureOf(fc, true, true), normal: normalFrom(rc, r, 2.2) };
  return brick;
}

/** A tangent-space normal map from a height picture (white is proud), wrapped at its edges. */
function normalFrom(
  c: HTMLCanvasElement,
  g: CanvasRenderingContext2D,
  strength: number,
): Texture | null {
  const { width: w, height: h } = c;
  const src = g.getImageData(0, 0, w, h);
  const out = canvas(w, h);
  if (out === null) return null;
  const [oc, o] = out;
  const dst = o.createImageData(w, h);
  const at = (x: number, y: number): number =>
    (src.data[(((y + h) % h) * w + ((x + w) % w)) * 4] ?? 0) / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      dst.data[i] = Math.round((-dx / len) * 127 + 128);
      dst.data[i + 1] = Math.round((dy / len) * 127 + 128);
      dst.data[i + 2] = Math.round((1 / len) * 127 + 128);
      dst.data[i + 3] = 255;
    }
  }
  o.putImageData(dst, 0, 0);
  return textureOf(oc, false, true);
}

/** The panes picture: columns and rows of rooms, and the shop displays under them. */
export const PANES = { roomColumns: 8, shopColumns: 5 } as const;

/** A shop display's width over its height in the picture: narrower than square. */
export const DISPLAY_ASPECT = 1024 / PANES.shopColumns / 256;

/** Which display a trade shows: `PANES.shopColumns` of them. */
export const DISPLAYS = { clothes: 0, grocer: 1, cafe: 2, books: 3, lobby: 4 } as const;

/** The part of the panes picture a room is, as u0, v0, u1, v1. `lit` rooms glow at night. */
export function roomUv(index: number, lit: boolean): readonly [number, number, number, number] {
  const col = ((index % PANES.roomColumns) + PANES.roomColumns) % PANES.roomColumns;
  const u0 = col / PANES.roomColumns;
  const v0 = lit ? 0.75 : 0.5;
  /* Held a texel inside the cell, so a neighbour never bleeds in at a distance. */
  return [u0 + 0.004, v0 + 0.006, u0 + 1 / PANES.roomColumns - 0.004, v0 + 0.25 - 0.006];
}

/** The part of the panes picture a shop display is. */
export function shopUv(index: number): readonly [number, number, number, number] {
  const col = ((index % PANES.shopColumns) + PANES.shopColumns) % PANES.shopColumns;
  const u0 = col / PANES.shopColumns;
  return [u0 + 0.004, 0.006, u0 + 1 / PANES.shopColumns - 0.004, 0.5 - 0.006];
}

export interface PaneMaps {
  readonly color: Texture;
  readonly glow: Texture;
}

let panes: PaneMaps | null = null;

const WALLPAPERS = [
  '#d9c7a6',
  '#b9c4bd',
  '#c9b3a7',
  '#a9b6c4',
  '#d2c9b4',
  '#bfae9a',
  '#c4c9b0',
  '#b7a9b6',
];
const CURTAINS = [
  '#e9e1d0',
  '#8f3d36',
  '#3f5f6b',
  '#d8c8a0',
  '#6d7a54',
  '#e4d8e0',
  '#40506b',
  '#c9a37a',
];

/** Lit rooms at night, multiplied over the picture: a lamp's amber, and cloth with the lamp behind it. */
const LAMPLIGHT = { room: '#ffc079', cloth: '#a8683c' } as const;
/** The room with somebody standing in it. */
const SOMEBODY_HOME = 4;
const blindDrop = (i: number, s: number): number => s * (0.25 + (i % 3) * 0.12);
const curtainWidth = (i: number, s: number): number => s * (0.16 + (i % 3) * 0.04);

function room(
  g: CanvasRenderingContext2D,
  e: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  i: number,
  lit: boolean,
): void {
  const wall = WALLPAPERS[i % WALLPAPERS.length] ?? '#d9c7a6';
  const cloth = CURTAINS[i % CURTAINS.length] ?? '#e9e1d0';
  /* The room: a back wall darker at the ceiling, the floor a strip below. */
  const back = g.createLinearGradient(0, y, 0, y + s);
  back.addColorStop(0, lit ? '#6b6052' : '#1d2630');
  back.addColorStop(1, lit ? wall : '#2b3642');
  g.fillStyle = back;
  g.fillRect(x, y, s, s);
  if (lit) {
    g.fillStyle = wall;
    g.globalAlpha = 0.75;
    g.fillRect(x, y + s * 0.18, s, s * 0.62);
    g.globalAlpha = 1;
    /* A picture, a shelf of books or a plant, by the room. */
    if (i % 3 === 0) {
      g.fillStyle = '#5b4636';
      g.fillRect(x + s * 0.42, y + s * 0.3, s * 0.22, s * 0.2);
      g.fillStyle = '#c8b89a';
      g.fillRect(x + s * 0.44, y + s * 0.32, s * 0.18, s * 0.16);
    } else if (i % 3 === 1) {
      g.fillStyle = '#4a3a2e';
      g.fillRect(x + s * 0.3, y + s * 0.45, s * 0.42, s * 0.035);
      const spines = ['#8f3d36', '#3f5f6b', '#d8b45a', '#5d7a54', '#e4d8c0'];
      for (let k = 0; k < 9; k++) {
        g.fillStyle = spines[k % spines.length] ?? '#8f3d36';
        g.fillRect(x + s * (0.31 + k * 0.045), y + s * 0.33, s * 0.035, s * 0.12);
      }
    } else {
      g.fillStyle = '#8a5a3c';
      g.fillRect(x + s * 0.56, y + s * 0.6, s * 0.12, s * 0.14);
      g.fillStyle = '#4f7a4a';
      g.beginPath();
      g.ellipse(x + s * 0.62, y + s * 0.48, s * 0.13, s * 0.16, 0, 0, Math.PI * 2);
      g.fill();
    }
    /* A lamp: the warmest thing in the room. */
    const lx = x + s * (i % 2 === 0 ? 0.3 : 0.7);
    const glow = g.createRadialGradient(lx, y + s * 0.4, 1, lx, y + s * 0.4, s * 0.42);
    glow.addColorStop(0, 'rgba(255,236,190,0.95)');
    glow.addColorStop(1, 'rgba(255,220,160,0)');
    g.fillStyle = glow;
    g.fillRect(x, y, s, s);
    g.fillStyle = '#fff3d6';
    g.fillRect(lx - s * 0.05, y + s * 0.34, s * 0.1, s * 0.09);
  }
  /* Curtains or a blind: every window is dressed, lit or not. */
  g.fillStyle = cloth;
  g.globalAlpha = lit ? 0.96 : 0.5;
  if (i % 4 === 3) {
    const drop = blindDrop(i, s);
    g.fillRect(x, y, s, drop);
    g.fillStyle = 'rgba(0,0,0,0.16)';
    for (let k = 3; k < drop; k += 6) g.fillRect(x, y + k, s, 1.2);
  } else {
    const wide = curtainWidth(i, s);
    g.fillRect(x, y, wide, s);
    g.fillRect(x + s - wide, y, wide, s);
    g.fillStyle = 'rgba(0,0,0,0.14)';
    for (let k = 3; k < wide; k += 5) {
      g.fillRect(x + k, y, 1.2, s);
      g.fillRect(x + s - wide + k, y, 1.2, s);
    }
  }
  g.globalAlpha = 1;
  /* The glass itself: a pale streak of sky across the pane. */
  const sky = g.createLinearGradient(x, y, x + s, y + s);
  sky.addColorStop(0, lit ? 'rgba(255,255,255,0.10)' : 'rgba(190,215,235,0.34)');
  sky.addColorStop(0.45, 'rgba(190,215,235,0.04)');
  sky.addColorStop(1, lit ? 'rgba(255,255,255,0)' : 'rgba(150,180,205,0.20)');
  g.fillStyle = sky;
  g.fillRect(x, y, s, s);
  if (!lit) return;
  /* Somebody home: a pair of ears and shoulders against the lamp. */
  if (i === SOMEBODY_HOME) {
    const [cx, cy] = [x + s * 0.46, y + s * 0.56];
    g.fillStyle = '#3b2a24';
    g.beginPath();
    g.ellipse(cx, cy, s * 0.12, s * 0.1, 0, 0, Math.PI * 2);
    g.ellipse(cx, cy + s * 0.32, s * 0.15, s * 0.24, 0, 0, Math.PI * 2);
    for (const side of [-1, 1]) {
      g.moveTo(cx + side * s * 0.12, cy - s * 0.02);
      g.lineTo(cx + side * s * 0.1, cy - s * 0.16);
      g.lineTo(cx + side * s * 0.02, cy - s * 0.08);
    }
    g.fill();
  }
  e.drawImage(g.canvas, x, y, s, s, x, y, s, s);
  /* What comes out at night is lamplight, and less of it through cloth. */
  e.globalCompositeOperation = 'multiply';
  e.fillStyle = LAMPLIGHT.room;
  e.fillRect(x, y, s, s);
  e.fillStyle = LAMPLIGHT.cloth;
  if (i % 4 === 3) e.fillRect(x, y, s, blindDrop(i, s));
  else {
    const wide = curtainWidth(i, s);
    e.fillRect(x, y, wide, s);
    e.fillRect(x + s - wide, y, wide, s);
  }
  e.globalCompositeOperation = 'source-over';
}

function lobby(g: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  /* A tower's lobby: stone wall, two lift doors, a long desk, a tall plant, an artwork. */
  const stone = g.createLinearGradient(0, y, 0, y + s);
  stone.addColorStop(0, '#8f877a');
  stone.addColorStop(0.2, '#e6dfd0');
  stone.addColorStop(1, '#cfc6b4');
  g.fillStyle = stone;
  g.fillRect(x, y, s, s);
  g.fillStyle = 'rgba(0,0,0,0.07)';
  for (let k = 1; k < 4; k++) g.fillRect(x + (s * k) / 4, y + s * 0.18, 1.2, s * 0.68);
  for (let k = 0; k < 2; k++) {
    g.fillStyle = '#9a8f7d';
    g.fillRect(x + s * (0.56 + k * 0.2), y + s * 0.4, s * 0.15, s * 0.46);
    g.fillStyle = '#c9b98f';
    g.fillRect(x + s * (0.57 + k * 0.2), y + s * 0.42, s * 0.13, s * 0.44);
    g.fillStyle = '#7d7362';
    g.fillRect(x + s * (0.634 + k * 0.2), y + s * 0.42, 1.2, s * 0.44);
  }
  g.fillStyle = '#b4532f';
  g.fillRect(x + s * 0.1, y + s * 0.3, s * 0.3, s * 0.22);
  g.fillStyle = '#e8c36a';
  g.beginPath();
  g.arc(x + s * 0.3, y + s * 0.41, s * 0.07, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#4a3a2e';
  g.fillRect(x + s * 0.06, y + s * 0.68, s * 0.42, s * 0.18);
  g.fillStyle = '#e9e1d2';
  g.fillRect(x + s * 0.06, y + s * 0.66, s * 0.42, s * 0.025);
  g.fillStyle = '#4f7a4a';
  g.beginPath();
  g.ellipse(x + s * 0.5, y + s * 0.6, s * 0.05, s * 0.14, 0, 0, Math.PI * 2);
  g.fill();
  for (let k = 0; k < 3; k++) {
    const lx = x + s * (0.12 + k * 0.3);
    const pool = g.createRadialGradient(lx, y + s * 0.16, 1, lx, y + s * 0.16, s * 0.3);
    pool.addColorStop(0, 'rgba(255,244,214,0.8)');
    pool.addColorStop(1, 'rgba(255,236,190,0)');
    g.fillStyle = pool;
    g.fillRect(x, y, s, s * 0.6);
  }
  g.fillStyle = '#6f6657';
  g.fillRect(x, y + s * 0.86, s, s * 0.14);
}

function display(g: CanvasRenderingContext2D, x: number, y: number, s: number, kind: number): void {
  if (kind === 4) {
    lobby(g, x, y, s);
    return;
  }
  const backs = ['#e9dcc6', '#dfe6dc', '#e6d2bd', '#d8dde6'];
  const back = g.createLinearGradient(0, y, 0, y + s);
  back.addColorStop(0, '#8d8172');
  back.addColorStop(0.22, backs[kind % backs.length] ?? '#e9dcc6');
  back.addColorStop(1, '#b9a88e');
  g.fillStyle = back;
  g.fillRect(x, y, s, s);
  /* Pendant lamps along the top, each with its pool. */
  for (let k = 0; k < 4; k++) {
    const lx = x + s * (0.14 + k * 0.24);
    const pool = g.createRadialGradient(lx, y + s * 0.2, 1, lx, y + s * 0.2, s * 0.3);
    pool.addColorStop(0, 'rgba(255,240,200,0.85)');
    pool.addColorStop(1, 'rgba(255,230,180,0)');
    g.fillStyle = pool;
    g.fillRect(x, y, s, s * 0.7);
    g.fillStyle = '#2f2a26';
    g.fillRect(lx - 0.8, y, 1.6, s * 0.13);
    g.fillStyle = '#3a342e';
    g.fillRect(lx - s * 0.035, y + s * 0.13, s * 0.07, s * 0.035);
  }
  const floor = y + s * 0.86;
  g.fillStyle = '#7a6753';
  g.fillRect(x, floor, s, s * 0.14);
  if (kind === 0) {
    /* Clothes: three dressed forms on a plinth, a rail behind. */
    g.fillStyle = '#5a4a3c';
    g.fillRect(x + s * 0.08, y + s * 0.36, s * 0.84, s * 0.012);
    const coats = ['#8f3d36', '#3f5f6b', '#d8b45a', '#5d7a54', '#c9a2b0', '#40506b'];
    for (let k = 0; k < 9; k++) {
      g.fillStyle = coats[k % coats.length] ?? '#8f3d36';
      g.fillRect(x + s * (0.1 + k * 0.09), y + s * 0.37, s * 0.07, s * 0.2);
    }
    for (let k = 0; k < 3; k++) {
      const cx = x + s * (0.24 + k * 0.26);
      g.fillStyle = '#e8dfd0';
      g.beginPath();
      g.ellipse(cx, y + s * 0.5, s * 0.03, s * 0.035, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = coats[(k * 2 + 1) % coats.length] ?? '#3f5f6b';
      g.beginPath();
      g.moveTo(cx - s * 0.07, y + s * 0.56);
      g.lineTo(cx + s * 0.07, y + s * 0.56);
      g.lineTo(cx + s * 0.085, floor - s * 0.04);
      g.lineTo(cx - s * 0.085, floor - s * 0.04);
      g.closePath();
      g.fill();
      g.fillStyle = '#d6cbb8';
      g.fillRect(cx - s * 0.09, floor - s * 0.04, s * 0.18, s * 0.04);
    }
  } else if (kind === 1) {
    /* A grocer: tilted crates of fruit in rows, a set of scales. */
    const fruit = ['#d9482f', '#e8a02c', '#7fae3c', '#f0d24a', '#8a3d6b', '#e06a3a'];
    for (let rowAt = 0; rowAt < 3; rowAt++) {
      for (let k = 0; k < 4; k++) {
        const cx = x + s * (0.06 + k * 0.23);
        const cy = y + s * (0.46 + rowAt * 0.135);
        g.fillStyle = '#9a7650';
        g.fillRect(cx, cy, s * 0.2, s * 0.11);
        g.fillStyle = fruit[(k + rowAt * 2) % fruit.length] ?? '#d9482f';
        for (let d = 0; d < 10; d++) {
          g.beginPath();
          g.arc(
            cx + s * (0.02 + (d % 5) * 0.04),
            cy + s * (0.03 + Math.floor(d / 5) * 0.045),
            s * 0.019,
            0,
            Math.PI * 2,
          );
          g.fill();
        }
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.fillRect(cx, cy + s * 0.095, s * 0.2, s * 0.015);
      }
    }
  } else if (kind === 2) {
    /* A café: a counter with a machine, a menu board, stools. */
    g.fillStyle = '#2f3a36';
    g.fillRect(x + s * 0.08, y + s * 0.3, s * 0.34, s * 0.2);
    g.fillStyle = 'rgba(240,235,220,0.85)';
    for (let k = 0; k < 5; k++)
      g.fillRect(x + s * 0.11, y + s * (0.33 + k * 0.032), s * (0.2 + (k % 3) * 0.03), s * 0.01);
    g.fillStyle = '#6d4c35';
    g.fillRect(x + s * 0.04, y + s * 0.62, s * 0.92, s * 0.24);
    g.fillStyle = '#e9e1d2';
    g.fillRect(x + s * 0.04, y + s * 0.6, s * 0.92, s * 0.03);
    g.fillStyle = '#b9bcc0';
    g.fillRect(x + s * 0.6, y + s * 0.46, s * 0.2, s * 0.14);
    g.fillStyle = '#3a3d42';
    g.fillRect(x + s * 0.63, y + s * 0.52, s * 0.14, s * 0.03);
    const cups = ['#f3ede2', '#d8b45a', '#8f3d36'];
    for (let k = 0; k < 5; k++) {
      g.fillStyle = cups[k % cups.length] ?? '#f3ede2';
      g.fillRect(x + s * (0.1 + k * 0.08), y + s * 0.565, s * 0.04, s * 0.035);
    }
  } else {
    /* Books and homeware: shelves with shadowed backs and mixed stock. */
    const stock = ['#8f3d36', '#3f5f6b', '#d8b45a', '#5d7a54', '#e4d8c0', '#40506b', '#c9794a'];
    for (let rowAt = 0; rowAt < 4; rowAt++) {
      const sy = y + s * (0.3 + rowAt * 0.14);
      g.fillStyle = 'rgba(60,45,34,0.55)';
      g.fillRect(x + s * 0.06, sy, s * 0.88, s * 0.12);
      g.fillStyle = '#6d5440';
      g.fillRect(x + s * 0.06, sy + s * 0.12, s * 0.88, s * 0.014);
      let cx = x + s * 0.07;
      let k = rowAt * 5;
      while (cx < x + s * 0.92) {
        const w = s * (0.018 + hash2(k, rowAt + 9) * 0.03);
        const h = s * (0.07 + hash2(k + 3, rowAt) * 0.045);
        g.fillStyle = stock[k % stock.length] ?? '#8f3d36';
        g.fillRect(cx, sy + s * 0.12 - h, w, h);
        cx += w + s * 0.004;
        k++;
      }
    }
  }
  /* The glass: reflections of the street as two soft bands. */
  const sheen = g.createLinearGradient(x, y, x + s, y + s * 0.8);
  sheen.addColorStop(0, 'rgba(210,228,240,0.22)');
  sheen.addColorStop(0.3, 'rgba(210,228,240,0.03)');
  sheen.addColorStop(0.55, 'rgba(210,228,240,0.12)');
  sheen.addColorStop(1, 'rgba(210,228,240,0)');
  g.fillStyle = sheen;
  g.fillRect(x, y, s, s);
}

export function paneMaps(): PaneMaps | null {
  if (panes !== null) return panes;
  const face = canvas(1024, 512);
  const lights = canvas(1024, 512);
  if (face === null || lights === null) return null;
  const [fc, f] = face;
  const [lc, l] = lights;
  l.fillStyle = '#000000';
  l.fillRect(0, 0, 1024, 512);
  const cell = 1024 / PANES.roomColumns;
  for (let i = 0; i < PANES.roomColumns; i++) {
    room(f, l, i * cell, 0, cell, i, true);
    room(f, l, i * cell, cell, cell, i + 3, false);
  }
  /* Each display is painted square and laid into its narrower cell. */
  const shop = 1024 / PANES.shopColumns;
  const square = canvas(256, 256);
  if (square === null) return null;
  for (let i = 0; i < PANES.shopColumns; i++) {
    display(square[1], 0, 0, 256, i);
    f.drawImage(square[0], 0, 0, 256, 256, i * shop, 256, shop, 256);
  }
  l.drawImage(fc, 0, 256, 1024, 256, 0, 256, 1024, 256);
  panes = { color: textureOf(fc, true, false), glow: textureOf(lc, true, false) };
  return panes;
}

/** How many names one sign sheet holds: two columns of sixteen boards. */
export const SIGN_SLOTS = 32;

export interface SignBoard {
  readonly name: string;
  readonly ground: string;
  readonly ink: string;
  /** `fascia` is painted and bordered; `letters` are cut letters on a plain band. */
  readonly style: 'fascia' | 'letters' | 'blade';
}

/** The part of a sign sheet board `slot` is. */
export function signUv(slot: number): readonly [number, number, number, number] {
  const col = slot % 2;
  const row = Math.floor(slot / 2) % 16;
  return [col / 2, 1 - (row + 1) / 16, (col + 1) / 2, 1 - row / 16];
}

/** A cloth banner hung out from a wall: a few short words, one under another. */
export interface Banner {
  readonly words: readonly string[];
  readonly ground: string;
  readonly ink: string;
}

/** How many banners one sheet holds. They take the right column's last four rows of boards. */
export const BANNER_SLOTS = 6;
/** Width over height, as painted. */
export const BANNER_SHAPE = 170 / 256;
/** With banners on the sheet, the first board slot they cover. */
export const BANNERS_FROM_SLOT = 25;

/** The part of a sign sheet banner `slot` is. */
export function bannerUv(slot: number): readonly [number, number, number, number] {
  const from = 0.5 + ((slot % BANNER_SLOTS) * 170) / 2048;
  return [from, 0, from + 170 / 2048, 0.25];
}

function paintBanner(g: CanvasRenderingContext2D, banner: Banner, slot: number): void {
  const x = 1024 + slot * 170;
  const y = 768;
  g.fillStyle = banner.ground;
  g.fillRect(x, y, 170, 256);
  g.strokeStyle = banner.ink;
  g.lineWidth = 4;
  g.strokeRect(x + 9, y + 9, 152, 238);
  g.fillStyle = banner.ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const step = 214 / banner.words.length;
  banner.words.forEach((word, i) => {
    /* Each word as large as its line allows: short ones shout. */
    let size = Math.min(58, step * 0.98);
    g.font = `800 ${String(size)}px "Baloo 2", system-ui, sans-serif`;
    size = Math.min(size, (size * 138) / Math.max(1, g.measureText(word).width));
    g.font = `800 ${size.toFixed(1)}px "Baloo 2", system-ui, sans-serif`;
    g.fillText(word, x + 85, y + 23 + step * (i + 0.5));
  });
}

/** A sheet of shop names in the game's own type, one board to a slot, and any banners. */
export function signSheet(
  boards: readonly SignBoard[],
  banners: readonly Banner[] = [],
): Texture | null {
  const pair = canvas(2048, 1024);
  if (pair === null) return null;
  const [c, g] = pair;
  g.fillStyle = '#2a2a2a';
  g.fillRect(0, 0, 2048, 1024);
  boards.slice(0, SIGN_SLOTS).forEach((board, slot) => {
    const x = (slot % 2) * 1024;
    const y = Math.floor(slot / 2) * 64;
    g.fillStyle = board.ground;
    g.fillRect(x, y, 1024, 64);
    /* Painted boards are not flat: a soft light from above across the board. */
    const lift = g.createLinearGradient(0, y, 0, y + 64);
    lift.addColorStop(0, 'rgba(255,255,255,0.10)');
    lift.addColorStop(1, 'rgba(0,0,0,0.12)');
    g.fillStyle = lift;
    g.fillRect(x, y, 1024, 64);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = board.ink;
    if (board.style === 'letters') {
      /* Cut letters on a plain band: the name as written, opened up a little. */
      g.font = '600 38px "Baloo 2", system-ui, sans-serif';
      g.fillText(board.name.split('').join('\u200a'), x + 512, y + 34, 960);
    } else {
      g.strokeStyle = board.ink;
      g.globalAlpha = 0.7;
      g.lineWidth = 2;
      g.strokeRect(x + 10, y + 7, 1004, 50);
      g.globalAlpha = 1;
      g.font =
        slot % 3 === 1
          ? 'italic 700 38px Georgia, "Times New Roman", serif'
          : '700 40px "Baloo 2", system-ui, sans-serif';
      g.fillText(board.name, x + 512, y + 34, 900);
    }
  });
  banners.slice(0, BANNER_SLOTS).forEach((banner, slot) => {
    paintBanner(g, banner, slot);
  });
  return textureOf(c, true, false);
}
