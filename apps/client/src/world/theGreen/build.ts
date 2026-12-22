/** A set of batches, one per material, that whole things are added to from their own frame. */

import { BufferGeometry, Matrix4, type Color } from 'three';
import { Batch } from '../districts/batch.ts';
import { GREEN_KEYS, type GreenKey } from './greenMaterials.ts';

export type Kit = Record<GreenKey, Batch>;

export function emptyKit(): Kit {
  return Object.fromEntries(GREEN_KEYS.map((key) => [key, new Batch()])) as Kit;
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

export type Tint = Color;
