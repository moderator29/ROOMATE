/**
 * How the foods are shaped: turned, boxed, bent and strung, each already in
 * its place on the food. Triangles are counted, so every call says how fine.
 */

import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  PlaneGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type At = readonly [number, number, number];
/** An outline to turn: radius, then height. */
export type Outline = readonly (readonly [number, number])[];

/** A small seeded dice, so a loaf is the same loaf every time. */
export function dice(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export const turned = (outline: Outline, around: number): BufferGeometry =>
  new LatheGeometry(
    outline.map(([r, y]) => new Vector2(r, y)),
    around,
  );

/** A box with its edges taken off, middle at `at`. */
export const bevelled = (size: At, edge: number, at: At, fine = true): BufferGeometry =>
  (fine
    ? new RoundedBoxGeometry(size[0], size[1], size[2], 1, edge)
    : new BoxGeometry(size[0], size[1], size[2])
  ).translate(...at);

export const strand = (
  points: readonly At[],
  thick: number,
  along: number,
  around = 5,
): BufferGeometry =>
  new TubeGeometry(
    new CatmullRomCurve3(points.map((p) => new Vector3(...p))),
    along,
    thick,
    around,
  );

/** Moves every point of a shape, then works its shading out again. */
export function pushed(shape: BufferGeometry, move: (at: Vector3) => void): BufferGeometry {
  const spots = shape.getAttribute('position');
  const at = new Vector3();
  for (let i = 0; i < spots.count; i += 1) {
    move(at.fromBufferAttribute(spots, i));
    spots.setXYZ(i, at.x, at.y, at.z);
  }
  shape.computeVertexNormals();
  return shape;
}

/** The same faces seen from their other side: the inside of a bag, the back of a lid. */
export function turnedOver(shape: BufferGeometry): BufferGeometry {
  const back = shape.clone();
  const turn = back.getIndex();
  if (turn === null) return back;
  for (let i = 0; i < turn.count; i += 3) {
    const [p, q] = [turn.getX(i), turn.getX(i + 1)];
    turn.setX(i, q);
    turn.setX(i + 1, p);
  }
  back.computeVertexNormals();
  return back;
}

/** Shades a shape from point to point; the part's own colour is multiplied in. */
export function tinted(shape: BufferGeometry, tone: (at: Vector3) => string): BufferGeometry {
  const spots = shape.getAttribute('position');
  const data = new Float32Array(spots.count * 3);
  const [at, colour] = [new Vector3(), new Color()];
  for (let i = 0; i < spots.count; i += 1) {
    colour.set(tone(at.fromBufferAttribute(spots, i))).toArray(data, i * 3);
  }
  shape.setAttribute('color', new BufferAttribute(data, 3));
  return shape;
}

/** Flat faces from their corners, each three or four points turning left. */
export function faces(list: readonly (readonly At[])[]): BufferGeometry {
  const spots: number[] = [];
  const uvs: number[] = [];
  for (const [p, q, r, s] of list) {
    if (p === undefined || q === undefined || r === undefined) continue;
    spots.push(...p, ...q, ...r);
    uvs.push(0, 0, 1, 0, 1, 1);
    if (s === undefined) continue;
    spots.push(...p, ...r, ...s);
    uvs.push(0, 0, 1, 1, 0, 1);
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(spots, 3));
  shape.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  shape.computeVertexNormals();
  return shape;
}

/** A sheet of rows and columns, placed point by point; `u` and `v` run 0 to 1. */
export function sheet(
  across: number,
  up: number,
  place: (u: number, v: number) => At,
): BufferGeometry {
  const shape = new PlaneGeometry(1, 1, across, up);
  return pushed(shape, (at) => {
    at.set(...place(at.x + 0.5, at.y + 0.5));
  });
}

/** The front of something round, for a label: `arc` radians, middle to +z. */
export const curved = (
  top: number,
  foot: number,
  low: number,
  high: number,
  arc: number,
  steps: number,
): BufferGeometry =>
  new CylinderGeometry(top, foot, high - low, steps, 1, true, -arc / 2, arc).translate(
    0,
    (low + high) / 2,
    0,
  );

/** A flat label facing +z. */
export const flat = (wide: number, tall: number, at: At): BufferGeometry =>
  new PlaneGeometry(wide, tall).translate(...at);
