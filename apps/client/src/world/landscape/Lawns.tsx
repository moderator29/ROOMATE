/**
 * Lawns: every grass rectangle the placement rules hand over, in one merged
 * mesh and one draw call, with a mown-grass texture painted at start-up and
 * laid in world space so neighbouring lawns meet without a seam.
 *
 * The texture is a tile of short blades in two mowing directions, so a lawn
 * reads as mown grass from the street and as stripes from above, as the
 * references' front gardens do.
 */

import { useEffect, useMemo } from 'react';
import {
  BufferGeometry,
  DataTexture,
  Float32BufferAttribute,
  LinearMipmapLinearFilter,
  LinearFilter,
  MeshLambertMaterial,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  UnsignedByteType,
} from 'three';
import type { LawnRecord } from '@roomate/world';

/** Metres of lawn one tile of the texture covers. */
const TILE_METRES = 3;
/** The edging between lawn and path: a dark steel strip, this wide. */
const EDGE_METRES = 0.07;
const EDGE_SHADE = 0.42;
const LAWN_COLOUR = '#7aa752';

function hash(x: number, y: number, salt: number): number {
  let h = 2_166_136_261 ^ salt;
  h = Math.imul(h ^ x, 16_777_619);
  h = Math.imul(h ^ y, 16_777_619);
  h ^= h >>> 13;
  return ((h >>> 0) % 4096) / 4096;
}

/** Smooth value noise on a wrapping lattice, for clumps that tile. */
function smooth(x: number, y: number, cells: number, size: number, salt: number): number {
  const fx = (x / size) * cells;
  const fy = (y / size) * cells;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const ease = (t: number): number => t * t * (3 - 2 * t);
  const at = (i: number, j: number): number =>
    hash(((i % cells) + cells) % cells, ((j % cells) + cells) % cells, salt);
  const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * ease(tx);
  const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * ease(tx);
  return top + (bottom - top) * ease(ty);
}

/**
 * A tile of mown grass, pure: two soft mowing stripes, clumps that tile,
 * and short blades leaning the way the mower went in each stripe.
 */
export function paintLawn(size = 256): Uint8Array {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      /* Stripe value eases across its edge rather than stepping. */
      const across = (x / size) * 2;
      const stripe = 0.955 + 0.045 * Math.cos(across * Math.PI);
      const lean = Math.cos(across * Math.PI) > 0 ? 1 : -1;
      const blade = hash(x + lean * (y >> 2), y >> 2, 7) * 0.16 + hash(x, y, 3) * 0.08;
      const clump = smooth(x, y, 8, size, 11) * 0.12 + smooth(x, y, 32, size, 5) * 0.06;
      const v = Math.min(1, (0.7 + blade + clump) * stripe);
      const i = (y * size + x) * 4;
      data[i] = Math.round(255 * v * 0.97);
      data[i + 1] = Math.round(255 * v);
      data[i + 2] = Math.round(255 * v * 0.88);
      data[i + 3] = 255;
    }
  }
  return data;
}

let shared: DataTexture | null = null;

function lawnTexture(): DataTexture {
  if (shared !== null) return shared;
  const texture = new DataTexture(paintLawn(), 256, 256, RGBAFormat, UnsignedByteType);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  shared = texture;
  return texture;
}

/** Every lawn as one geometry of flat quads, UVs in world metres. */
export function lawnGeometry(lawns: readonly LawnRecord[]): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colours: number[] = [];
  const indices: number[] = [];
  const quad = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    y: number,
    shade: number,
  ): void => {
    const base = positions.length / 3;
    for (const [x, z] of [
      [minX, maxZ],
      [maxX, maxZ],
      [maxX, minZ],
      [minX, minZ],
    ] as const) {
      positions.push(x, y, z);
      normals.push(0, 1, 0);
      uvs.push(x / TILE_METRES, z / TILE_METRES);
      colours.push(shade, shade, shade);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  for (const lawn of lawns) {
    const { minX, maxX, minZ, maxZ } = lawn.bounds;
    const y = lawn.y + 0.015;
    quad(minX, maxX, minZ, maxZ, y, 1);
    /* Edging all round, a hair proud of the grass: where lawn meets path. */
    const e = EDGE_METRES;
    const ey = y + 0.012;
    quad(minX, maxX, maxZ - e, maxZ, ey, EDGE_SHADE);
    quad(minX, maxX, minZ, minZ + e, ey, EDGE_SHADE);
    quad(minX, minX + e, minZ, maxZ, ey, EDGE_SHADE);
    quad(maxX - e, maxX, minZ, maxZ, ey, EDGE_SHADE);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  return geometry;
}

export function Lawns({
  lawns,
}: {
  readonly lawns: readonly LawnRecord[];
}): React.JSX.Element | null {
  const geometry = useMemo(() => lawnGeometry(lawns), [lawns]);
  const material = useMemo(
    () => new MeshLambertMaterial({ color: LAWN_COLOUR, map: lawnTexture(), vertexColors: true }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  if (lawns.length === 0) return null;
  return <mesh geometry={geometry} material={material} />;
}
