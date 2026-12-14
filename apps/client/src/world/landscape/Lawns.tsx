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
const TILE_METRES = 2.5;
const LAWN_COLOUR = '#7aa752';

function hash(x: number, y: number, salt: number): number {
  let h = 2_166_136_261 ^ salt;
  h = Math.imul(h ^ x, 16_777_619);
  h = Math.imul(h ^ y, 16_777_619);
  h ^= h >>> 13;
  return ((h >>> 0) % 4096) / 4096;
}

/** A tile of mown grass: short blades, lighter and darker strips. Pure. */
export function paintLawn(size = 128): Uint8Array {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const stripe = Math.floor(x / (size / 2)) % 2 === 0 ? 1 : 0.92;
      const blade = hash(x, Math.floor(y / 3), 7) * 0.28 + hash(x >> 1, y, 3) * 0.12;
      const clump = hash(x >> 4, y >> 4, 11) * 0.1;
      const v = Math.round(255 * Math.min(1, (0.66 + blade + clump) * stripe));
      const i = (y * size + x) * 4;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = Math.round(v * 0.92);
      data[i + 3] = 255;
    }
  }
  return data;
}

let shared: DataTexture | null = null;

function lawnTexture(): DataTexture {
  if (shared !== null) return shared;
  const texture = new DataTexture(paintLawn(), 128, 128, RGBAFormat, UnsignedByteType);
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
  const indices: number[] = [];
  for (const lawn of lawns) {
    const { minX, maxX, minZ, maxZ } = lawn.bounds;
    const y = lawn.y + 0.015;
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
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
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
    () => new MeshLambertMaterial({ color: LAWN_COLOUR, map: lawnTexture() }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  if (lawns.length === 0) return null;
  return <mesh geometry={geometry} material={material} />;
}
