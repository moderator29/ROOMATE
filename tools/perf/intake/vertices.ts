/**
 * Vertices no shader can light.
 *
 * A normal of no length has no direction: the vertex shader divides by its
 * length, and every triangle that touches it is drawn in a colour that is not
 * a number. The glow then spreads one such pixel into a black square across
 * the picture. The dining table had four, hidden under its top until the
 * table was drawn half see-through (the founder's recording, 23 December).
 */

import type { Accessor, Document, Primitive } from '@gltf-transform/core';

/** Shorter than this, a direction is rounding error and not a direction. */
const NO_LENGTH = 0.05;

type Vec3 = readonly [number, number, number];

const read = (from: Accessor, i: number): Vec3 => {
  const e = from.getElement(i, [0, 0, 0, 0]);
  return [e[0] ?? NaN, e[1] ?? NaN, e[2] ?? NaN];
};
const lost = (v: Vec3): boolean => !(Math.hypot(...v) >= NO_LENGTH) || !v.every(Number.isFinite);

/** What is wrong with a model's vertices, in words. Empty when nothing is. */
export function brokenVertices(document: Document): string[] {
  const faults: string[] = [];
  for (const mesh of document.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      const count = (semantic: string, broken: (v: Vec3) => boolean): void => {
        const from = primitive.getAttribute(semantic);
        if (from === null) return;
        let bad = 0;
        for (let i = 0; i < from.getCount(); i += 1) if (broken(read(from, i))) bad += 1;
        if (bad > 0) faults.push(`${String(bad)} of ${mesh.getName() || 'mesh'}: ${semantic}`);
      };
      count('POSITION', (v) => !v.every(Number.isFinite));
      count('NORMAL', lost);
      count('TANGENT', lost);
    }
  }
  return faults;
}

/** The way a vertex's own faces look, the bigger ones counting for more. Null when they have no area. */
function facing(primitive: Primitive, vertex: number): Vec3 | null {
  const at = primitive.getAttribute('POSITION');
  if (at === null) return null;
  const indices = primitive.getIndices();
  const corners = indices?.getCount() ?? at.getCount();
  const corner = (k: number): number => indices?.getScalar(k) ?? k;
  const sum: [number, number, number] = [0, 0, 0];
  for (let k = 0; k + 2 < corners; k += 3) {
    const face = [corner(k), corner(k + 1), corner(k + 2)] as const;
    if (!face.includes(vertex)) continue;
    const [a, b, c] = [read(at, face[0]), read(at, face[1]), read(at, face[2])];
    const u: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v: Vec3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    sum[0] += u[1] * v[2] - u[2] * v[1];
    sum[1] += u[2] * v[0] - u[0] * v[2];
    sum[2] += u[0] * v[1] - u[1] * v[0];
  }
  const length = Math.hypot(...sum);
  return length > 0 ? [sum[0] / length, sum[1] / length, sum[2] / length] : null;
}

/** The normal of the nearest vertex that has one, for a vertex whose faces have no area to look anywhere with. */
function neighbour(primitive: Primitive, normals: Accessor, vertex: number): Vec3 {
  const at = primitive.getAttribute('POSITION');
  let best: Vec3 = [0, 1, 0];
  let nearest = Infinity;
  if (at === null) return best;
  const here = read(at, vertex);
  for (let i = 0; i < at.getCount(); i += 1) {
    const there = read(at, i);
    const away = Math.hypot(there[0] - here[0], there[1] - here[1], there[2] - here[2]);
    const normal = read(normals, i);
    if (away >= nearest || lost(normal)) continue;
    nearest = away;
    best = normal;
  }
  return best;
}

export interface Mended {
  readonly primitive: Primitive;
  readonly vertex: number;
  readonly normal: Vec3;
}

/** The normals a model's lost ones should have, from their own faces. Changes nothing. */
export function lostNormals(document: Document): Mended[] {
  return document
    .getRoot()
    .listMeshes()
    .flatMap((mesh) => mesh.listPrimitives())
    .flatMap((primitive) => {
      const normals = primitive.getAttribute('NORMAL');
      if (normals === null) return [];
      return Array.from({ length: normals.getCount() }, (_, vertex) => vertex)
        .filter((vertex) => lost(read(normals, vertex)))
        .map((vertex) => {
          const normal = facing(primitive, vertex) ?? neighbour(primitive, normals, vertex);
          return { primitive, vertex, normal };
        });
    });
}

/** Gives every lost normal a direction. Nothing else in the model changes. */
export function mendNormals(document: Document): void {
  for (const { primitive, vertex, normal } of lostNormals(document))
    primitive.getAttribute('NORMAL')?.setElement(vertex, [...normal]);
}
