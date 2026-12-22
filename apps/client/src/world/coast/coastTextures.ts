/**
 * The seafront's surfaces, drawn once on canvases from a seeded hash.
 *
 * Worn asphalt with aggregate and wheel polish, the yellow crossing plates
 * with their anti-slip tread, ballast, concrete sleepers, the blue-grey
 * platform with its terrazzo fleck, tactile blisters, the drainage grating,
 * timber, the seawall's cast concrete and the warning stripes. Every one is
 * the procedural fallback: when Lane 34's material pass and Lane 23's intake
 * land, the CC0 sets (worn asphalt, grate, paving, terrazzo) replace them one
 * by one under the same material names (`docs/design/coast/STATION.md` §5).
 *
 * Colour maps are sRGB; each surface also gets a height map for bump, drawn
 * in the same pass so the two always line up.
 */

import {
  CanvasTexture,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three';
import { hash2 } from '../rail/railTextures.ts';

export interface Surface {
  readonly map: Texture;
  readonly bump: Texture;
}

interface Pad {
  readonly c: HTMLCanvasElement;
  readonly g: CanvasRenderingContext2D;
  readonly h: CanvasRenderingContext2D;
  readonly hc: HTMLCanvasElement;
}

function pad(size: number, height = size): Pad | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  const hc = document.createElement('canvas');
  c.width = hc.width = size;
  c.height = hc.height = height;
  const g = c.getContext('2d');
  const h = hc.getContext('2d');
  if (g === null || h === null) return null;
  h.fillStyle = '#808080';
  h.fillRect(0, 0, size, height);
  return { c, g, h, hc };
}

function wrap(c: HTMLCanvasElement, colour: boolean): Texture {
  const t = new CanvasTexture(c);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 16;
  return t;
}

function done(p: Pad): Surface {
  return { map: wrap(p.c, true), bump: wrap(p.hc, false) };
}

/** Per-pixel noise on both canvases: the tooth of a real surface. */
function tooth(p: Pad, colour: number, height: number, salt: number): void {
  const { c, g, h } = p;
  const w = c.width;
  const ht = c.height;
  const a = g.getImageData(0, 0, w, ht);
  const b = h.getImageData(0, 0, w, ht);
  for (let y = 0; y < ht; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const n = hash2(x, y, salt) - 0.5;
      const i = (y * w + x) * 4;
      for (let k = 0; k < 3; k += 1) {
        a.data[i + k] = Math.max(0, Math.min(255, (a.data[i + k] ?? 0) + n * colour));
        b.data[i + k] = Math.max(0, Math.min(255, (b.data[i + k] ?? 0) + n * height));
      }
    }
  }
  g.putImageData(a, 0, 0);
  h.putImageData(b, 0, 0);
}

/** Soft blotches, tiling: a large-scale tone so a wide surface never reads as one flat colour. */
function blotches(
  g: CanvasRenderingContext2D,
  size: number,
  count: number,
  colour: (v: number) => string,
  salt: number,
): void {
  for (let i = 0; i < count; i += 1) {
    const x = hash2(i, 1, salt) * size;
    const y = hash2(i, 2, salt) * size;
    const r = size * (0.06 + hash2(i, 3, salt) * 0.14);
    for (const [dx, dy] of [
      [0, 0],
      [size, 0],
      [-size, 0],
      [0, size],
      [0, -size],
    ] as const) {
      const grad = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      grad.addColorStop(0, colour(hash2(i, 4, salt)));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
}

/** Road paint, worn: white with the asphalt showing through. Drawn into a transparent tile. */
export function paintTexture(colour: string): Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  if (g === null) return null;
  g.fillStyle = colour;
  g.fillRect(0, 0, 256, 256);
  const img = g.getImageData(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 1) {
    for (let x = 0; x < 256; x += 1) {
      const wear = hash2(x >> 2, y >> 2, 41) * 0.6 + hash2(x, y, 42) * 0.4;
      const i = (y * 256 + x) * 4 + 3;
      img.data[i] = wear > 0.78 ? 60 : 255;
    }
  }
  g.putImageData(img, 0, 0);
  return wrap(c, true);
}

/** The crossing's yellow deck plates: 1 tile = one plate, 1.0 m along the rails by 1.5 m across. */
export function crossingPlateSurface(): Surface | null {
  const p = pad(512);
  if (p === null) return null;
  const S = 512;
  p.g.fillStyle = '#d9a72a';
  p.g.fillRect(0, 0, S, S);
  blotches(p.g, S, 14, (v) => (v > 0.4 ? 'rgba(120,90,30,0.28)' : 'rgba(250,210,90,0.25)'), 51);
  /* Anti-slip tread: a raised diamond grid. */
  for (let y = 12; y < S; y += 22) {
    for (let x = (y / 22) % 2 === 0 ? 12 : 23; x < S; x += 22) {
      p.g.fillStyle = 'rgba(150,110,30,0.35)';
      p.g.fillRect(x - 3, y - 3, 6, 6);
      p.h.fillStyle = '#b4b4b4';
      p.h.fillRect(x - 3, y - 3, 6, 6);
    }
  }
  /* Panel joints and the worn, dark edges where wheels run over. */
  p.g.fillStyle = '#3a3026';
  p.g.fillRect(0, 0, S, 6);
  p.g.fillRect(0, 0, 6, S);
  p.h.fillStyle = '#303030';
  p.h.fillRect(0, 0, S, 6);
  p.h.fillRect(0, 0, 6, S);
  const edge = p.g.createLinearGradient(0, 0, 0, 40);
  edge.addColorStop(0, 'rgba(60,46,30,0.55)');
  edge.addColorStop(1, 'rgba(60,46,30,0)');
  p.g.fillStyle = edge;
  p.g.fillRect(0, 6, S, 40);
  /* Bolt heads at the corners. */
  for (const [x, y] of [
    [30, 30],
    [S - 30, 30],
    [30, S - 30],
    [S - 30, S - 30],
  ] as const) {
    p.g.fillStyle = '#6b5a3a';
    p.g.beginPath();
    p.g.arc(x, y, 9, 0, 7);
    p.g.fill();
    p.h.fillStyle = '#d0d0d0';
    p.h.beginPath();
    p.h.arc(x, y, 9, 0, 7);
    p.h.fill();
  }
  tooth(p, 18, 30, 53);
  return done(p);
}

/** Ballast: packed angular stones, grey with a rust stain near the rails. 1 tile = 1.6 m. */
export function ballastSurface(): Surface | null {
  const p = pad(512);
  if (p === null) return null;
  const S = 512;
  p.g.fillStyle = '#4b4743';
  p.g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i += 1) {
    const x = hash2(i, 1, 61) * S;
    const y = hash2(i, 2, 61) * S;
    const r = 3 + hash2(i, 3, 61) * 6;
    const tone = 70 + hash2(i, 4, 61) * 80;
    const warm = hash2(i, 5, 61) > 0.8 ? 18 : 0;
    p.g.fillStyle = `rgb(${tone + warm},${tone + warm * 0.4},${tone - 4})`;
    p.g.beginPath();
    const sides = 5 + Math.floor(hash2(i, 6, 61) * 3);
    for (let k = 0; k < sides; k += 1) {
      const a = (k / sides) * Math.PI * 2 + hash2(i, 7, 61);
      const rr = r * (0.7 + hash2(i, k, 62) * 0.5);
      if (k === 0) p.g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      else p.g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    p.g.closePath();
    p.g.fill();
    const lift = Math.round(110 + hash2(i, 8, 61) * 110);
    p.h.fillStyle = `rgb(${lift},${lift},${lift})`;
    p.h.beginPath();
    p.h.arc(x, y, r * 0.9, 0, 7);
    p.h.fill();
  }
  tooth(p, 16, 30, 63);
  return done(p);
}

/** Tactile warning strip: yellow, with rows of round blisters. 1 tile = 0.3 m square. */
export function tactileSurface(): Surface | null {
  const p = pad(256);
  if (p === null) return null;
  const S = 256;
  p.g.fillStyle = '#e2b52a';
  p.g.fillRect(0, 0, S, S);
  const step = S / 5;
  for (let y = 0; y < 5; y += 1) {
    for (let x = 0; x < 5; x += 1) {
      const cx = step * (x + 0.5);
      const cy = step * (y + 0.5);
      const grad = p.g.createRadialGradient(cx - 4, cy - 4, 1, cx, cy, step * 0.36);
      grad.addColorStop(0, '#f6d466');
      grad.addColorStop(1, '#b98d1c');
      p.g.fillStyle = grad;
      p.g.beginPath();
      p.g.arc(cx, cy, step * 0.34, 0, 7);
      p.g.fill();
      const hg = p.h.createRadialGradient(cx, cy, 0, cx, cy, step * 0.36);
      hg.addColorStop(0, '#ffffff');
      hg.addColorStop(1, '#808080');
      p.h.fillStyle = hg;
      p.h.beginPath();
      p.h.arc(cx, cy, step * 0.36, 0, 7);
      p.h.fill();
    }
  }
  tooth(p, 10, 10, 91);
  return done(p);
}

/** Drainage grating: galvanised bars across a dark channel. 1 tile = 0.5 m along, full width across. */
export function gratingSurface(): Surface | null {
  const p = pad(256);
  if (p === null) return null;
  const S = 256;
  p.g.fillStyle = '#1d1f22';
  p.g.fillRect(0, 0, S, S);
  p.h.fillStyle = '#202020';
  p.h.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 16) {
    const bar = p.g.createLinearGradient(x, 0, x + 9, 0);
    bar.addColorStop(0, '#8c9196');
    bar.addColorStop(0.5, '#c3c8cc');
    bar.addColorStop(1, '#6f7479');
    p.g.fillStyle = bar;
    p.g.fillRect(x, 10, 9, S - 20);
    p.h.fillStyle = '#e0e0e0';
    p.h.fillRect(x, 10, 9, S - 20);
  }
  p.g.fillStyle = '#9ea3a8';
  p.g.fillRect(0, 0, S, 10);
  p.g.fillRect(0, S - 10, S, 10);
  tooth(p, 14, 20, 93);
  return done(p);
}

/** Warning stripes, black on yellow, at 45 degrees. 1 tile = 0.5 m. */
export function hazardTexture(): Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  if (g === null) return null;
  g.fillStyle = '#e3b324';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#1b1b1d';
  for (let k = -128; k < 256; k += 64) {
    g.beginPath();
    g.moveTo(k, 0);
    g.lineTo(k + 32, 0);
    g.lineTo(k + 32 + 128, 128);
    g.lineTo(k + 128, 128);
    g.closePath();
    g.fill();
  }
  return wrap(c, true);
}

/** A barrier arm's bands: black and yellow, 0.5 m each, along u. */
export function armTexture(): Texture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 8;
  const g = c.getContext('2d');
  if (g === null) return null;
  g.fillStyle = '#e8b81f';
  g.fillRect(0, 0, 64, 8);
  g.fillStyle = '#18181a';
  g.fillRect(64, 0, 64, 8);
  return wrap(c, true);
}
