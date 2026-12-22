/**
 * A builder that collects boxes and cylinders by material and merges each
 * material's pieces into one geometry, so the whole mall shell costs one
 * draw call per material however many parts it has.
 *
 * Every piece carries UVs in metres of its own surface, so a tiled texture
 * (`mallTextures.ts`) lines up at the same scale on a floor, a column and a
 * slab edge, and a long piece does not stretch its picture.
 */

import {
  BufferGeometry,
  CylinderGeometry,
  Euler,
  IcosahedronGeometry,
  Float32BufferAttribute,
  Matrix4,
  Quaternion,
  PlaneGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface PieceOptions {
  /** Turn about the vertical, radians. */
  readonly rotY?: number;
  /** Tilt about the piece's own z axis (after the turn), radians: for slopes. */
  readonly rotZ?: number;
  /** Shift the U coordinate, metres: to run a pattern on along a path. */
  readonly uOffset?: number;
  /** A colour for every vertex of the piece, linear 0..1: goods on a shelf, a garment. */
  readonly colour?: readonly [number, number, number];
  /** A card's UVs in metres, like a box's, so a tiling material keeps its scale (`card` only). */
  readonly metric?: boolean;
  /** A card's picture as a cell of an atlas, `[u0, v0, u1, v1]` (`card` only): printed writing and art. */
  readonly uvRect?: readonly [number, number, number, number];
}

/**
 * A box of the given size with UVs in metres. Faces across x take (z, y);
 * faces across y take (x, z); faces across z take (x, y).
 */
export function meteredBox(
  sx: number,
  sy: number,
  sz: number,
  uOffset: number,
  hidden?: (nx: number, ny: number, nz: number) => boolean,
): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const hx = sx / 2;
  const hy = sy / 2;
  const hz = sz / 2;
  /* Each face: normal, then two in-plane axes as (axis index, half size). */
  const faces: readonly (readonly [number, number, number, number, number, number])[] = [
    [1, 0, 0, 2, 1, -1],
    [-1, 0, 0, 2, 1, 1],
    [0, 1, 0, 0, 2, -1],
    [0, -1, 0, 0, 2, 1],
    [0, 0, 1, 0, 1, 1],
    [0, 0, -1, 0, 1, -1],
  ];
  const half = [hx, hy, hz];
  for (const [nx, ny, nz, ua, va, flip] of faces) {
    if (hidden?.(nx, ny, nz) === true) continue;
    const base = positions.length / 3;
    const normal = [nx, ny, nz];
    for (const [su, sv] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const) {
      const p = [nx * hx, ny * hy, nz * hz];
      p[ua] = su * (half[ua] ?? 0) * flip;
      p[va] = sv * (half[va] ?? 0);
      positions.push(p[0] ?? 0, p[1] ?? 0, p[2] ?? 0);
      normals.push(normal[0] ?? 0, normal[1] ?? 0, normal[2] ?? 0);
      uvs.push((p[ua] ?? 0) + (ua === 0 ? uOffset : 0), p[va] ?? 0);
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

const matrix = new Matrix4();
const rotation = new Quaternion();
const euler = new Euler(0, 0, 0, 'YZX');
const scale = new Vector3(1, 1, 1);

function paint(geometry: BufferGeometry, colour: readonly [number, number, number]): void {
  const count = geometry.getAttribute('position').count;
  const values = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) values.set(colour, i * 3);
  geometry.setAttribute('color', new Float32BufferAttribute(values, 3));
}

/**
 * Drawn plainly, for what is only seen from across the hall or from a floor
 * up: a rounded box is a box, a round thing has five sides and no underside,
 * a box has only the faces somebody out there can see, and what is smaller
 * than a hand is left out. The same shop, for about a quarter.
 */
const PLAIN = {
  /** Longest side, and next longest, of the least thing worth drawing, metres. */
  least: [0.16, 0.05],
  /** Under this a box shows its front and its top alone. */
  smallM: 0.5,
  sides: 5,
  ringM: 0.35,
  ringSides: 3,
  ringAround: 8,
} as const;

/** The way what is laid plainly is seen from: a shop's front looks out along it. Null is from anywhere above. */
type Seen = { readonly nx: number; readonly nz: number } | null;

export class MallBuilder<Key extends string> {
  private readonly pieces = new Map<Key, BufferGeometry[]>();
  /** Undefined while drawing in full. */
  private seen: Seen | undefined;

  /** Everything `lay` puts down goes down plainly, for somebody out in front of it (`seen`). */
  plainly(lay: () => void, seen: Seen = null): void {
    const was = this.seen;
    this.seen = seen;
    lay();
    this.seen = was;
  }

  private get plain(): boolean {
    return this.seen !== undefined;
  }

  /** Whether a piece this size is dropped, being drawn plainly. */
  private crumb(a: number, b: number, c: number): boolean {
    if (!this.plain) return false;
    const [longest = 0, next = 0] = [a, b, c].sort((x, y) => y - x);
    return longest < PLAIN.least[0] || next < PLAIN.least[1];
  }

  /** The faces of a box nobody out there sees, or undefined to draw all six. */
  private hidden(across: number): ((nx: number, ny: number, nz: number) => boolean) | undefined {
    const { seen } = this;
    if (seen === undefined) return undefined;
    if (seen === null) return (_, ny) => ny < 0;
    return (nx, ny, nz) => {
      const toward = nx * seen.nx + nz * seen.nz;
      return ny < 0 || toward < -0.5 || (across < PLAIN.smallM && ny === 0 && toward < 0.5);
    };
  }

  private add(
    key: Key,
    geometry: BufferGeometry,
    x: number,
    y: number,
    z: number,
    options?: PieceOptions,
  ): void {
    euler.set(0, options?.rotY ?? 0, options?.rotZ ?? 0, 'YZX');
    rotation.setFromEuler(euler);
    matrix.compose(new Vector3(x, y, z), rotation, scale);
    geometry.applyMatrix4(matrix);
    const colour = options?.colour;
    if (colour !== undefined) paint(geometry, colour);
    const list = this.pieces.get(key);
    if (list === undefined) this.pieces.set(key, [geometry]);
    else list.push(geometry);
  }

  /**
   * A flat card standing at its centre, turned `rotY` about the vertical and
   * tipped `tilt` from upright: leaves, posters, a printed panel.
   */
  card(
    key: Key,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rotY: number,
    tilt = 0,
    options?: PieceOptions,
  ): void {
    if (this.plain && Math.max(w, h) < PLAIN.least[0]) return;
    const geometry = new PlaneGeometry(w, h);
    if (options?.metric === true) {
      const uv = geometry.getAttribute('uv');
      for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
    }
    const rect = options?.uvRect;
    if (rect !== undefined) {
      const uv = geometry.getAttribute('uv');
      const [u0, v0, u1, v1] = rect;
      for (let i = 0; i < uv.count; i += 1)
        uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    }
    geometry.rotateX(tilt);
    this.add(key, geometry, x, y, z, { ...options, rotY, rotZ: 0 });
  }

  /** A box by its centre and size. */
  box(
    key: Key,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    options?: PieceOptions,
  ): void {
    if (sx <= 0 || sy <= 0 || sz <= 0 || this.crumb(sx, sy, sz)) return;
    /* A turned box shows whichever faces it likes. */
    const hidden = options?.rotY === undefined ? this.hidden(Math.max(sx, sy, sz)) : undefined;
    this.add(key, meteredBox(sx, sy, sz, options?.uOffset ?? 0, hidden), x, y, z, options);
  }

  /**
   * A box with its edges rounded off, `radius` metres: a cushion, a padded
   * back, a table top with a softened edge. One segment per curve keeps it
   * near a hundred triangles; it reads soft under the light, not boxy.
   */
  softBox(
    key: Key,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    radius: number,
    options?: PieceOptions,
  ): void {
    if (sx <= 0 || sy <= 0 || sz <= 0) return;
    if (this.plain) {
      this.box(key, x, y, z, sx, sy, sz, options);
      return;
    }
    const r = Math.min(radius, sx / 2, sy / 2, sz / 2) * 0.999;
    this.add(key, new RoundedBoxGeometry(sx, sy, sz, 1, r), x, y, z, options);
  }

  /** A box by its corners: the plain way to lay a slab or a wall. */
  span(
    key: Key,
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    options?: PieceOptions,
  ): void {
    this.box(
      key,
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      (z0 + z1) / 2,
      Math.abs(x1 - x0),
      Math.abs(y1 - y0),
      Math.abs(z1 - z0),
      options,
    );
  }

  /**
   * An upright cylinder by its base centre, with UVs in metres round and up.
   * `radiusTop` tapers it (a lamp shade, a stool's foot, a cone at 0);
   * `colour` paints it like a box's.
   */
  cylinder(
    key: Key,
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
    segments = 20,
    options?: { readonly radiusTop?: number; readonly colour?: readonly [number, number, number] },
  ): void {
    const top = options?.radiusTop ?? radius;
    if (height <= 0 || radius <= 0 || this.crumb(height, radius * 2, top * 2)) return;
    const sides = this.plain ? Math.min(segments, PLAIN.sides) : segments;
    /* A thin upright's end is not seen; a table's top is. */
    const open = this.plain && Math.max(radius, top) < 0.2;
    const geometry = new CylinderGeometry(top, radius, height, sides, 1, open);
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i += 1)
      uv.setXY(i, uv.getX(i) * Math.PI * 2 * radius, uv.getY(i) * height);
    this.add(
      key,
      geometry,
      x,
      y + height / 2,
      z,
      options?.colour === undefined ? undefined : { colour: options.colour },
    );
  }

  /**
   * A flat shape on the floor from its triangles' corners, `[x, z]` each,
   * three to a triangle: an inlay cut to any outline. Wound either way; it
   * always faces up.
   */
  inlay(
    key: Key,
    y: number,
    corners: readonly (readonly [number, number])[],
    colour?: readonly [number, number, number],
  ): void {
    const at: number[] = [];
    const uv: number[] = [];
    for (let i = 0; i + 2 < corners.length; i += 3) {
      const [a, b, c] = [corners[i], corners[i + 1], corners[i + 2]];
      if (a === undefined || b === undefined || c === undefined) break;
      const up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0;
      for (const [x, z] of up ? [a, b, c] : [a, c, b]) {
        at.push(x, y, z);
        uv.push(x, z);
      }
    }
    const count = at.length / 3;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(at, 3));
    geometry.setAttribute(
      'normal',
      new Float32BufferAttribute(
        Array.from({ length: count * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)),
        3,
      ),
    );
    geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    geometry.setIndex(Array.from({ length: count }, (_, i) => i));
    this.add(key, geometry, 0, 0, 0, colour === undefined ? undefined : { colour });
  }

  /** A level ring by its centre: a band of a pendant light, a rim. */
  ring(
    key: Key,
    x: number,
    y: number,
    z: number,
    radius: number,
    tube: number,
    flatten = 1,
    tilt = 0,
    colour?: readonly [number, number, number],
    around = Math.max(24, Math.round(radius * 28)),
    sides = 6,
  ): void {
    if (this.plain && radius < PLAIN.ringM) return;
    const geometry = this.plain
      ? new TorusGeometry(radius, tube, PLAIN.ringSides, Math.min(around, PLAIN.ringAround))
      : new TorusGeometry(radius, tube, sides, around);
    geometry.scale(1, 1, flatten);
    geometry.rotateX(Math.PI / 2);
    this.add(key, geometry, x, y, z, { rotZ: tilt, ...(colour === undefined ? {} : { colour }) });
  }

  /** A rounded lump, squashed by `squash` on the vertical: a crown of leaves, a shrub. */
  blob(
    key: Key,
    x: number,
    y: number,
    z: number,
    radius: number,
    squash = 1,
    turn = 0,
    colour?: readonly [number, number, number],
    detail = 1,
  ): void {
    if (this.crumb(radius * 2, radius * 2, radius * 2)) return;
    const geometry = new IcosahedronGeometry(radius, this.plain ? 0 : detail);
    geometry.scale(1, squash, 1);
    this.add(key, geometry, x, y, z, { rotY: turn, ...(colour === undefined ? {} : { colour }) });
  }

  /**
   * A bar of constant section swept along a path in the x-y plane, turned
   * about the vertical by `rotY` and stood at `z`. Each leg is one box, and
   * the U coordinate runs on from leg to leg so a pattern is continuous.
   */
  sweep(
    key: Key,
    path: readonly (readonly [number, number])[],
    section: { readonly height: number; readonly depth: number },
    origin: { readonly x: number; readonly z: number; readonly rotY: number },
  ): void {
    let travelled = 0;
    const cos = Math.cos(origin.rotY);
    const sin = Math.sin(origin.rotY);
    for (let i = 1; i < path.length; i += 1) {
      const a = path[i - 1];
      const b = path[i];
      if (a === undefined || b === undefined) continue;
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const length = Math.hypot(dx, dy);
      if (length < 1e-6) continue;
      const mx = (a[0] + b[0]) / 2;
      const my = (a[1] + b[1]) / 2;
      /* Overlap the legs a touch so the joints close at the bends. */
      this.box(
        key,
        origin.x + mx * cos,
        my,
        origin.z - mx * sin,
        length + section.height * 0.5,
        section.height,
        section.depth,
        {
          rotY: origin.rotY,
          rotZ: Math.atan2(dy, dx),
          uOffset: travelled + length / 2,
        },
      );
      travelled += length;
    }
  }

  /** One merged geometry per material. The builder is spent afterwards. */
  build(): Map<Key, BufferGeometry> {
    const out = new Map<Key, BufferGeometry>();
    for (const [key, list] of this.pieces) {
      /* A key that carries colours carries them on every piece: white where none was given. */
      if (list.some((piece) => piece.hasAttribute('color'))) {
        for (const piece of list) if (!piece.hasAttribute('color')) paint(piece, [1, 1, 1]);
      }
      /* Lumps come unindexed; mix them with boxes only after dropping every index. */
      const mixed = list.some((piece) => piece.index === null);
      const ready = mixed
        ? list.map((piece) => (piece.index === null ? piece : piece.toNonIndexed()))
        : list;
      const merged = mergeGeometries(ready, false);
      for (const piece of ready) piece.dispose();
      for (const piece of list) piece.dispose();
      if (merged !== null) {
        merged.computeBoundingSphere();
        out.set(key, merged);
      }
    }
    this.pieces.clear();
    return out;
  }
}
