/**
 * The harbour's surfaces, painted once on canvases from a seeded hash: the
 * quay's stone setts in a running bond, and the timber boards of the
 * pontoons and the pier. Both are laid in world metres (`worldUv`), so a
 * long mole and a short finger carry the same size of stone and board.
 */

import {
  CanvasTexture,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  type MeshStandardMaterial,
  type Texture,
} from 'three';
import { HARBOUR } from '@roomate/content';
import { hash2 } from '../../districts/noise.ts';

const SIZE = 512;

function canvas(): { c: HTMLCanvasElement; g: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = SIZE;
  c.height = SIZE;
  const g = c.getContext('2d');
  return g === null ? null : { c, g };
}

function finish(c: HTMLCanvasElement): Texture {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 8;
  return t;
}

/** A shade of a hex colour, by a factor. */
function shade(hex: string, k: number): string {
  const v = Number.parseInt(hex.slice(1), 16);
  const ch = (s: number): number => Math.max(0, Math.min(255, Math.round(((v >> s) & 255) * k)));
  return `rgb(${String(ch(16))}, ${String(ch(8))}, ${String(ch(0))})`;
}

/** Stone setts in a running bond: eight courses a tile, mortar between. */
export function pavingTexture(): Texture | null {
  const made = canvas();
  if (made === null) return null;
  const { c, g } = made;
  const C = HARBOUR.colours;
  g.fillStyle = shade(C.stoneDark, 0.8);
  g.fillRect(0, 0, SIZE, SIZE);
  const rows = 8;
  const h = SIZE / rows;
  for (let row = 0; row < rows; row += 1) {
    const w = SIZE / 4;
    const offset = row % 2 === 0 ? 0 : w / 2;
    for (let k = -1; k < 5; k += 1) {
      const x = k * w + offset;
      const tone = 0.86 + hash2(row * 9 + k, 3.1) * 0.24;
      g.fillStyle = shade(C.stone, tone);
      g.beginPath();
      g.roundRect(x + 3, row * h + 3, w - 6, h - 6, 6);
      g.fill();
      /* A worn, lighter crown on each stone. */
      g.fillStyle = shade(C.quayEdge, tone * 0.98);
      g.globalAlpha = 0.25;
      g.fillRect(x + 10, row * h + 9, w - 20, h * 0.35);
      g.globalAlpha = 1;
    }
  }
  return finish(c);
}

/** Timber boards with dark gaps between them and a grain in each. */
export function planksTexture(): Texture | null {
  const made = canvas();
  if (made === null) return null;
  const { c, g } = made;
  const C = HARBOUR.colours;
  g.fillStyle = shade(C.timberDark, 0.6);
  g.fillRect(0, 0, SIZE, SIZE);
  const boards = 10;
  const h = SIZE / boards;
  for (let b = 0; b < boards; b += 1) {
    const tone = 0.85 + hash2(b, 7.7) * 0.3;
    g.fillStyle = shade(C.timber, tone);
    g.fillRect(0, b * h + 2, SIZE, h - 4);
    g.strokeStyle = shade(C.timber, tone * 0.82);
    g.lineWidth = 1.5;
    for (let line = 0; line < 4; line += 1) {
      const y = b * h + 6 + line * ((h - 12) / 3);
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= SIZE; x += 32) {
        g.lineTo(x, y + Math.sin(x * 0.02 + b * 3 + line) * 1.6);
      }
      g.stroke();
    }
    /* Board ends and their nail heads. */
    const end = hash2(b, 2.3) * SIZE;
    g.fillStyle = shade(C.timberDark, 0.55);
    g.fillRect(end, b * h + 2, 3, h - 4);
  }
  return finish(c);
}

/** Lay a material's map in world metres on the ground plane, one tile every `tile` metres. */
export function worldUv(material: MeshStandardMaterial, tile: number, key: string): void {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
#ifdef USE_MAP
  vMapUv = (modelMatrix * vec4(position, 1.0)).xz / ${tile.toFixed(3)};
#endif`,
    );
  };
  material.customProgramCacheKey = () => `harbour-world-uv-${key}`;
}
