/**
 * Placing a piece of restaurant furniture by its own frame: `x` to its
 * right, `z` the way it faces, `y` up from the floor. A chair, a booth or a
 * counter is written once, facing forward, and stood anywhere in a unit
 * facing any of the four ways, without each builder doing the turning.
 *
 * Every shape goes through the unit's fitter, so it lands in the mall's
 * shared materials and costs no draw call of its own.
 */

import type { MallMaterialKey } from '../mallMaterials.ts';
import type { Fitter, Rgb, UvRect } from '../fitKit.ts';

/** A facing in the unit's frame: `(du, dd)`, one of the four ways. */
export type Facing = readonly [du: number, dd: number];

/** Into the shop, back out to the glass, and the two ways along it. */
export const INTO: Facing = [0, 1];
export const OUT: Facing = [0, -1];
export const ALONG_PLUS: Facing = [1, 0];
export const ALONG_MINUS: Facing = [-1, 0];

export class Place {
  constructor(
    readonly f: Fitter,
    readonly u: number,
    readonly d: number,
    readonly face: Facing,
  ) {}

  /** The unit coordinates of a point in the piece's own frame. */
  at(x: number, z: number): readonly [number, number] {
    const [fu, fd] = this.face;
    /* Right is the facing turned a quarter clockwise seen from above. */
    return [this.u + x * fd + z * fu, this.d - x * fu + z * fd];
  }

  /** The way a point in the piece's frame faces, in the unit's. */
  dir(x: number, z: number): Facing {
    const [fu, fd] = this.face;
    return [x * fd + z * fu, -x * fu + z * fd];
  }

  /** A piece at a point of this one, facing the same way. */
  child(x: number, z: number, face: Facing = this.face): Place {
    const [u, d] = this.at(x, z);
    return new Place(this.f, u, d, face);
  }

  private across(): boolean {
    return this.face[1] !== 0;
  }

  box(
    key: MallMaterialKey,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    colour?: Rgb,
  ): void {
    const [u, d] = this.at(x, z);
    if (this.across()) this.f.put(key, u, y, d, sx, sy, sz, colour);
    else this.f.put(key, u, y, d, sz, sy, sx, colour);
  }

  /** A box with its edges rounded off: a cushion, a padded back, a softened top. */
  soft(
    key: MallMaterialKey,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    radius: number,
    colour?: Rgb,
  ): void {
    const [u, d] = this.at(x, z);
    if (this.across()) this.f.soft(key, u, y, d, sx, sy, sz, radius, colour);
    else this.f.soft(key, u, y, d, sz, sy, sx, radius, colour);
  }

  cyl(
    key: MallMaterialKey,
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
    colour?: Rgb,
    top?: number,
    segments = 12,
  ): void {
    const [u, d] = this.at(x, z);
    /* A thin leg or a bottle reads round with far fewer sides than a table top. */
    const sides = radius < 0.03 ? 5 : radius < 0.08 ? Math.min(segments, 8) : segments;
    this.f.cyl(key, u, y, d, radius, height, colour, top, sides);
  }

  ball(
    key: MallMaterialKey,
    x: number,
    y: number,
    z: number,
    radius: number,
    squash = 1,
    colour?: Rgb,
  ): void {
    const [u, d] = this.at(x, z);
    this.f.ball(key, u, y, d, radius, squash, colour);
  }

  hoop(
    key: MallMaterialKey,
    x: number,
    y: number,
    z: number,
    radius: number,
    tube: number,
    colour?: Rgb,
  ): void {
    const [u, d] = this.at(x, z);
    this.f.hoop(key, u, y, d, radius, tube, colour);
  }

  /** A flat card facing the piece's forward way: writing, a label, a picture. Two triangles. */
  card(
    key: MallMaterialKey,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    colour?: Rgb,
  ): void {
    const [u, d] = this.at(x, z);
    const [du, dd] = this.dir(0, 1);
    this.f.card(key, u, y, d, width, height, du, dd, colour);
  }

  /** A printed card facing the piece's forward way: a cell of the dining print atlas. */
  print(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    rect: UvRect,
    lit = false,
  ): void {
    const [u, d] = this.at(x, z);
    const [du, dd] = this.dir(0, 1);
    this.f.print(u, y, d, width, height, du, dd, rect, lit);
  }

  /** A flat card lying face up: a liner, a tray mat, a printed top. */
  flat(
    key: MallMaterialKey,
    x: number,
    y: number,
    z: number,
    sx: number,
    sz: number,
    colour?: Rgb,
  ): void {
    const [u, d] = this.at(x, z);
    if (this.across()) this.f.flat(key, u, y, d, sx, sz, colour);
    else this.f.flat(key, u, y, d, sz, sx, colour);
  }

  /**
   * An upright panel with rounded ends, facing forward, centred on `y`: a
   * chair's round back, a lamp's disc, a sign. Drawn as stacked slices whose
   * widths follow a rounded curve, since a box cannot turn on its side here.
   */
  panel(
    key: MallMaterialKey,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    colour?: Rgb,
    slices = 7,
  ): void {
    for (let i = 0; i < slices; i += 1) {
      const t = ((i + 0.5) / slices) * 2 - 1;
      const w = width * Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.6));
      /* A thin disc is printed, a thick one built: a sign face costs two triangles a slice. */
      if (depth <= 0.02)
        this.card(key, x, y + (t * height) / 2, z + depth / 2, w, height / slices + 0.002, colour);
      else this.box(key, x, y + (t * height) / 2, z, w, height / slices + 0.002, depth, colour);
    }
  }

  /** A seat for the crowd at a point of this piece, facing the way given in the piece's frame. */
  seat(x: number, z: number, seatY: number, face: Facing = [0, 1]): void {
    const [u, d] = this.at(x, z);
    const [du, dd] = this.dir(face[0], face[1]);
    this.f.mark({ kind: 'seat', u, d, du, dd, seatY });
  }

  /** A staff or cook spot at a point of this piece, facing forward in its frame. */
  post(kind: 'staff' | 'cook' | 'till', x: number, z: number, face: Facing = [0, 1]): void {
    const [u, d] = this.at(x, z);
    const [du, dd] = this.dir(face[0], face[1]);
    this.f.mark({ kind, u, d, du, dd });
  }
}
