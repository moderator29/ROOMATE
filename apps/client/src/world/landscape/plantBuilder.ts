/**
 * The few primitives every plant is built from: a card (a textured quad,
 * alpha-tested), a tube (trunks, branches, stems) and a box (a hedge's dense
 * core). Each vertex also carries how far the wind may move it, so one
 * material can sway a palm and shiver a hedge (`windMaterial.ts`).
 */

import {
  BufferGeometry,
  type Color,
  Float32BufferAttribute,
  Uint16BufferAttribute,
  Vector3,
} from 'three';
import type { WindResponse } from '@roomate/content';
import { cellUv, type FoliageCell } from './foliageAtlas.ts';

export type Vec3 = readonly [number, number, number];

/** How the wind treats one vertex: 0 at the root, 1 at the very tip. */
export interface WindWeight {
  readonly sway: number;
  readonly flutter: number;
}

export class PlantBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly colours: number[] = [];
  private readonly wind: number[] = [];
  private readonly indices: number[] = [];

  /**
   * @param height The plant's height, so a vertex's sway is its height share.
   * @param response The species' wind numbers.
   */
  constructor(
    private readonly height: number,
    private readonly response: WindResponse,
  ) {}

  private vertex(
    p: Vec3,
    n: Vec3,
    uv: readonly [number, number],
    colour: Color,
    flutter: number,
  ): number {
    const index = this.positions.length / 3;
    this.positions.push(p[0], p[1], p[2]);
    const length = Math.hypot(n[0], n[1], n[2]) || 1;
    this.normals.push(n[0] / length, n[1] / length, n[2] / length);
    this.uvs.push(uv[0], uv[1]);
    this.colours.push(colour.r, colour.g, colour.b);
    const share = Math.max(0, Math.min(1, p[1] / this.height));
    this.wind.push(
      this.response.sway * Math.pow(share, 1.6),
      this.response.flutter * flutter,
      this.response.rate,
    );
    return index;
  }

  /**
   * A card: a quad from `base` along `up` (its height) and `right` (its
   * width, centred), showing one atlas cell bottom to top. `normal` is what
   * the lighting reads, not the card's own facing: pointing it out from the
   * crown's middle is what makes a cloud of flat cards light like a volume.
   */
  card(
    base: Vec3,
    up: Vec3,
    right: Vec3,
    cell: FoliageCell,
    colour: Color,
    normal: Vec3,
    flutter = 1,
  ): void {
    const cellArea = cellUv(cell);
    /* Every other card is mirrored, so neighbouring clusters never repeat
       the same leaf silhouette side by side. */
    const uv =
      (this.positions.length / 4) % 2 === 1
        ? { ...cellArea, u: cellArea.u + cellArea.du, du: -cellArea.du }
        : cellArea;
    const corner = (s: number, t: number): Vec3 => [
      base[0] + right[0] * s + up[0] * t,
      base[1] + right[1] * s + up[1] * t,
      base[2] + right[2] * s + up[2] * t,
    ];
    const a = this.vertex(corner(-0.5, 0), normal, [uv.u, uv.v], colour, flutter * 0.4);
    const b = this.vertex(corner(0.5, 0), normal, [uv.u + uv.du, uv.v], colour, flutter * 0.4);
    const c = this.vertex(corner(0.5, 1), normal, [uv.u + uv.du, uv.v + uv.dv], colour, flutter);
    const d = this.vertex(corner(-0.5, 1), normal, [uv.u, uv.v + uv.dv], colour, flutter);
    this.indices.push(a, b, c, a, c, d);
  }

  /**
   * A card bent along a path: a frond, a grass blade, a hanging spray. The
   * cell is stretched along the path's whole length.
   */
  ribbon(
    path: readonly Vec3[],
    side: Vec3,
    widths: readonly number[],
    cell: FoliageCell,
    colour: Color,
    normal: Vec3,
  ): void {
    const uv = cellUv(cell);
    const last = path.length - 1;
    let previous: [number, number] | null = null;
    path.forEach((p, i) => {
      const t = i / last;
      const half = (widths[i] ?? widths[widths.length - 1] ?? 0.2) / 2;
      const flutter = 0.3 + 0.7 * t;
      const left = this.vertex(
        [p[0] - side[0] * half, p[1] - side[1] * half, p[2] - side[2] * half],
        normal,
        [uv.u, uv.v + uv.dv * t],
        colour,
        flutter,
      );
      const right = this.vertex(
        [p[0] + side[0] * half, p[1] + side[1] * half, p[2] + side[2] * half],
        normal,
        [uv.u + uv.du, uv.v + uv.dv * t],
        colour,
        flutter,
      );
      if (previous !== null) {
        const [pl, pr] = previous;
        this.indices.push(pl, pr, right, pl, right, left);
      }
      previous = [left, right];
    });
  }

  /** A tapering tube along a path: a trunk, a branch, a palm's stem. */
  tube(
    path: readonly Vec3[],
    radii: readonly number[],
    sides: number,
    colour: Color,
    cell: FoliageCell = 'bark',
  ): void {
    const uv = cellUv(cell);
    const rings: number[][] = [];
    path.forEach((p, i) => {
      const next = path[Math.min(i + 1, path.length - 1)] ?? p;
      const prev = path[Math.max(i - 1, 0)] ?? p;
      const axis = new Vector3(next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]).normalize();
      const helper = Math.abs(axis.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
      const u = new Vector3().crossVectors(axis, helper).normalize();
      const w = new Vector3().crossVectors(axis, u).normalize();
      const radius = radii[i] ?? radii[radii.length - 1] ?? 0.05;
      const ring: number[] = [];
      for (let s = 0; s <= sides; s += 1) {
        const a = (s / sides) * Math.PI * 2;
        const n: Vec3 = [
          u.x * Math.cos(a) + w.x * Math.sin(a),
          u.y * Math.cos(a) + w.y * Math.sin(a),
          u.z * Math.cos(a) + w.z * Math.sin(a),
        ];
        ring.push(
          this.vertex(
            [p[0] + n[0] * radius, p[1] + n[1] * radius, p[2] + n[2] * radius],
            n,
            [uv.u + (uv.du * s) / sides, uv.v + uv.dv * ((i * 0.37) % 1)],
            colour,
            0,
          ),
        );
      }
      rings.push(ring);
    });
    for (let i = 0; i < rings.length - 1; i += 1) {
      const a = rings[i];
      const b = rings[i + 1];
      if (a === undefined || b === undefined) continue;
      for (let s = 0; s < sides; s += 1) {
        const a0 = a[s];
        const a1 = a[s + 1];
        const b0 = b[s];
        const b1 = b[s + 1];
        if (a0 === undefined || a1 === undefined || b0 === undefined || b1 === undefined) continue;
        this.indices.push(a0, a1, b1, a0, b1, b0);
      }
    }
  }

  /** An axis-aligned box, open at the bottom: a hedge's dense middle. */
  box(min: Vec3, max: Vec3, colour: Color, cell: FoliageCell = 'bark'): void {
    const uv = cellUv(cell);
    const faces: readonly { n: Vec3; corners: readonly Vec3[] }[] = [
      {
        n: [0, 1, 0],
        corners: [
          [min[0], max[1], max[2]],
          [max[0], max[1], max[2]],
          [max[0], max[1], min[2]],
          [min[0], max[1], min[2]],
        ],
      },
      {
        n: [0, 0, 1],
        corners: [
          [min[0], min[1], max[2]],
          [max[0], min[1], max[2]],
          [max[0], max[1], max[2]],
          [min[0], max[1], max[2]],
        ],
      },
      {
        n: [0, 0, -1],
        corners: [
          [max[0], min[1], min[2]],
          [min[0], min[1], min[2]],
          [min[0], max[1], min[2]],
          [max[0], max[1], min[2]],
        ],
      },
      {
        n: [1, 0, 0],
        corners: [
          [max[0], min[1], max[2]],
          [max[0], min[1], min[2]],
          [max[0], max[1], min[2]],
          [max[0], max[1], max[2]],
        ],
      },
      {
        n: [-1, 0, 0],
        corners: [
          [min[0], min[1], min[2]],
          [min[0], min[1], max[2]],
          [min[0], max[1], max[2]],
          [min[0], max[1], min[2]],
        ],
      },
    ];
    for (const face of faces) {
      const ids = face.corners.map((c, i) =>
        this.vertex(
          c,
          face.n,
          [uv.u + uv.du * (i === 1 || i === 2 ? 1 : 0), uv.v + uv.dv * (i >= 2 ? 1 : 0)],
          colour,
          0.15,
        ),
      );
      const [a, b, c, d] = ids;
      if (a === undefined || b === undefined || c === undefined || d === undefined) continue;
      this.indices.push(a, b, c, a, c, d);
    }
  }

  get triangles(): number {
    return this.indices.length / 3;
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(this.uvs, 2));
    geometry.setAttribute('color', new Float32BufferAttribute(this.colours, 3));
    geometry.setAttribute('aWind', new Float32BufferAttribute(this.wind, 3));
    geometry.setIndex(new Uint16BufferAttribute(this.indices, 1));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  }
}

/** A seeded sequence in [0, 1) for building one plant shape the same way every time. */
export function sequence(seed: string): () => number {
  let state = 2_166_136_261;
  for (let i = 0; i < seed.length; i += 1) {
    state ^= seed.charCodeAt(i);
    state = Math.imul(state, 16_777_619);
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
