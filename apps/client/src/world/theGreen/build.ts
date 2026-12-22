/** A set of batches, one per material, that whole things are added to from their own frame. */

import { DISTRICT_SURFACES, GREEN_SURFACES } from '@roomate/content';
import { type BufferGeometry, Float32BufferAttribute, Matrix4 } from 'three';
import { Batch } from '../districts/batch.ts';
import { GREEN_KEYS, type GreenKey } from './greenMaterials.ts';

export type Kit = Record<GreenKey, Batch>;

export function emptyKit(): Kit {
  return Object.fromEntries(GREEN_KEYS.map((key) => [key, new Batch()])) as Kit;
}

/** Metres one tile of a textured material covers. */
export const TILE_METRES: Readonly<Partial<Record<GreenKey, number>>> = {
  lawn: DISTRICT_SURFACES.grass.metresPerTile * 1.1,
  gravel: GREEN_SURFACES.gravel.metresPerTile,
  boards: GREEN_SURFACES.boards.metresPerTile,
  tiles: GREEN_SURFACES.tiles.metresPerTile,
  stone: GREEN_SURFACES.stone.metresPerTile,
  planks: GREEN_SURFACES.planks.metresPerTile,
  hallPlanks: GREEN_SURFACES.planks.metresPerTile,
};

/**
 * Lays a texture on by the metre, along whichever way each face looks, so
 * a board is one width on every piece. Done in a thing's own frame, before
 * it is turned to face the lake: its boards run with its walls.
 */
export function layTexture(geometry: BufferGeometry, metres: number): void {
  const at = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = new Float32Array(at.count * 2);
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const [nx, ny, nz] = [normal.getX(i), normal.getY(i), normal.getZ(i)];
    const [ax, ay, az] = [Math.abs(nx), Math.abs(ny), Math.abs(nz)];
    if (ay >= ax && ay >= az) uv.set([x / metres, -z / metres], i * 2);
    else if (ax >= az) uv.set([(-z * Math.sign(nx)) / metres, y / metres], i * 2);
    else uv.set([(x * Math.sign(nz)) / metres, y / metres], i * 2);
  }
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
}

/** Builds a thing round its own origin, then stands it in the park. */
export function stand(
  into: Kit,
  x: number,
  y: number,
  z: number,
  turn: number,
  make: (own: Kit) => void,
): void {
  const own = emptyKit();
  make(own);
  const matrix = new Matrix4().makeRotationY(turn).setPosition(x, y, z);
  for (const key of GREEN_KEYS) {
    const geometry = own[key].build();
    if (geometry === null) continue;
    const metres = TILE_METRES[key];
    if (metres !== undefined) layTexture(geometry, metres);
    geometry.applyMatrix4(matrix);
    adopt(into[key], geometry);
  }
}

/** Adds a built geometry, keeping the colours its pieces already have. */
export function adopt(batch: Batch, geometry: BufferGeometry): void {
  const colours = geometry.getAttribute('color').clone();
  batch.add(geometry);
  geometry.setAttribute('color', colours);
}
