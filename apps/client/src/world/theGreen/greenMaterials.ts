/**
 * The Green's materials: its five baked surfaces laid on in world metres,
 * the shared lawn, one plain material whose colour comes from the pieces
 * themselves, glass, lamplight and the painted boards.
 */

import {
  CanvasTexture,
  Color,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from 'three';
import {
  GREEN_BOARD,
  GREEN_CAFE_NAME,
  GREEN_COLOURS,
  GREEN_SURFACES,
  type GreenSurfaceId,
} from '@roomate/content';
import {
  DISTRICT_TEXTURE_BASE,
  projectedMaterial,
  surfaceMaterial,
} from '../districts/surfaceMaterial.ts';

const loader = new TextureLoader();
const held = new Map<string, Texture>();

/** One map, fetched once. The surface shows its tint until it arrives. */
function map(id: GreenSurfaceId, name: 'color' | 'normal'): Texture {
  const key = `${id}/${name}`;
  const had = held.get(key);
  if (had !== undefined) return had;
  const texture = loader.load(`${DISTRICT_TEXTURE_BASE}/green/${key}.webp`);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  if (name === 'color') texture.colorSpace = SRGBColorSpace;
  held.set(key, texture);
  return texture;
}

function wearing(
  id: GreenSurfaceId,
  tint: string,
  roughness: number,
  normalScale: number,
): MeshStandardMaterial {
  return projectedMaterial(
    { color: map(id, 'color'), normal: map(id, 'normal') },
    GREEN_SURFACES[id].metresPerTile,
    { tint, roughness, normalScale, vertexColors: true, macro: 0.4 },
  );
}

export type GreenKey =
  | 'lawn'
  | 'gravel'
  | 'boards'
  | 'tiles'
  | 'stone'
  | 'planks'
  | 'plain'
  | 'detail'
  | 'glass'
  | 'glow'
  | 'signs';

export const GREEN_KEYS: readonly GreenKey[] = [
  'lawn',
  'gravel',
  'boards',
  'tiles',
  'stone',
  'planks',
  'plain',
  'detail',
  'glass',
  'glow',
  'signs',
];

/** What the lake shows. Cups, louvres and petals are too small to be missed in it. */
export const MIRRORS: ReadonlySet<GreenKey> = new Set([
  'boards',
  'tiles',
  'stone',
  'planks',
  'plain',
  'glow',
  'signs',
]);

/** Which materials throw a shadow: the ground takes them and throws none. */
export const CASTS: ReadonlySet<GreenKey> = new Set([
  'boards',
  'tiles',
  'stone',
  'plain',
  'planks',
]);

/** Where each board is on the painted sheet, as u0, v0, u1, v1. */
export const SIGN_UV = {
  cafe: [0, 0.75, 1, 1],
  park: [0, 0.25, 0.5, 0.75],
  tubs: [0.5, 0.5, 1, 0.75],
  menu: [0.5, 0.25, 0.75, 0.5],
} as const satisfies Readonly<Record<string, readonly [number, number, number, number]>>;

const FONT = '"Baloo 2", system-ui, sans-serif';

function paintSigns(g: CanvasRenderingContext2D, size: number): void {
  const q = size / 4;
  g.clearRect(0, 0, size, size);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  /* The cafe's board, over its doors. */
  g.fillStyle = '#254a40';
  g.fillRect(0, 0, size, q);
  g.strokeStyle = '#e9d9b0';
  g.lineWidth = 6;
  g.strokeRect(18, 18, size - 36, q - 36);
  g.fillStyle = '#f8edd2';
  g.font = `700 ${String(q * 0.5)}px ${FONT}`;
  g.fillText(GREEN_CAFE_NAME, size / 2, q * 0.53);
  /* The park's own board. */
  g.fillStyle = '#f3e8cd';
  g.fillRect(0, q, q * 2, q * 2);
  g.fillStyle = '#2b5145';
  g.fillRect(0, q, q * 2, q * 0.62);
  g.fillStyle = '#fbf3df';
  g.font = `800 ${String(q * 0.36)}px ${FONT}`;
  g.fillText(GREEN_BOARD.title, q, q * 1.33);
  g.fillStyle = '#2d3a34';
  g.font = `700 ${String(q * 0.205)}px ${FONT}`;
  GREEN_BOARD.lines.forEach((line, i) => {
    g.fillText(line, q, q * (1.86 + i * 0.27));
  });
  /* A duck, stamped at the foot of it like a seal of office. */
  g.fillStyle = '#c9862d';
  g.beginPath();
  g.ellipse(q * 0.96, q * 2.68, q * 0.24, q * 0.12, 0, 0, Math.PI * 2);
  g.ellipse(q * 1.17, q * 2.5, q * 0.085, q * 0.085, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(q * 1.24, q * 2.48);
  g.lineTo(q * 1.36, q * 2.53);
  g.lineTo(q * 1.23, q * 2.55);
  g.fill();
  /* The jetty's. */
  g.fillStyle = '#f7efdc';
  g.fillRect(q * 2, q, q * 2, q);
  g.fillStyle = '#a5432f';
  g.font = `800 ${String(q * 0.46)}px ${FONT}`;
  g.fillText('TUB HIRE', q * 3, q * 1.4);
  g.fillStyle = '#4b4238';
  g.font = `700 ${String(q * 0.19)}px ${FONT}`;
  g.fillText('Please pull no plugs.', q * 3, q * 1.76);
  /* The chalk menu. */
  g.fillStyle = '#26302c';
  g.fillRect(q * 2, q * 2, q, q);
  g.fillStyle = '#efe9d8';
  g.font = `700 ${String(q * 0.13)}px ${FONT}`;
  ['Tea, hot', 'Tea, regretted', 'Biscuit, damp', 'Biscuit, very'].forEach((line, i) => {
    g.fillText(line, q * 2.5, q * (2.22 + i * 0.19));
  });
}

function signTexture(): CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const g = canvas.getContext('2d');
  if (g === null) return null;
  paintSigns(g, 1024);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  /* Painted again once the game's own face has loaded. */
  void document.fonts
    .load('700 48px "Baloo 2"')
    .then(() => {
      paintSigns(g, 1024);
      texture.needsUpdate = true;
    })
    .catch(() => undefined);
  return texture;
}

export type GreenMaterials = Record<GreenKey, MeshStandardMaterial | MeshBasicMaterial>;

export function greenMaterials(): GreenMaterials {
  const lawn = surfaceMaterial('grass', {
    tint: GREEN_COLOURS.lawn,
    vertexColors: true,
    macro: 0.5,
    normalScale: 0.7,
    ao: 0.5,
    scale: 1.1,
  });
  const signs = new MeshStandardMaterial({ map: signTexture(), roughness: 0.62 });
  signs.emissiveMap = signs.map;
  const glass = new MeshStandardMaterial({
    color: '#bcd2cd',
    roughness: 0.06,
    metalness: 0.1,
    transparent: true,
    opacity: 0.28,
    envMapIntensity: 1.6,
    depthWrite: false,
  });
  const plain = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  return {
    lawn,
    gravel: wearing('gravel', GREEN_COLOURS.gravel, 0.95, 2.2),
    boards: wearing('boards', GREEN_COLOURS.boards, 0.72, 1),
    tiles: wearing('tiles', GREEN_COLOURS.tiles, 0.78, 1.2),
    stone: wearing('stone', '#e8dfcc', 0.92, 1),
    planks: wearing('planks', '#e2c79c', 0.82, 0.9),
    plain,
    detail: plain,
    glass,
    glow: new MeshBasicMaterial({ vertexColors: true }),
    signs,
  };
}

/** Lamps, lit rooms and boards come up with the dark. */
export function lightMaterials(m: GreenMaterials, night: number): void {
  m.glow.color = new Color('#ffffff').multiplyScalar(0.85 + night * 1.9);
  if (m.signs instanceof MeshStandardMaterial) {
    m.signs.emissive.set('#ffffff');
    m.signs.emissiveIntensity = night * 0.45;
  }
}
