/**
 * A handful of materials and shapes for a whole district.
 *
 * The colour of a building comes from the instance, not from the material
 * (`InstancedMesh.setColorAt`), so a hundred different facades still cost one
 * material. Since `docs/QUALITY-BAR.md` (14 December) the materials are
 * physically based: tarmac, slabs, plaster and road paint each have their
 * own grain, normal and roughness, and glass reflects the sky.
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
  MeshStandardMaterial,
} from 'three';
import { SURFACE_DETAIL, type SurfaceId } from '@roomate/content';
import type { KitPart } from '@roomate/world';
import {
  detailShaderPatch,
  groundShaderPatch,
  surfaceDetailMap,
  type TileUniform,
} from './detailMap.ts';
import { dressIfLoaded } from '../render/surfaceMaps.ts';

/** One shape and one material: one `InstancedMesh`, one draw call. */
export type Batch =
  'box' | 'asphalt' | 'paving' | 'paint' | 'chunk' | 'glass' | 'blob' | 'glow' | 'roof';

/** Which batch each kit part goes up in. */
const BATCH_OF: Readonly<Record<KitPart, Batch>> = {
  /*
   * Flat in life, and flat here: a carriageway, a kerb, a painted line —
   * each in its own surface now (`docs/QUALITY-BAR.md`): tarmac, slabs and
   * road paint are three materials in the reference, not one grey.
   */
  road: 'asphalt',
  pavement: 'paving',
  marking: 'paint',
  /* Everything with a body to it, chamfered. One draw call for all of it. */
  base: 'chunk',
  band: 'chunk',
  window: 'glass',
  door: 'chunk',
  shopfront: 'glass',
  awning: 'chunk',
  sign: 'chunk',
  balcony: 'chunk',
  roof: 'roof',
  stair: 'chunk',
  trunk: 'chunk',
  crown: 'blob',
  /* A blank sign's disc, a postbox's cap, a hydrant's bonnet: the same
     blob a tree crown is, so the street's furniture adds no draw call. */
  dome: 'blob',
  /* A warning sign's triangular face: the hipped roof shape stood on end. */
  wedge: 'roof',
  post: 'chunk',
  bench: 'chunk',
  bin: 'chunk',
  planter: 'chunk',
  stall: 'chunk',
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
 * A box with its edges taken off.
 *
 * Twenty of twenty-one kit parts were the same hard-cornered cube
 * (`docs/world/WHY-EVERYTHING-IS-A-BOX.md`), and the single loudest thing
 * about a cube is the highlight running down a 90-degree edge: it is what
 * makes a building read as packaging and a bench as a crate. A chamfer
 * catches the light as a third tone between the two faces, which is what
 * the chunky props in `docs/refs/` have and ours did not.
 *
 * One geometry for every part with a body to it, so the whole district's
 * chamfering costs **one draw call**. The bevel is in unit space, so it
 * scales with the instance: a 20 cm chamfer on a ten-metre facade, three
 * millimetres on a floor band. 44 triangles against a box's 12.
 *
 * `docs/GRAPHICS.md` §0: this is the same art direction, executed. No new
 * palette, no new camera, no new idiom.
 */
function chamferedBox(bevel: number): BufferGeometry {
  const inner = 0.5 - bevel;
  const signs = [-1, 1] as const;
  /* Three vertices a corner: one pushed out along each axis. */
  const positions: number[] = [];
  /*
   * And a texture coordinate for each of them, box-projected.
   *
   * Without this attribute the shape had no UVs at all, so every chamfered
   * part in the district — every facade, bench, awning, sign and stall —
   * sampled one texel of the shared grain and came out a flat colour,
   * while the road, a plain box, got the grain the comment above the
   * material promises to the whole street. A vertex belongs to one of the
   * three faces that meet at its corner, which is the face it was pushed
   * out along, so each is projected from that face: the six flats, which
   * are all of a part anyone looks at, come out exactly square, and the
   * chamfer strips between them carry the projection round the edge.
   *
   * The axis order matches `BoxGeometry`'s own, so one shader patch scales
   * the grain for both shapes.
   */
  const uvs: number[] = [];
  const corner = new Map<string, readonly number[]>();
  for (const i of signs) {
    for (const j of signs) {
      for (const k of signs) {
        const base = positions.length / 3;
        positions.push(
          i * 0.5,
          j * inner,
          k * inner,
          i * inner,
          j * 0.5,
          k * inner,
          i * inner,
          j * inner,
          k * 0.5,
        );
        uvs.push(
          k * inner + 0.5,
          j * inner + 0.5,
          i * inner + 0.5,
          k * inner + 0.5,
          i * inner + 0.5,
          j * inner + 0.5,
        );
        corner.set(`${i},${j},${k}`, [base, base + 1, base + 2]);
      }
    }
  }
  const vertexAt = (i: number, j: number, k: number, axis: number): number => {
    const found = corner.get(`${i},${j},${k}`);
    if (found === undefined) throw new Error('no such corner');
    const index = found[axis];
    if (index === undefined) throw new Error('no such axis');
    return index;
  };

  const index: number[] = [];
  /** A convex face, fanned, and wound so its normal points away from centre. */
  const face = (ring: readonly number[]): void => {
    for (let step = 1; step + 1 < ring.length; step += 1) {
      const a = ring[0];
      const b = ring[step];
      const c = ring[step + 1];
      if (a === undefined || b === undefined || c === undefined) continue;
      index.push(...wound(positions, a, b, c));
    }
  };

  /* The six flats. */
  for (let axis = 0; axis < 3; axis += 1) {
    for (const sign of signs) {
      const others = [0, 1, 2].filter((other) => other !== axis);
      const [u, v] = others as [number, number];
      const ring: number[] = [];
      for (const [du, dv] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        const at = [0, 0, 0];
        at[axis] = sign;
        at[u] = du;
        at[v] = dv;
        ring.push(vertexAt(at[0] ?? 0, at[1] ?? 0, at[2] ?? 0, axis));
      }
      face(ring);
    }
  }

  /* The twelve edge chamfers. */
  for (let along = 0; along < 3; along += 1) {
    const others = [0, 1, 2].filter((other) => other !== along);
    const [u, v] = others as [number, number];
    for (const du of signs) {
      for (const dv of signs) {
        const ends = signs.map((end) => {
          const at = [0, 0, 0];
          at[along] = end;
          at[u] = du;
          at[v] = dv;
          return at;
        });
        const [first, second] = ends as [number[], number[]];
        face([
          vertexAt(first[0] ?? 0, first[1] ?? 0, first[2] ?? 0, u),
          vertexAt(first[0] ?? 0, first[1] ?? 0, first[2] ?? 0, v),
          vertexAt(second[0] ?? 0, second[1] ?? 0, second[2] ?? 0, v),
          vertexAt(second[0] ?? 0, second[1] ?? 0, second[2] ?? 0, u),
        ]);
      }
    }
  }

  /* The eight corners. */
  for (const i of signs) {
    for (const j of signs) {
      for (const k of signs) {
        face([vertexAt(i, j, k, 0), vertexAt(i, j, k, 1), vertexAt(i, j, k, 2)]);
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Three indices, wound so the triangle faces away from the origin.
 *
 * The shape is convex and centred, so its outside is simply the direction
 * its centroid lies in: no winding table to get wrong, and a face that
 * came out inside-out cannot survive this.
 */
function wound(positions: readonly number[], a: number, b: number, c: number): readonly number[] {
  const at = (index: number): readonly [number, number, number] => [
    positions[index * 3] ?? 0,
    positions[index * 3 + 1] ?? 0,
    positions[index * 3 + 2] ?? 0,
  ];
  const [ax, ay, az] = at(a);
  const [bx, by, bz] = at(b);
  const [cx, cy, cz] = at(c);
  const ux = bx - ax;
  const uy = by - ay;
  const uz = bz - az;
  const vx = cx - ax;
  const vy = cy - ay;
  const vz = cz - az;
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const mx = (ax + bx + cx) / 3;
  const my = (ay + by + cy) / 3;
  const mz = (az + bz + cz) / 3;
  return nx * mx + ny * my + nz * mz >= 0 ? [a, b, c] : [a, c, b];
}

/** How much of a part's own size the chamfer takes. Measured by eye. */
const BEVEL = 0.055;

const CHUNK = chamferedBox(BEVEL);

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
    -0.5,
    -0.5,
    -0.5,
    0.5,
    -0.5,
    -0.5,
    0.5,
    -0.5,
    0.5,
    -0.5,
    -0.5,
    0.5,
    0,
    0.5,
    -ridge,
    0,
    0.5,
    ridge,
  ]);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  /*
   * Projected from above, like a roof plan. The slopes take the grain a
   * little compressed up the pitch, which is what a tiled slope does to a
   * course anyway; the alternative is unwrapping four triangles for a
   * shape whose whole job is to be seen from a three-quarter camera.
   */
  geometry.setAttribute(
    'uv',
    new BufferAttribute(
      new Float32Array([0, 0, 1, 0, 1, 1, 0, 1, 0.5, 0.5 - ridge, 0.5, 0.5 + ridge]),
      2,
    ),
  );
  const corners = [...positions];
  const index: number[] = [];
  const add = (a: number, b: number, c: number): void => {
    index.push(...wound(corners, a, b, c));
  };
  // The two long slopes.
  add(0, 4, 5);
  add(0, 5, 3);
  add(1, 2, 5);
  add(1, 5, 4);
  // The two hips, at the ends.
  add(0, 1, 4);
  add(3, 5, 2);
  // The underside, so a roof seen from below is not a hole.
  add(0, 3, 2);
  add(0, 2, 1);
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const ROOF = hippedRoof();

export function geometryForBatch(batch: Batch): BufferGeometry {
  if (batch === 'blob') return BLOB;
  if (batch === 'roof') return ROOF;
  if (batch === 'chunk') return CHUNK;
  return UNIT_BOX;
}

/** How many triangles one copy of a batch's shape is. */
export function trianglesOfBatch(batch: Batch): number {
  const shape = geometryForBatch(batch);
  return (shape.index?.count ?? shape.getAttribute('position').count) / 3;
}

/** Which streamed surface set dresses each batch, once it has arrived. */
export const SURFACE_OF_BATCH: Readonly<Partial<Record<Batch, SurfaceId>>> = {
  asphalt: 'asphalt',
  paving: 'paving',
  chunk: 'plaster',
};

const cache = new Map<Batch, Material>();

/**
 * The grain on every opaque surface in the street, until the real surface
 * maps arrive.
 *
 * `docs/GRAPHICS.md` §5: one generated tiling map multiplied into the
 * instance's own colour, so concrete has a tooth and tarmac is rough from
 * the first frame. `surfaceMaps.ts` swaps the CC0 sets in after first load;
 * the tile uniform travels with the material so that swap is not a
 * recompile.
 *
 * Standard rather than Lambert since the quality bar: the sky's image now
 * lights the street, and only a physically based material takes it — a
 * matte facade a little, a wet road and a shop window a lot.
 */
function grained(
  material: MeshStandardMaterial,
  ground?: 'asphalt' | 'paint' | 'paving',
): MeshStandardMaterial {
  const tiles: TileUniform = { value: SURFACE_DETAIL.tilesPerMetre };
  material.map = surfaceDetailMap();
  material.userData.roomateTiles = tiles;
  /* The ground takes its winter from its own patch: the lying-snow cover leaves it be. */
  if (ground !== undefined) material.userData.roomateGround = ground;
  material.onBeforeCompile = (shader) => {
    detailShaderPatch(shader, tiles);
    if (ground !== undefined) groundShaderPatch(shader, ground);
  };
  /* The patch differs by surface while its source text does not, and three
     keys its program cache on that text: without this, the asphalt's
     program would be reused for a facade. */
  material.customProgramCacheKey = () => `roomate-${ground ?? 'grain'}`;
  return material;
}

function make(batch: Batch): Material {
  switch (batch) {
    case 'glass':
      /* A pane: dark, smooth and reflecting the sky, which is what makes a
         shopfront read as glass rather than as a grey card. */
      return new MeshStandardMaterial({
        transparent: true,
        opacity: 0.88,
        roughness: 0.08,
        metalness: 0.2,
      });
    case 'blob':
      return grained(
        new MeshStandardMaterial({ side: DoubleSide, flatShading: true, roughness: 0.95 }),
      );
    case 'glow':
      /*
       * Light coming out of something, which is the one thing on a street
       * that must not be lit by the sun. Unlit and untone-mapped, so a
       * window at midnight is as bright as the shop behind it is, and
       * faded in over the dusk hour by the same strength the lamps use.
       */
      return new MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false });
    case 'paint':
      /* Road paint is smoother than the tarmac under it, and catches the sky. */
      return grained(new MeshStandardMaterial({ roughness: 0.55 }), 'paint');
    case 'asphalt':
      return grained(new MeshStandardMaterial({ roughness: 0.9 }), 'asphalt');
    case 'paving':
      return grained(new MeshStandardMaterial({ roughness: 0.85 }), 'paving');
    default:
      return grained(new MeshStandardMaterial({ flatShading: true, roughness: 0.9 }));
  }
}

export function materialForBatch(batch: Batch): Material {
  const found = cache.get(batch);
  if (found !== undefined) return found;
  const made = make(batch);
  dressIfLoaded(made, SURFACE_OF_BATCH[batch]);
  cache.set(batch, made);
  return made;
}

/** The materials made so far, for the surface maps to dress when they land. */
export function madeMaterials(): ReadonlyMap<Batch, Material> {
  return cache;
}
