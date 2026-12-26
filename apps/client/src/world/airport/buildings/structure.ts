/**
 * The airport's built structure as geometry: boxes, cylinders and vaulted
 * roofs with UVs in metres, collected by material and merged, so a whole
 * pier or the tower is a handful of draw calls with real textures tiled at
 * their real size.
 */

import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Which material a piece of structure is drawn in. */
export type StructureSlot =
  | 'cladding'
  | 'roof'
  | 'glass'
  /** The front the road sees, which glows at night with the halls behind it. */
  | 'glazing'
  | 'concrete'
  | 'steel'
  | 'dark'
  | 'white'
  | 'lit'
  | 'paving'
  | 'green'
  | 'foliage'
  | 'bark'
  | 'road'
  | 'paint'
  | 'hivis'
  | 'ceiling'
  | 'mown';

type Vec3 = readonly [number, number, number];

/** Rewrite a geometry's UVs so each face tiles in metres, by its facing. */
function metreUvs(g: BufferGeometry): BufferGeometry {
  const position = g.getAttribute('position');
  const normal = g.getAttribute('normal');
  const uv: number[] = [];
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const nx = Math.abs(normal.getX(i));
    const ny = Math.abs(normal.getY(i));
    const nz = Math.abs(normal.getZ(i));
    if (ny >= nx && ny >= nz) uv.push(x, z);
    else if (nx >= nz) uv.push(z, y);
    else uv.push(x, y);
  }
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return g;
}

/** Pieces of structure, by slot, to be merged. */
/** `S` names the materials: the airport's own slots unless a builder brings its own. */
export class Structure<S extends string = StructureSlot> {
  private readonly parts = new Map<S, BufferGeometry[]>();

  add(slot: S, g: BufferGeometry): this {
    const list = this.parts.get(slot) ?? [];
    list.push(g.index === null ? g : g.toNonIndexed());
    if (g.index !== null) g.dispose();
    this.parts.set(slot, list);
    return this;
  }

  /** A box by its centre and size, turned about y (radians) at its centre. */
  box(slot: S, centre: Vec3, size: Vec3, turn = 0): this {
    const g = new BoxGeometry(size[0], size[1], size[2]);
    g.rotateY(turn);
    g.translate(centre[0], centre[1], centre[2]);
    return this.add(slot, metreUvs(g));
  }

  /** A box from one ground point to another, a width across and a height up from a base. */
  beam(
    slot: S,
    from: readonly [number, number],
    to: readonly [number, number],
    width: number,
    base: number,
    height: number,
  ): this {
    const dx = to[0] - from[0];
    const dz = to[1] - from[1];
    const length = Math.hypot(dx, dz);
    if (length < 0.01) return this;
    return this.box(
      slot,
      [(from[0] + to[0]) / 2, base + height / 2, (from[1] + to[1]) / 2],
      [width, height, length],
      Math.atan2(dx, dz),
    );
  }

  /** An upright cylinder from a base. */
  cylinder(
    slot: S,
    centre: Vec3,
    radiusTop: number,
    radiusBottom: number,
    height: number,
    sides = 16,
  ): this {
    const g = new CylinderGeometry(radiusTop, radiusBottom, height, sides);
    g.translate(centre[0], centre[1] + height / 2, centre[2]);
    return this.add(slot, metreUvs(g));
  }

  /**
   * A barrel-vault roof along x: from x0 to x1, spanning z0 to z1, its eaves
   * at a height and its crown a rise above them, a skin of a thickness.
   */
  vault(
    slot: S,
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    eaves: number,
    rise: number,
    steps = 12,
  ): this {
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const span = z1 - z0;
    const point = (t: number): { z: number; y: number; nz: number; ny: number } => {
      const u = t * 2 - 1;
      const y = eaves + rise * (1 - u * u);
      const dy = (-2 * u * rise * 2) / span;
      const len = Math.hypot(dy, 1);
      return { z: z0 + t * span, y, nz: -dy / len, ny: 1 / len };
    };
    let arc = 0;
    for (let i = 0; i < steps; i += 1) {
      const a = point(i / steps);
      const b = point((i + 1) / steps);
      const a0 = arc;
      const step = Math.hypot(b.z - a.z, b.y - a.y);
      const quad: [number, number, typeof a][] = [
        [x0, a0, a],
        [x1, a0, a],
        [x1, a0 + step, b],
        [x0, a0 + step, b],
      ];
      for (const k of [0, 2, 1, 0, 3, 2]) {
        const [x, v, p] = quad[k] ?? [x0, 0, a];
        positions.push(x, p.y, p.z);
        normals.push(0, p.ny, p.nz);
        uvs.push(x, v);
      }
      arc = a0 + step;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(positions, 3));
    g.setAttribute('normal', new Float32BufferAttribute(normals, 3));
    g.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
    return this.add(slot, g);
  }

  /** Every slot's pieces as one geometry each. */
  build(): Map<S, BufferGeometry> {
    const out = new Map<S, BufferGeometry>();
    for (const [slot, list] of this.parts) {
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      out.set(slot, merged);
    }
    this.parts.clear();
    return out;
  }
}
