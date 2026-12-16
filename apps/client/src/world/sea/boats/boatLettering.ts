/**
 * Every boat's emblem, name, owner and registration, painted once into one atlas: white
 * letters on clear, one cell a boat, so a harbour full of named hulls is
 * one texture and one draw call. A plate's ink is its instance colour
 * (dark on a light hull, light on a dark one), and the shader picks the
 * cell from a per-instance offset (`aCell`).
 */

import { createContext } from 'react';
import { boatEmblem, boatOwner, type BoatEmblem } from '@roomate/content';
import {
  CanvasTexture,
  InstancedBufferAttribute,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Texture,
} from 'three';

const TYPE = '"Baloo 2", "Nunito", system-ui, sans-serif';
const COLS = 4;
/*
 * Big cells and big type, so a name reads crisp at a normal view distance
 * (founder, 16 December), in one atlas the whole harbour shares
 * (`LetteringContext`) so it costs one texture, not one per boat.
 */
const CELL_W = 768;
const CELL_H = 192;
/** The emblem's centre and radius, and the text column to its right, pixels in a cell. */
const EMBLEM_X = 96;
const EMBLEM_R = 70;
const TEXT_X = 186;
const TEXT_W = CELL_W - TEXT_X - 24;

/** One line, centred, squeezed (never cut) to the column's width. */
function fitText(
  g: CanvasRenderingContext2D,
  text: string,
  font: string,
  cx: number,
  y: number,
  width: number,
): void {
  g.font = font;
  const squeeze = Math.min(1, width / Math.max(1, g.measureText(text).width));
  g.save();
  g.translate(cx, y);
  g.scale(squeeze, 1);
  g.fillText(text, 0, 0);
  g.restore();
}

/** A boat's mark: a ring with a simple figure in it, in the plate's one ink. */
function drawEmblem(g: CanvasRenderingContext2D, emblem: BoatEmblem, x: number, y: number): void {
  const r = EMBLEM_R;
  g.save();
  g.translate(x, y);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 9;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.stroke();
  const k = r * 0.55;
  g.beginPath();
  switch (emblem) {
    case 'gull':
      g.moveTo(-k, -k * 0.1);
      g.quadraticCurveTo(-k * 0.5, -k * 0.7, 0, k * 0.1);
      g.quadraticCurveTo(k * 0.5, -k * 0.7, k, -k * 0.1);
      g.lineWidth = 11;
      g.stroke();
      break;
    case 'star':
      for (let j = 0; j < 10; j += 1) {
        const a = -Math.PI / 2 + (j * Math.PI) / 5;
        const rr = j % 2 === 0 ? k : k * 0.42;
        if (j === 0) g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      g.closePath();
      g.fill();
      break;
    case 'wave':
      for (const dy of [-k * 0.35, k * 0.35]) {
        g.moveTo(-k, dy);
        g.bezierCurveTo(-k * 0.5, dy - k * 0.45, -k * 0.1, dy + k * 0.45, k * 0.35, dy);
        g.quadraticCurveTo(k * 0.7, dy - k * 0.3, k, dy);
      }
      g.lineWidth = 10;
      g.stroke();
      break;
    case 'sun':
      g.arc(0, 0, k * 0.45, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      for (let j = 0; j < 8; j += 1) {
        const a = (j * Math.PI) / 4;
        g.moveTo(Math.cos(a) * k * 0.68, Math.sin(a) * k * 0.68);
        g.lineTo(Math.cos(a) * k, Math.sin(a) * k);
      }
      g.lineWidth = 8;
      g.stroke();
      break;
    case 'anchor':
      g.moveTo(0, -k * 0.65);
      g.lineTo(0, k * 0.85);
      g.moveTo(-k * 0.45, -k * 0.3);
      g.lineTo(k * 0.45, -k * 0.3);
      g.moveTo(-k * 0.8, k * 0.25);
      g.quadraticCurveTo(-k * 0.6, k * 0.95, 0, k * 0.85);
      g.quadraticCurveTo(k * 0.6, k * 0.95, k * 0.8, k * 0.25);
      g.lineWidth = 9;
      g.stroke();
      g.beginPath();
      g.arc(0, -k * 0.8, k * 0.17, 0, Math.PI * 2);
      g.stroke();
      break;
    case 'shell':
      g.moveTo(0, k * 0.8);
      g.arc(0, k * 0.8, k * 1.45, -Math.PI * 0.78, -Math.PI * 0.22);
      g.closePath();
      g.fill();
      break;
    case 'pawprint':
      g.ellipse(0, k * 0.3, k * 0.42, k * 0.36, 0, 0, Math.PI * 2);
      for (const [px, py] of [
        [-k * 0.62, -k * 0.2],
        [-k * 0.22, -k * 0.58],
        [k * 0.22, -k * 0.58],
        [k * 0.62, -k * 0.2],
      ] as const) {
        g.moveTo(px + k * 0.17, py);
        g.arc(px, py, k * 0.17, 0, Math.PI * 2);
      }
      g.fill();
      break;
    case 'moon':
      g.arc(0, 0, k * 0.8, Math.PI * 0.3, Math.PI * 1.7);
      g.arc(k * 0.35, 0, k * 0.62, Math.PI * 1.55, Math.PI * 0.45, true);
      g.closePath();
      g.fill();
      break;
  }
  g.restore();
}

/** The harbour's one atlas, handed down to every boat that carries a name. */
export const LetteringContext = createContext<Lettering | null>(null);

export interface Lettering {
  readonly texture: Texture | null;
  /** The atlas cell of a name and registration pair, as a uv offset. */
  readonly cell: (key: string) => readonly [number, number];
  readonly scale: readonly [number, number];
}

export const plateKey = (name: string, registration: string): string => `${name}|${registration}`;

export function makeLettering(entries: readonly (readonly [string, string])[]): Lettering {
  const keys = [...new Set(entries.map(([name, reg]) => plateKey(name, reg)))];
  const rows = Math.max(1, Math.ceil(keys.length / COLS));
  const height = rows * CELL_H;
  const scale: readonly [number, number] = [1 / COLS, CELL_H / height];
  const cells = new Map<string, readonly [number, number]>();
  keys.forEach((key, i) => {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    /* uv runs bottom-up; the canvas top-down. */
    cells.set(key, [col / COLS, 1 - ((row + 1) * CELL_H) / height]);
  });
  const cell = (key: string): readonly [number, number] => cells.get(key) ?? [0, 0];
  if (typeof document === 'undefined') return { texture: null, cell, scale };

  const canvas = document.createElement('canvas');
  canvas.width = COLS * CELL_W;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (g === null) return { texture: null, cell, scale };
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  keys.forEach((key, i) => {
    const [name = '', reg = ''] = key.split('|');
    const left = (i % COLS) * CELL_W;
    const top = Math.floor(i / COLS) * CELL_H;
    drawEmblem(g, boatEmblem(name), left + EMBLEM_X, top + CELL_H / 2);
    const cx = left + TEXT_X + TEXT_W / 2;
    fitText(g, name, `800 96px ${TYPE}`, cx, top + 72, TEXT_W);
    fitText(g, `${boatOwner(name)}  ·  ${reg}`, `700 44px ${TYPE}`, cx, top + 152, TEXT_W);
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 16;
  texture.generateMipmaps = true;
  return { texture, cell, scale };
}

/** A plate: a plane, its cell chosen per instance. Width and height in metres. */
export function plateGeometry(width: number, height: number, count: number): PlaneGeometry {
  const geometry = new PlaneGeometry(width, height);
  geometry.setAttribute(
    'aCell',
    new InstancedBufferAttribute(new Float32Array(Math.max(1, count) * 2), 2),
  );
  return geometry;
}

/** The plates' material: the atlas, cut to each instance's cell, in its instance colour. */
export function plateMaterial(lettering: Lettering): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    map: lettering.texture,
    transparent: true,
    alphaTest: 0.08,
    roughness: 0.6,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    depthWrite: false,
  });
  const [sx, sy] = lettering.scale;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aCell;')
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = vMapUv * vec2(${sx.toFixed(6)}, ${sy.toFixed(6)}) + aCell;\n#endif`,
      );
  };
  material.customProgramCacheKey = () => `boat-plate-${sx}-${sy}`;
  return material;
}
