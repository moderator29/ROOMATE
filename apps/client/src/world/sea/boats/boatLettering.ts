/**
 * Every boat's name and registration, painted once into one atlas: white
 * letters on clear, one cell a boat, so a harbour full of named hulls is
 * one texture and one draw call. A plate's ink is its instance colour
 * (dark on a light hull, light on a dark one), and the shader picks the
 * cell from a per-instance offset (`aCell`).
 */

import { createContext } from 'react';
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
    const cx = (i % COLS) * CELL_W + CELL_W / 2;
    const top = Math.floor(i / COLS) * CELL_H;
    g.font = `800 100px ${TYPE}`;
    const width = g.measureText(name).width;
    const squeeze = Math.min(1, (CELL_W - 56) / Math.max(1, width));
    g.save();
    g.translate(cx, top + 76);
    g.scale(squeeze, 1);
    g.fillText(name, 0, 0);
    g.restore();
    g.font = `700 52px ${TYPE}`;
    g.fillText(reg, cx, top + 156);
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
