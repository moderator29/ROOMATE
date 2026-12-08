/**
 * Three materials and two shapes for a whole district — and one more of each
 * once the sun is down.
 *
 * The colour of a building comes from the instance, not from the material
 * (`InstancedMesh.setColorAt`), so a hundred different facades still cost one
 * material. Everything is Lambert and matte, because the apartment
 * references have no gloss, no metal and no reflections and the street has to
 * look like it belongs to the same game as the flat.
 *
 * **Batches, not parts.** Until today a street was one `InstancedMesh` per
 * kit part, which is nineteen draw calls for something made of three
 * materials and two shapes. A batch is a shape and a material, so the whole
 * district's boxes — road, kerb, facade, band, door, awning, sign, balcony,
 * roof, step, trunk, post, bench, bin, planter, stall and now the paint on
 * the road — go up in one call. That is what pays for the paint, the
 * crossings and the lit windows without moving the forty-call budget in
 * `docs/FEEL.md` §6.
 */

import {
  BoxGeometry,
  DoubleSide,
  IcosahedronGeometry,
  type Material,
  type BufferGeometry,
  MeshBasicMaterial,
  MeshLambertMaterial,
} from 'three';
import type { KitPart } from '@roomate/world';

/** One shape and one material: one `InstancedMesh`, one draw call. */
export type Batch = 'box' | 'glass' | 'blob' | 'glow';

/** Which batch each kit part goes up in. */
const BATCH_OF: Readonly<Record<KitPart, Batch>> = {
  road: 'box',
  pavement: 'box',
  marking: 'box',
  base: 'box',
  band: 'box',
  window: 'glass',
  door: 'box',
  shopfront: 'glass',
  awning: 'box',
  sign: 'box',
  balcony: 'box',
  roof: 'box',
  stair: 'box',
  trunk: 'box',
  crown: 'blob',
  post: 'box',
  bench: 'box',
  bin: 'box',
  planter: 'box',
  stall: 'box',
  glow: 'glow',
};

export function batchOf(part: KitPart): Batch {
  return BATCH_OF[part];
}

/** One unit box, shared by every square part in the district. */
const UNIT_BOX = new BoxGeometry(1, 1, 1);
/** A twenty-faced blob: a tree crown, a planter's planting, a lamp fitting. */
const BLOB = new IcosahedronGeometry(0.5, 0);

export function geometryForBatch(batch: Batch): BufferGeometry {
  return batch === 'blob' ? BLOB : UNIT_BOX;
}

const cache = new Map<Batch, Material>();

function make(batch: Batch): Material {
  switch (batch) {
    case 'glass':
      // A pane is the sky seen through a hole: flat, slightly dark, no shine.
      return new MeshLambertMaterial({ transparent: true, opacity: 0.85 });
    case 'blob':
      return new MeshLambertMaterial({ side: DoubleSide, flatShading: true });
    case 'glow':
      /*
       * Light coming out of something, which is the one thing on a street
       * that must not be lit by the sun. Unlit and untone-mapped, so a
       * window at midnight is as bright as the shop behind it is, and
       * faded in over the dusk hour by the same strength the lamps use.
       */
      return new MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false });
    default:
      return new MeshLambertMaterial({ flatShading: true });
  }
}

export function materialForBatch(batch: Batch): Material {
  const found = cache.get(batch);
  if (found !== undefined) return found;
  const made = make(batch);
  cache.set(batch, made);
  return made;
}
