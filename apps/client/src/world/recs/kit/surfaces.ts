/**
 * Pattern textures and materials for the yard's surfaces.
 *
 * One small greyscale texture per pattern, drawn once: joints for slabs,
 * courses for brick, boards, slats, tiles. A part's colour arrives as a
 * vertex colour, so a street's worth of surfaces shares a few materials.
 */

import {
  AdditiveBlending,
  CanvasTexture,
  DoubleSide,
  LinearMipmapLinearFilter,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Material,
  type Texture,
} from 'three';
import {
  RECS_SURFACES,
  SURFACE_PATTERN_DEPTH,
  SURFACE_TEXTURE_SIZE,
  type SurfaceDef,
  type RecsSurfaceId,
  type SurfacePattern,
} from '@roomate/content';
import { steady } from './parts.ts';

const textures = new Map<SurfacePattern, Texture | null>();

function shade(value: number): string {
  const byte = Math.round(255 * Math.min(1, Math.max(0, value)));
  return `rgb(${byte} ${byte} ${byte})`;
}

/**
 * Soft grain everywhere, so no surface is one flat value. Drawn small and
 * scaled up smooth: it reads as weathering, never as pixels.
 */
function speckle(context: CanvasRenderingContext2D, size: number, strength: number): void {
  const small = document.createElement('canvas');
  const cells = 48;
  small.width = cells;
  small.height = cells;
  const pen = small.getContext('2d');
  if (pen === null) return;
  for (let y = 0; y < cells; y += 1) {
    for (let x = 0; x < cells; x += 1) {
      const coarse = steady(Math.floor(x / 6), Math.floor(y / 6));
      const fine = steady(x + 31, y + 17);
      pen.fillStyle = shade(1 - strength * (0.5 * fine + 0.5 * coarse));
      pen.fillRect(x, y, 1, 1);
    }
  }
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  /* Drawn nine times round the middle so the smoothing wraps and the tile has no seam. */
  for (const dx of [-1, 0, 1]) {
    for (const dy of [-1, 0, 1]) context.drawImage(small, dx * size, dy * size, size, size);
  }
}

function lines(
  context: CanvasRenderingContext2D,
  size: number,
  columns: number,
  rows: number,
  stagger: boolean,
): void {
  const depth = SURFACE_PATTERN_DEPTH;
  const cw = size / columns;
  const ch = size / rows;
  for (let row = 0; row < rows; row += 1) {
    const shift = stagger && row % 2 === 1 ? cw / 2 : 0;
    for (let column = -1; column < columns; column += 1) {
      /* Each unit a touch lighter or darker than its neighbour: colour variation. */
      const tone = 1 - depth * 0.45 * steady(column + 11, row + 7);
      context.fillStyle = shade(tone);
      context.fillRect(column * cw + shift + 1, row * ch + 1, cw - 2, ch - 2);
    }
  }
}

function draw(pattern: SurfacePattern, context: CanvasRenderingContext2D, size: number): void {
  const depth = SURFACE_PATTERN_DEPTH;
  context.fillStyle = shade(1 - depth);
  context.fillRect(0, 0, size, size);
  switch (pattern) {
    case 'slabs':
      lines(context, size, 2, 2, true);
      break;
    case 'bands':
      lines(context, size, 1, 4, false);
      break;
    case 'boards':
      lines(context, size, 1, 8, false);
      break;
    case 'slats':
      lines(context, size, 8, 1, false);
      break;
    case 'brick':
      lines(context, size, 4, 12, true);
      break;
    case 'ashlar':
      lines(context, size, 2, 4, true);
      break;
    case 'tiles':
      lines(context, size, 4, 4, false);
      break;
    case 'leaf':
      speckle(context, size, depth * 0.75);
      return;
    case 'grain':
    case 'plain':
      speckle(context, size, depth * 0.4);
      return;
  }
  /* Grain over the units as well as between them. */
  const grain = document.createElement('canvas');
  grain.width = size;
  grain.height = size;
  const pen = grain.getContext('2d');
  if (pen === null) return;
  speckle(pen, size, depth * 0.5);
  context.globalCompositeOperation = 'multiply';
  context.drawImage(grain, 0, 0);
  context.globalCompositeOperation = 'source-over';
}

/** The shared pattern texture for a surface pattern. Clone it to set a repeat of your own. */
export function patternTexture(pattern: SurfacePattern): Texture | null {
  const found = textures.get(pattern);
  if (found !== undefined) return found;
  if (pattern === 'plain') {
    textures.set(pattern, null);
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = SURFACE_TEXTURE_SIZE;
  canvas.height = SURFACE_TEXTURE_SIZE;
  const context = canvas.getContext('2d');
  if (context === null) {
    textures.set(pattern, null);
    return null;
  }
  draw(pattern, context, SURFACE_TEXTURE_SIZE);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  textures.set(pattern, texture);
  return texture;
}

let cardTexture: Texture | null = null;

/** A soft round falloff: the pool of light under a lamp. */
function lightCardTexture(): Texture {
  if (cardTexture !== null) return cardTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (context !== null) {
    const gradient = context.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2,
    );
    gradient.addColorStop(0, 'rgb(255 255 255)');
    gradient.addColorStop(0.35, 'rgb(150 150 150)');
    gradient.addColorStop(1, 'rgb(0 0 0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  }
  cardTexture = new CanvasTexture(canvas);
  cardTexture.colorSpace = SRGBColorSpace;
  return cardTexture;
}

/** Surfaces that can share one material: same pattern, same finish, same kind. */
export function materialKey(id: RecsSurfaceId): string {
  const def: SurfaceDef = RECS_SURFACES[id];
  if (def.kind === 'card') return 'card';
  if (def.kind === 'glow') return `glow|${def.dayGlow ?? 0}`;
  return `${def.kind}|${def.pattern}|${def.roughness}|${def.metalness}`;
}

export interface YardMaterial {
  readonly material: Material;
  /** How the material answers the hour: `night` is 0 by day and 1 after dark. */
  readonly setNight: (night: number) => void;
}

/** How bright a lit window or lamp head is at full night, against a tone-mapped sky. */
const GLOW_NIGHT = 1.3;
const CARD_NIGHT = 0.2;

export function makeMaterial(id: RecsSurfaceId): YardMaterial {
  const def: SurfaceDef = RECS_SURFACES[id];
  if (def.kind === 'card') {
    const material = new MeshBasicMaterial({
      map: lightCardTexture(),
      vertexColors: true,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      opacity: 0,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    });
    return {
      material,
      setNight: (night) => {
        material.opacity = CARD_NIGHT * night;
        material.visible = night > 0.02;
      },
    };
  }
  if (def.kind === 'glow') {
    const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
    const day = def.dayGlow ?? 0;
    return {
      material,
      setNight: (night) => {
        material.color.setScalar(day + (GLOW_NIGHT - day) * night);
      },
    };
  }
  if (def.kind === 'glass') {
    const material = new MeshStandardMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      roughness: def.roughness,
      metalness: def.metalness,
      depthWrite: false,
      side: DoubleSide,
    });
    return {
      material,
      /* After dark the glass clears, so the lit room behind it is the picture. */
      setNight: (night) => {
        material.opacity = 0.42 - 0.24 * night;
      },
    };
  }
  const material = new MeshStandardMaterial({
    map: patternTexture(def.pattern),
    vertexColors: true,
    roughness: def.roughness,
    metalness: def.metalness,
  });
  return { material, setNight: () => undefined };
}
