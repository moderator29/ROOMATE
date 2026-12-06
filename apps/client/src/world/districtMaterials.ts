/**
 * Three materials for a whole district.
 *
 * The colour of a building comes from the instance, not from the material
 * (`InstancedMesh.setColorAt`), so a hundred different facades still cost one
 * material and one draw call. Everything is Lambert and matte, because the
 * apartment references have no gloss, no metal and no reflections and the
 * street has to look like it belongs to the same game as the flat.
 */

import { DoubleSide, type Material, MeshLambertMaterial } from 'three';
import type { KitPart } from '@roomate/world';

export type MaterialClass = 'solid' | 'glass' | 'foliage';

/** Which material each kit part is made of. */
const CLASS_OF: Readonly<Record<KitPart, MaterialClass>> = {
  road: 'solid',
  pavement: 'solid',
  base: 'solid',
  band: 'solid',
  window: 'glass',
  door: 'solid',
  shopfront: 'glass',
  awning: 'solid',
  sign: 'solid',
  balcony: 'solid',
  roof: 'solid',
  stair: 'solid',
  trunk: 'solid',
  crown: 'foliage',
  post: 'solid',
  bench: 'solid',
  bin: 'solid',
  car: 'solid',
  planter: 'solid',
  stall: 'solid',
};

const cache = new Map<MaterialClass, Material>();

function make(kind: MaterialClass): Material {
  switch (kind) {
    case 'glass':
      // A pane is the sky seen through a hole: flat, slightly dark, no shine.
      return new MeshLambertMaterial({ transparent: true, opacity: 0.85 });
    case 'foliage':
      return new MeshLambertMaterial({ side: DoubleSide, flatShading: true });
    default:
      return new MeshLambertMaterial({ flatShading: true });
  }
}

export function materialFor(part: KitPart): Material {
  const kind = CLASS_OF[part];
  const found = cache.get(kind);
  if (found !== undefined) return found;
  const made = make(kind);
  cache.set(kind, made);
  return made;
}

/** Drops every cached material. The preview harness calls this on teardown. */
export function disposeDistrictMaterials(): void {
  for (const material of cache.values()) material.dispose();
  cache.clear();
}
