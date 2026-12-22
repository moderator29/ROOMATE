/**
 * A far copy's triangles thinned to a couple of hundred, over its own points.
 *
 * To come down that far they have to be joined across the seams of the
 * texture, and a triangle whose corners lie in three patches of it is a smear
 * of all three: an apron came out in stripes of fur. So a corner is two
 * points, the one it stands at and the one it takes its colour from, and all
 * three of a triangle's are coloured from the one patch it covers.
 */

import type { Document } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';

export interface ThinFigure {
  /** Corner by corner: the point it stands at. */
  readonly at: number[];
  /** And the point it takes its colour from. */
  readonly skin: number[];
}

/** How far from a corner its patch may begin, as a share of the figure's height, before it takes the middle's colour. */
const REACH = 0.07;

/** For each point, the patch of the texture it is in: points joined by triangles. */
export function patchesOf(corners: ArrayLike<number>, points: number): Int32Array {
  const patch = Int32Array.from({ length: points }, (_, v) => v);
  const root = (v: number): number => {
    let at = v;
    while (patch[at] !== at) at = patch[at] ?? at;
    return at;
  };
  for (let c = 0; c + 2 < corners.length; c += 3) {
    const [a, b, d] = [corners[c] ?? 0, corners[c + 1] ?? 0, corners[c + 2] ?? 0].map(root);
    if (a === undefined || b === undefined || d === undefined) continue;
    const low = Math.min(a, b, d);
    patch[a] = low;
    patch[b] = low;
    patch[d] = low;
  }
  return patch.map((_, v) => root(v));
}

export function skinFor(
  thin: ArrayLike<number>,
  corners: ArrayLike<number>,
  positions: ArrayLike<number>,
  reach: number,
): number[] {
  const points = positions.length / 3;
  const patch = patchesOf(corners, points);
  type P = readonly [number, number, number];
  const of = (v: number): P => [
    positions[v * 3] ?? 0,
    positions[v * 3 + 1] ?? 0,
    positions[v * 3 + 2] ?? 0,
  ];
  const mean = (list: readonly P[]): P => [
    list.reduce((sum, p) => sum + p[0], 0) / list.length,
    list.reduce((sum, p) => sum + p[1], 0) / list.length,
    list.reduce((sum, p) => sum + p[2], 0) / list.length,
  ];
  const apart = (a: P, b: P): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const middles: { readonly at: P; readonly first: number }[] = [];
  for (let c = 0; c + 2 < corners.length; c += 3) {
    const three = [corners[c] ?? 0, corners[c + 1] ?? 0, corners[c + 2] ?? 0];
    middles.push({ at: mean(three.map(of)), first: three[0] ?? 0 });
  }
  const nearest = (to: P, within: number): { readonly v: number; readonly away: number } => {
    let best = { v: 0, away: Infinity };
    for (let v = 0; v < points; v += 1) {
      if (patch[v] !== within) continue;
      const away = apart(of(v), to);
      if (away < best.away) best = { v, away };
    }
    return best;
  };
  const out: number[] = [];
  for (let c = 0; c + 2 < thin.length; c += 3) {
    const three = [thin[c] ?? 0, thin[c + 1] ?? 0, thin[c + 2] ?? 0].map(of);
    const middle = mean(three);
    /* The patch it covers: whichever of the full figure's triangles is nearest its middle. */
    const under = middles.reduce((best, one) =>
      apart(one.at, middle) < apart(best.at, middle) ? one : best,
    );
    const mine = patch[under.first] ?? 0;
    for (const at of three) {
      const own = nearest(at, mine);
      out.push(own.away <= reach ? own.v : nearest(middle, mine).v);
    }
  }
  return out;
}

export function thinFigure(doc: Document, triangles: number): ThinFigure {
  const prim = doc.getRoot().listMeshes()[0]?.listPrimitives()[0];
  const index = prim?.getIndices();
  const position = prim?.getAttribute('POSITION');
  if (!index || !position) throw new Error('A far copy with no triangles.');
  const corners = Uint32Array.from({ length: index.getCount() }, (_, c) => index.getScalar(c));
  const positions = new Float32Array(position.getCount() * 3);
  const at: number[] = [];
  let [low, high] = [Infinity, -Infinity];
  for (let v = 0; v < position.getCount(); v += 1) {
    const [x = 0, y = 0, z = 0] = position.getElement(v, at);
    positions.set([x, y, z], v * 3);
    for (const one of [x, y, z]) {
      low = Math.min(low, one);
      high = Math.max(high, one);
    }
  }
  const [thin] = MeshoptSimplifier.simplify(corners, positions, 3, triangles * 3, 1, [
    'Permissive',
  ]);
  return { at: [...thin], skin: skinFor(thin, corners, positions, (high - low) * REACH) };
}
