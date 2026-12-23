import { BufferAttribute, BufferGeometry } from 'three';

/**
 * A body drawn without some of its triangles: his glasses once he lies
 * down, his shoes once his feet are under the cover.
 *
 * What a raccoon wears in his own mesh is part of one body, so it cannot be
 * hidden as a node. A part is a list with one entry per triangle of the
 * body, in index-buffer order, 1 where the triangle is the part. This gives
 * the same body with a second index that leaves those triangles out. Every
 * vertex, weight and texture coordinate is the one the model came with, by
 * reference: the model is untouched, and putting the first geometry back
 * puts everything back on.
 *
 * Null when there is nothing to leave out, or the lists are not this body's.
 */
export function withoutParts(
  body: BufferGeometry,
  parts: readonly (Uint8Array | undefined)[],
): BufferGeometry | null {
  const index = body.getIndex();
  const listed = parts.filter((part): part is Uint8Array => part !== undefined);
  if (index === null || listed.length === 0 || body.groups.length > 1) return null;
  const triangles = index.count / 3;
  if (listed.some((part) => part.length !== triangles)) return null;
  const from = index.array;
  const kept: number[] = [];
  for (let t = 0; t < triangles; t++) {
    if (listed.some((part) => part[t] === 1)) continue;
    kept.push(from[t * 3] ?? 0, from[t * 3 + 1] ?? 0, from[t * 3 + 2] ?? 0);
  }
  if (kept.length === index.count) return null;
  const without = new BufferGeometry();
  for (const [name, attribute] of Object.entries(body.attributes)) {
    without.setAttribute(name, attribute);
  }
  without.morphAttributes = body.morphAttributes;
  without.morphTargetsRelative = body.morphTargetsRelative;
  without.boundingBox = body.boundingBox;
  without.boundingSphere = body.boundingSphere;
  without.userData = body.userData;
  const Wide = from instanceof Uint32Array ? Uint32Array : Uint16Array;
  without.setIndex(new BufferAttribute(new Wide(kept), 1));
  return without;
}
