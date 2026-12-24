/**
 * Collects many small pieces of one material into a single merged mesh.
 *
 * A district is thousands of slabs, fins, frames and panes. Drawn one by
 * one they would be thousands of draw calls; instanced, each still needs a
 * matching shape. Merged per material they are one call each, and the world
 * projected surfaces (`surfaceMaterial.ts`) give every piece its texture at
 * true scale regardless. Each piece may carry its own colour, which a
 * material with `vertexColors` multiplies into its tint.
 */

import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  Color,
  Euler,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const WHITE = new Color('#ffffff');

/** A box's faces, in the order three lays them out. */
const FACES = { '+x': 0, '-x': 1, '+y': 2, '-y': 3, '+z': 4, '-z': 5 } as const;
type BoxFace = keyof typeof FACES;

export class Batch {
  private readonly parts: BufferGeometry[] = [];

  get size(): number {
    return this.parts.length;
  }

  /** Adds a geometry that already carries a colour for every vertex (taken over: do not reuse it). */
  addPainted(geometry: BufferGeometry): void {
    const g = geometry.index === null ? geometry : geometry.toNonIndexed();
    if (g !== geometry) geometry.dispose();
    if (g.getAttribute('uv') === undefined) {
      const count = g.getAttribute('position').count;
      g.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2));
    }
    this.parts.push(g);
  }

  /** Adds a geometry (taken over: do not reuse it) with an optional colour. */
  add(geometry: BufferGeometry, colour: Color = WHITE): void {
    const g = geometry.index === null ? geometry : geometry.toNonIndexed();
    if (g !== geometry) geometry.dispose();
    const count = g.getAttribute('position').count;
    const colours = new Float32Array(count * 3);
    const { r, g: green, b } = colour;
    for (let i = 0; i < colours.length; i += 3) {
      colours[i] = r;
      colours[i + 1] = green;
      colours[i + 2] = b;
    }
    g.setAttribute('color', new BufferAttribute(colours, 3));
    if (g.getAttribute('uv') === undefined) {
      g.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2));
    }
    this.parts.push(g);
  }

  /** A box by centre and size, turned about y and tilted about x. */
  box(
    at: readonly [number, number, number],
    size: readonly [number, number, number],
    colour?: Color,
    turn = 0,
    tilt = 0,
  ): void {
    const g = new BoxGeometry(size[0], size[1], size[2]);
    if (tilt !== 0 || turn !== 0) {
      g.applyMatrix4(
        new Matrix4().makeRotationFromQuaternion(
          new Quaternion().setFromEuler(new Euler(tilt, turn, 0, 'YXZ')),
        ),
      );
    }
    g.translate(at[0], at[1], at[2]);
    this.add(g, colour);
  }

  /** A box with only some of its faces, for one sunk in the ground or fixed to a wall: `+y` is its top. */
  sides(
    at: readonly [number, number, number],
    size: readonly [number, number, number],
    faces: readonly BoxFace[],
    colour?: Color,
  ): void {
    const g = new BoxGeometry(size[0], size[1], size[2]);
    const all = [...(g.index?.array ?? [])];
    g.setIndex(faces.flatMap((face) => all.slice(FACES[face] * 6, FACES[face] * 6 + 6)));
    g.translate(at[0], at[1], at[2]);
    this.add(g, colour);
  }

  /**
   * A flat quad facing `normal` (+z by default, turned by `turn` about y),
   * with its UVs set to a sub-rectangle of a texture (`uv` = u0, v0, u1, v1).
   */
  quad(
    at: readonly [number, number, number],
    width: number,
    height: number,
    turn: number,
    uv: readonly [number, number, number, number] = [0, 0, 1, 1],
    colour?: Color,
  ): void {
    const g = new PlaneGeometry(width, height);
    const uvs = g.getAttribute('uv');
    for (let i = 0; i < uvs.count; i++) {
      uvs.setXY(i, uv[0] + (uv[2] - uv[0]) * uvs.getX(i), uv[1] + (uv[3] - uv[1]) * uvs.getY(i));
    }
    g.applyMatrix4(new Matrix4().makeRotationY(turn));
    g.translate(at[0], at[1], at[2]);
    this.add(g, colour);
  }

  /** Merges everything added into one geometry, or null if empty. */
  build(): BufferGeometry | null {
    if (this.parts.length === 0) return null;
    const merged = mergeGeometries(this.parts);
    for (const p of this.parts) p.dispose();
    this.parts.length = 0;
    merged.computeBoundingSphere();
    return merged;
  }
}

/** A point turned about y by `turn` and moved to `origin`. */
export function place(
  origin: readonly [number, number, number],
  turn: number,
  local: readonly [number, number, number],
): [number, number, number] {
  const v = new Vector3(...local).applyAxisAngle(new Vector3(0, 1, 0), turn);
  return [origin[0] + v.x, origin[1] + v.y, origin[2] + v.z];
}
