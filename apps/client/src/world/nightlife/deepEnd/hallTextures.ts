/**
 * The Deep End's surfaces, painted once on canvases: glazed baths tile with
 * its grout (white on the walls, aqua in the pool), the deck's worn quarry
 * tile, and a soft plaster. One picture is one metre, so the hall's UVs (in
 * metres) tile them at their real size. Seeded, so every device lays the
 * same tiles.
 */

import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';

const made = new Map<string, Texture>();

/** A small, stable hash in [0, 1). */
function hash(a: number, b: number): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function shade(hex: string, k: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * k)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * k)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * k)));
  return `rgb(${String(r)},${String(g)},${String(b)})`;
}

function paint(
  key: string,
  size: number,
  draw: (g: CanvasRenderingContext2D) => void,
): Texture | null {
  const held = made.get(key);
  if (held !== undefined) return held;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  if (g === null) return null;
  draw(g);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  made.set(key, texture);
  return texture;
}

/** Square glazed tiles, `per` to the metre, each a touch lighter or darker than the next. */
export function glazedTile(
  key: string,
  colour: string,
  grout: string,
  per: number,
): Texture | null {
  const size = 512;
  return paint(key, size, (g) => {
    g.fillStyle = grout;
    g.fillRect(0, 0, size, size);
    const cell = size / per;
    const gap = Math.max(2, cell * 0.06);
    for (let i = 0; i < per; i += 1) {
      for (let j = 0; j < per; j += 1) {
        const k = 0.94 + hash(i, j) * 0.1;
        const x = i * cell + gap / 2;
        const y = j * cell + gap / 2;
        g.fillStyle = shade(colour, k);
        g.fillRect(x, y, cell - gap, cell - gap);
        /* The glaze: a soft highlight along the top of each tile. */
        const glaze = g.createLinearGradient(x, y, x, y + cell);
        glaze.addColorStop(0, 'rgba(255,255,255,0.18)');
        glaze.addColorStop(0.35, 'rgba(255,255,255,0)');
        g.fillStyle = glaze;
        g.fillRect(x, y, cell - gap, cell - gap);
      }
    }
  });
}

/** The deck: worn quarry tile, a darker border every metre. */
export function deckTile(colour: string, border: string): Texture | null {
  const size = 512;
  return paint('deep-end-deck', size, (g) => {
    g.fillStyle = '#6d6458';
    g.fillRect(0, 0, size, size);
    const per = 4;
    const cell = size / per;
    for (let i = 0; i < per; i += 1) {
      for (let j = 0; j < per; j += 1) {
        const edge = i === 0 || j === 0;
        g.fillStyle = shade(edge ? border : colour, 0.9 + hash(i + 7, j + 3) * 0.16);
        g.fillRect(i * cell + 3, j * cell + 3, cell - 6, cell - 6);
      }
    }
    /* Wear: a few hundred faint scuffs. */
    for (let n = 0; n < 400; n += 1) {
      g.fillStyle = `rgba(40,30,20,${String(0.03 + hash(n, 1) * 0.05)})`;
      g.fillRect(hash(n, 2) * size, hash(n, 3) * size, 2 + hash(n, 4) * 10, 1 + hash(n, 5) * 3);
    }
  });
}

/** Painted plaster: a soft mottle, so the vault is not one flat colour. */
export function plaster(colour: string): Texture | null {
  const size = 256;
  return paint(`deep-end-plaster-${colour}`, size, (g) => {
    g.fillStyle = colour;
    g.fillRect(0, 0, size, size);
    for (let n = 0; n < 900; n += 1) {
      const k = hash(n, 9) > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.05)';
      g.fillStyle = k;
      const r = 3 + hash(n, 11) * 14;
      g.beginPath();
      g.arc(hash(n, 12) * size, hash(n, 13) * size, r, 0, Math.PI * 2);
      g.fill();
    }
  });
}
