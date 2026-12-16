/**
 * Triangles collected into the three kinds of mesh a vehicle is drawn from.
 *
 * Every vehicle is three pieces of geometry, so the whole street is three
 * batched draws (`../fleet.ts`):
 *
 * - **body**: paint, trim, tyres-off interior and every small part, with a
 *   vertex colour and a `paint` weight. Where `paint` is 1 the vertex takes
 *   the vehicle's own colour; where it is 0 it keeps its vertex colour, so a
 *   black grille stays black on a red car and the same mesh is every paint.
 * - **glass**: the windows, alone, so they can be one transparent material.
 * - **lamps**: every lens, with a `lamp` role so one shader can light the
 *   brake lamps of one car and the indicators of another in the same draw.
 *
 * Built as loose triangles and welded at the end, so a hard colour edge (a
 * window frame, a door seam) stays hard and a smooth panel stays smooth.
 */

import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import type { LampRole } from '@roomate/content';

/** The lamp roles as numbers, for the shader. Indicators split by side. */
export const LAMP_CODE = {
  head: 0,
  tail: 1,
  'indicator-left': 2,
  'indicator-right': 3,
  reverse: 4,
  sign: 5,
} as const;

export type LampCode = (typeof LAMP_CODE)[keyof typeof LAMP_CODE];

export function lampCode(role: LampRole, x: number): LampCode {
  if (role === 'indicator')
    return x >= 0 ? LAMP_CODE['indicator-left'] : LAMP_CODE['indicator-right'];
  return LAMP_CODE[role];
}

export type Vec = readonly [number, number, number];

const scratch = new Color();

/** One growing mesh: positions, normals and whatever else its kind carries. */
export class TriangleSink {
  readonly positions: number[] = [];
  readonly normals: number[] = [];
  readonly colours: number[] = [];
  /** `paint` for a body, `lamp` for the lenses; unused for glass. */
  readonly extra: number[] = [];

  constructor(
    private readonly withColour: boolean,
    private readonly extraName: 'paint' | 'lamp' | null,
  ) {}

  get triangles(): number {
    return this.positions.length / 9;
  }

  /** One triangle, its own normals per corner, one colour and one extra value. */
  triangle(a: Vec, b: Vec, c: Vec, na: Vec, nb: Vec, nc: Vec, colour: string, extra: number): void {
    /* A fold in the skin (a window line run onto the roof edge) leaves faces
       with no area: nothing to draw, and they would only cost the budget. */
    if (degenerate(a, b, c)) return;
    this.positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.normals.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]);
    if (this.withColour) {
      scratch.set(colour);
      for (let i = 0; i < 3; i += 1) this.colours.push(scratch.r, scratch.g, scratch.b);
    }
    if (this.extraName !== null) this.extra.push(extra, extra, extra);
  }

  /** One triangle with a colour at each corner, for a lens that is brighter in the middle. */
  shaded(
    corners: readonly [Vec, Vec, Vec],
    normals: readonly [Vec, Vec, Vec],
    colours: readonly [Color, Color, Color],
    extra: number,
  ): void {
    const [a, b, c] = corners;
    if (degenerate(a, b, c)) return;
    for (const p of corners) this.positions.push(p[0], p[1], p[2]);
    for (const n of normals) this.normals.push(n[0], n[1], n[2]);
    if (this.withColour) for (const k of colours) this.colours.push(k.r, k.g, k.b);
    if (this.extraName !== null) this.extra.push(extra, extra, extra);
  }

  /** A triangle that works out its own flat normal. */
  flat(a: Vec, b: Vec, c: Vec, colour: string, extra: number): void {
    const n = faceNormal(a, b, c);
    this.triangle(a, b, c, n, n, n, colour, extra);
  }

  /** Everything from an indexed or loose geometry, moved by `at`. */
  geometry(source: BufferGeometry, colour: string, extra: number): void {
    const loose = source.index === null ? source : source.toNonIndexed();
    if (loose.getAttribute('normal') === undefined) loose.computeVertexNormals();
    const pos = loose.getAttribute('position');
    const nor = loose.getAttribute('normal');
    for (let i = 0; i + 2 < pos.count; i += 3) {
      const v = (k: number): Vec => [pos.getX(k), pos.getY(k), pos.getZ(k)];
      const n = (k: number): Vec => [nor.getX(k), nor.getY(k), nor.getZ(k)];
      this.triangle(v(i), v(i + 1), v(i + 2), n(i), n(i + 1), n(i + 2), colour, extra);
    }
    if (loose !== source) loose.dispose();
  }

  /** The finished mesh, welded where corners agree in every attribute. */
  build(): BufferGeometry {
    const welded = weld(
      this.positions,
      this.normals,
      this.withColour ? this.colours : null,
      this.extraName === null ? null : this.extra,
    );
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(welded.positions, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(welded.normals, 3));
    if (welded.colours !== null)
      geometry.setAttribute('color', new Float32BufferAttribute(welded.colours, 3));
    if (this.extraName !== null && welded.extra !== null) {
      geometry.setAttribute(this.extraName, new Float32BufferAttribute(welded.extra, 1));
    }
    geometry.setIndex(welded.index);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  }
}

interface Welded {
  readonly positions: number[];
  readonly normals: number[];
  readonly colours: number[] | null;
  readonly extra: number[] | null;
  readonly index: number[];
}

/**
 * Merge corners that agree in position, normal, colour and extra, into an
 * indexed mesh. An open-addressed table over quantised integers: the
 * library's string-keyed merge took more than half the fleet's build time.
 */
function weld(
  positions: readonly number[],
  normals: readonly number[],
  colours: readonly number[] | null,
  extra: readonly number[] | null,
): Welded {
  const count = positions.length / 3;
  const width = 10;
  const keys = new Int32Array(count * width);
  let size = 1;
  while (size < count * 2) size *= 2;
  const table = new Int32Array(size).fill(-1);
  const out: Welded = {
    positions: [],
    normals: [],
    colours: colours === null ? null : [],
    extra: extra === null ? null : [],
    index: [],
  };
  const key = new Int32Array(width);
  let unique = 0;
  for (let v = 0; v < count; v += 1) {
    key[0] = Math.round((positions[v * 3] ?? 0) * 1e4);
    key[1] = Math.round((positions[v * 3 + 1] ?? 0) * 1e4);
    key[2] = Math.round((positions[v * 3 + 2] ?? 0) * 1e4);
    key[3] = Math.round((normals[v * 3] ?? 0) * 1e3);
    key[4] = Math.round((normals[v * 3 + 1] ?? 0) * 1e3);
    key[5] = Math.round((normals[v * 3 + 2] ?? 0) * 1e3);
    key[6] = colours === null ? 0 : Math.round((colours[v * 3] ?? 0) * 255);
    key[7] = colours === null ? 0 : Math.round((colours[v * 3 + 1] ?? 0) * 255);
    key[8] = colours === null ? 0 : Math.round((colours[v * 3 + 2] ?? 0) * 255);
    key[9] = extra === null ? 0 : Math.round((extra[v] ?? 0) * 1e3);
    let hash = 2166136261;
    for (let k = 0; k < width; k += 1) hash = Math.imul(hash ^ (key[k] ?? 0), 16777619);
    let slot = (hash >>> 0) & (size - 1);
    let found = -1;
    for (;;) {
      const at = table[slot] ?? -1;
      if (at === -1) break;
      let same = true;
      for (let k = 0; k < width; k += 1) {
        if (keys[at * width + k] !== key[k]) {
          same = false;
          break;
        }
      }
      if (same) {
        found = at;
        break;
      }
      slot = (slot + 1) & (size - 1);
    }
    if (found === -1) {
      found = unique;
      unique += 1;
      table[slot] = found;
      keys.set(key, found * width);
      out.positions.push(
        positions[v * 3] ?? 0,
        positions[v * 3 + 1] ?? 0,
        positions[v * 3 + 2] ?? 0,
      );
      out.normals.push(normals[v * 3] ?? 0, normals[v * 3 + 1] ?? 0, normals[v * 3 + 2] ?? 0);
      if (colours !== null && out.colours !== null) {
        out.colours.push(colours[v * 3] ?? 0, colours[v * 3 + 1] ?? 0, colours[v * 3 + 2] ?? 0);
      }
      if (extra !== null && out.extra !== null) out.extra.push(extra[v] ?? 0);
    }
    out.index.push(found);
  }
  return out;
}

function degenerate(a: Vec, b: Vec, c: Vec): boolean {
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const uz = b[2] - a[2];
  const vx = c[0] - a[0];
  const vy = c[1] - a[1];
  const vz = c[2] - a[2];
  const cx = uy * vz - uz * vy;
  const cy = uz * vx - ux * vz;
  const cz = ux * vy - uy * vx;
  /* Twice the area, squared: under a square millimetre is nothing. */
  return cx * cx + cy * cy + cz * cz < 4e-12;
}

function faceNormal(a: Vec, b: Vec, c: Vec): Vec {
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const uz = b[2] - a[2];
  const vx = c[0] - a[0];
  const vy = c[1] - a[1];
  const vz = c[2] - a[2];
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const length = Math.hypot(nx, ny, nz);
  if (length === 0) return [0, 1, 0];
  return [nx / length, ny / length, nz / length];
}

/** The three sinks one vehicle fills. */
export interface VehicleSinks {
  readonly body: TriangleSink;
  readonly glass: TriangleSink;
  readonly lamps: TriangleSink;
}

export function vehicleSinks(): VehicleSinks {
  return {
    body: new TriangleSink(true, 'paint'),
    glass: new TriangleSink(false, null),
    lamps: new TriangleSink(true, 'lamp'),
  };
}
