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
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  IcosahedronGeometry,
  type Material,
  MeshBasicMaterial,
  MeshLambertMaterial,
} from 'three';
import type { KitPart } from '@roomate/world';

/** One shape and one material: one `InstancedMesh`, one draw call. */
export type Batch = 'box' | 'glass' | 'blob' | 'glow' | 'roof';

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
  roof: 'roof',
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

/**
 * A hipped roof: four slopes to a short ridge, and eaves that overhang.
 *
 * The loudest box in the frame was the one on top of every building. A
 * district of flat-capped cubes reads as packaging however good the paint
 * is, and `docs/world/WHY-EVERYTHING-IS-A-BOX.md` is the whole argument.
 * It costs exactly one draw call for the district — a shape is uploaded
 * once and the hundred and eighteen roofs are instances of it — and the
 * ridge runs along the building's own depth, so a terrace of them is a run
 * of pitches rather than a shelf.
 *
 * Unit sized like every other part: the kit's instance scale makes it the
 * roof of a kiosk or of a six-storey tenement.
 */
function hippedRoof(): BufferGeometry {
  const ridge = 0.22;
  const positions = new Float32Array([
    // The four eaves corners, then the two ends of the ridge.
    -0.5, -0.5, -0.5,
    0.5, -0.5, -0.5,
    0.5, -0.5, 0.5,
    -0.5, -0.5, 0.5,
    0, 0.5, -ridge,
    0, 0.5, ridge,
  ]);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setIndex([
    // The two long slopes.
    0, 4, 5, 0, 5, 3,
    1, 2, 5, 1, 5, 4,
    // The two hips, at the ends.
    0, 1, 4,
    3, 5, 2,
    // The underside, so a roof seen from below is not a hole.
    0, 3, 2, 0, 2, 1,
  ]);
  geometry.computeVertexNormals();
  return geometry;
}

const ROOF = hippedRoof();

export function geometryForBatch(batch: Batch): BufferGeometry {
  if (batch === 'blob') return BLOB;
  if (batch === 'roof') return ROOF;
  return UNIT_BOX;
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
