/**
 * The station's surfaces, generated on a canvas rather than downloaded.
 *
 * Stone slabs with joints, speckled platform concrete, tactile blisters,
 * asphalt grain, timber slats, ballast, ribbed roof metal and the windows of
 * the buildings round the forecourt. Each is drawn once from a seeded hash
 * (never `Math.random`, so every device grinds the same stone) and costs no
 * bytes on the first load. When Lane 2's CC0 material set lands, these swap
 * for its maps one at a time; the materials keep their names.
 */

import {
  CanvasTexture,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three';

/** A stable value in 0..1 for two integers and a salt. */
export function hash2(x: number, y: number, salt = 0): number {
  let h = 2_166_136_261 ^ salt;
  h = Math.imul(h ^ x, 16_777_619);
  h = Math.imul(h ^ y, 16_777_619);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return ((h >>> 0) % 10_000) / 10_000;
}

function canvas(size: number): { c: HTMLCanvasElement; g: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  return g === null ? null : { c, g };
}

function finish(c: HTMLCanvasElement, repeatX = 1, repeatY = 1): Texture {
  const texture = new CanvasTexture(c);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 16;
  return texture;
}

/** Fine grain over everything already drawn: the tooth of a real surface. */
function grain(g: CanvasRenderingContext2D, size: number, strength: number, salt: number): void {
  const image = g.getImageData(0, 0, size, size);
  const data = image.data;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const n = (hash2(x, y, salt) - 0.5) * strength;
      const i = (y * size + x) * 4;
      data[i] = Math.max(0, Math.min(255, (data[i] ?? 0) + n));
      data[i + 1] = Math.max(0, Math.min(255, (data[i + 1] ?? 0) + n));
      data[i + 2] = Math.max(0, Math.min(255, (data[i + 2] ?? 0) + n));
    }
  }
  g.putImageData(image, 0, 0);
}

function shade(base: [number, number, number], k: number): string {
  return `rgb(${Math.round(base[0] * k)} ${Math.round(base[1] * k)} ${Math.round(base[2] * k)})`;
}

/**
 * Large stone slabs with dark joints, a little variation from slab to slab
 * and the odd stain: the founder's "ground as hero". One texture is 4 by 4
 * slabs.
 */
export function slabTexture(base: [number, number, number], slabs = 4, salt = 1): Texture | null {
  const size = 512;
  const made = canvas(size);
  if (made === null) return null;
  const { c, g } = made;
  const cell = size / slabs;
  for (let j = 0; j < slabs; j += 1) {
    const offset = j % 2 === 0 ? 0 : cell / 2;
    for (let i = -1; i < slabs; i += 1) {
      const k = 0.9 + hash2(i, j, salt) * 0.16;
      g.fillStyle = shade(base, k);
      g.fillRect(i * cell + offset, j * cell, cell, cell);
    }
  }
  /* Stains: soft darker blots where feet and rain have been. */
  for (let s = 0; s < 18; s += 1) {
    const x = hash2(s, 3, salt) * size;
    const y = hash2(s, 7, salt) * size;
    const r = 10 + hash2(s, 11, salt) * 40;
    const blot = g.createRadialGradient(x, y, 0, x, y, r);
    blot.addColorStop(0, 'rgb(0 0 0 / 9%)');
    blot.addColorStop(1, 'rgb(0 0 0 / 0%)');
    g.fillStyle = blot;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.strokeStyle = 'rgb(40 40 40 / 55%)';
  g.lineWidth = 2.5;
  for (let j = 0; j <= slabs; j += 1) {
    g.beginPath();
    g.moveTo(0, j * cell);
    g.lineTo(size, j * cell);
    g.stroke();
    const offset = j % 2 === 0 ? 0 : cell / 2;
    for (let i = 0; i <= slabs; i += 1) {
      g.beginPath();
      g.moveTo(i * cell + offset, j * cell);
      g.lineTo(i * cell + offset, (j + 1) * cell);
      g.stroke();
    }
  }
  grain(g, size, 22, salt);
  return finish(c);
}

/** Platform concrete: speckled, with saw-cut joints every few metres. */
export function concreteTexture(base: [number, number, number], salt = 2): Texture | null {
  const size = 512;
  const made = canvas(size);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = shade(base, 1);
  g.fillRect(0, 0, size, size);
  for (let s = 0; s < 2600; s += 1) {
    const x = hash2(s, 1, salt) * size;
    const y = hash2(s, 2, salt) * size;
    const dark = hash2(s, 3, salt) > 0.5;
    g.fillStyle = dark ? 'rgb(0 0 0 / 14%)' : 'rgb(255 255 255 / 12%)';
    g.fillRect(x, y, 1.5, 1.5);
  }
  g.strokeStyle = 'rgb(30 30 30 / 45%)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(size, 0);
  g.moveTo(0, 0);
  g.lineTo(0, size);
  g.stroke();
  grain(g, size, 18, salt);
  return finish(c);
}

/** Yellow blister paving at the platform edge and at the crossing. */
export function tactileTexture(base: [number, number, number]): Texture | null {
  const size = 256;
  const made = canvas(size);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = shade(base, 0.92);
  g.fillRect(0, 0, size, size);
  const step = size / 8;
  for (let j = 0; j < 8; j += 1) {
    for (let i = 0; i < 8; i += 1) {
      const x = (i + 0.5) * step;
      const y = (j + 0.5) * step;
      const dome = g.createRadialGradient(x - 3, y - 3, 1, x, y, step * 0.34);
      dome.addColorStop(0, shade(base, 1.2));
      dome.addColorStop(1, shade(base, 0.78));
      g.fillStyle = dome;
      g.beginPath();
      g.arc(x, y, step * 0.32, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.strokeStyle = 'rgb(0 0 0 / 35%)';
  g.strokeRect(0, 0, size, size);
  grain(g, size, 16, 5);
  return finish(c);
}

/** Asphalt: dark, grainy, with patches. */
export function asphaltTexture(base: [number, number, number]): Texture | null {
  const size = 512;
  const made = canvas(size);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = shade(base, 1);
  g.fillRect(0, 0, size, size);
  for (let s = 0; s < 7; s += 1) {
    const x = hash2(s, 21, 9) * size;
    const y = hash2(s, 22, 9) * size;
    const w = 60 + hash2(s, 23, 9) * 120;
    const h = 40 + hash2(s, 24, 9) * 80;
    g.fillStyle = hash2(s, 25, 9) > 0.5 ? 'rgb(0 0 0 / 12%)' : 'rgb(255 255 255 / 5%)';
    g.fillRect(x, y, w, h);
  }
  grain(g, size, 46, 9);
  return finish(c);
}

/** Timber-look slats for the canopy soffit. */
export function slatTexture(base: [number, number, number]): Texture | null {
  const size = 256;
  const made = canvas(size);
  if (made === null) return null;
  const { c, g } = made;
  const slats = 8;
  const w = size / slats;
  for (let i = 0; i < slats; i += 1) {
    g.fillStyle = shade(base, 0.9 + hash2(i, 0, 4) * 0.2);
    g.fillRect(i * w, 0, w, size);
    g.fillStyle = 'rgb(20 12 6 / 70%)';
    g.fillRect(i * w + w - 4, 0, 4, size);
    for (let k = 0; k < 6; k += 1) {
      g.strokeStyle = 'rgb(60 30 10 / 18%)';
      g.beginPath();
      const x = i * w + 3 + hash2(i, k, 6) * (w - 8);
      g.moveTo(x, 0);
      g.lineTo(x + 2, size);
      g.stroke();
    }
  }
  grain(g, size, 14, 4);
  return finish(c);
}

/** Ballast: packed grey stones. */
export function ballastTexture(base: [number, number, number]): Texture | null {
  const size = 256;
  const made = canvas(size);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = shade(base, 0.7);
  g.fillRect(0, 0, size, size);
  for (let s = 0; s < 900; s += 1) {
    const x = hash2(s, 31, 3) * size;
    const y = hash2(s, 32, 3) * size;
    const r = 2 + hash2(s, 33, 3) * 4;
    g.fillStyle = shade(base, 0.75 + hash2(s, 34, 3) * 0.55);
    g.beginPath();
    g.ellipse(x, y, r, r * 0.8, hash2(s, 35, 3) * 3, 0, Math.PI * 2);
    g.fill();
  }
  return finish(c);
}

/** Pale standing-seam roof metal. */
export function roofTexture(base: [number, number, number]): Texture | null {
  const size = 256;
  const made = canvas(size);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = shade(base, 1);
  g.fillRect(0, 0, size, size);
  const seams = 4;
  for (let i = 0; i < seams; i += 1) {
    const x = (i * size) / seams;
    const light = g.createLinearGradient(x, 0, x + size / seams, 0);
    light.addColorStop(0, shade(base, 0.86));
    light.addColorStop(0.15, shade(base, 1.04));
    light.addColorStop(1, shade(base, 0.95));
    g.fillStyle = light;
    g.fillRect(x, 0, size / seams, size);
    g.fillStyle = shade(base, 0.7);
    g.fillRect(x, 0, 3, size);
  }
  grain(g, size, 8, 12);
  return finish(c);
}

/**
 * A facade of windows for the buildings round the station: a grid of glazed
 * bays with frames, some with blinds. Paired with `windowGlowTexture`, the
 * night map, so lit windows are the same windows.
 */
export function facadeTexture(
  wall: [number, number, number],
  columns: number,
  rows: number,
  salt: number,
): Texture | null {
  const size = 512;
  const made = canvas(size);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = shade(wall, 1);
  g.fillRect(0, 0, size, size);
  const cw = size / columns;
  const rh = size / rows;
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < columns; i += 1) {
      const x = i * cw + cw * 0.12;
      const y = j * rh + rh * 0.16;
      const w = cw * 0.76;
      const h = rh * 0.62;
      g.fillStyle = 'rgb(18 22 28)';
      g.fillRect(x - 2, y - 2, w + 4, h + 4);
      const sky = g.createLinearGradient(x, y, x + w, y + h);
      sky.addColorStop(0, 'rgb(120 146 166)');
      sky.addColorStop(1, 'rgb(52 66 80)');
      g.fillStyle = sky;
      g.fillRect(x, y, w, h);
      const blind = hash2(i, j, salt);
      if (blind > 0.6) {
        g.fillStyle = 'rgb(214 206 190 / 85%)';
        g.fillRect(x, y, w, h * (blind - 0.4));
      }
      g.fillStyle = 'rgb(18 22 28)';
      g.fillRect(x + w / 2 - 1, y, 2, h);
      g.fillStyle = shade(wall, 0.8);
      g.fillRect(x - 3, y + h + 2, w + 6, 4);
    }
  }
  grain(g, size, 12, salt);
  return finish(c);
}

/** The night map for `facadeTexture`: about two windows in five lit, warm. */
export function windowGlowTexture(columns: number, rows: number, salt: number): Texture | null {
  const size = 256;
  const made = canvas(size);
  if (made === null) return null;
  const { c, g } = made;
  g.fillStyle = 'rgb(0 0 0)';
  g.fillRect(0, 0, size, size);
  const cw = size / columns;
  const rh = size / rows;
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < columns; i += 1) {
      const on = hash2(i, j, salt + 101);
      if (on < 0.58) continue;
      const warm = on > 0.85 ? 'rgb(255 236 200)' : 'rgb(255 205 140)';
      g.fillStyle = warm;
      g.fillRect(i * cw + cw * 0.12, j * rh + rh * 0.16, cw * 0.76, rh * 0.62);
    }
  }
  return finish(c);
}

/** A soft round pool of lamp light, as an alpha map: bright in the middle, gone at the edge. */
export function poolTexture(): Texture | null {
  const size = 128;
  const made = canvas(size);
  if (made === null) return null;
  const { c, g } = made;
  const pool = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  pool.addColorStop(0, 'rgb(255 255 255)');
  pool.addColorStop(0.45, 'rgb(120 120 120)');
  pool.addColorStop(1, 'rgb(0 0 0)');
  g.fillStyle = pool;
  g.fillRect(0, 0, size, size);
  const texture = finish(c);
  texture.colorSpace = NoColorSpace;
  return texture;
}
