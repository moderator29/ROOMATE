/**
 * The mesh arithmetic a skinned garment is made with (`skinnedGarment.ts`).
 *
 * Plain arrays in, plain arrays out: a cloth is positions, four joints and
 * four weights a point, and triangles. Nothing here knows about three.js.
 */

export interface Cloth {
  /** Three per point. */
  pos: Float32Array<ArrayBuffer>;
  /** Where each point was on his body before it was relaxed, three per point. */
  rest: Float32Array<ArrayBuffer>;
  /** Four joints a point. */
  joints: Uint16Array<ArrayBuffer>;
  /** Four weights a point. */
  weights: Float32Array<ArrayBuffer>;
  /** Three points a triangle. */
  tris: number[];
}

export interface Topology {
  readonly neighbours: readonly ReadonlySet<number>[];
  /** For each point on the open edge of the cloth, its two neighbours along that edge. */
  readonly rim: ReadonlyMap<number, readonly number[]>;
}

function at(array: ArrayLike<number>, i: number): number {
  return array[i] ?? 0;
}

/** The four strongest joints of two points, `t` of the way from `a` to `b`. */
function blendSkin(
  cloth: Cloth,
  a: number,
  b: number,
  t: number,
  into: number,
  joints: Uint16Array,
  weights: Float32Array,
): void {
  const sum = new Map<number, number>();
  for (const [v, share] of [
    [a, 1 - t],
    [b, t],
  ] as const) {
    for (let k = 0; k < 4; k += 1) {
      const w = at(cloth.weights, v * 4 + k) * share;
      if (w <= 0) continue;
      const j = at(cloth.joints, v * 4 + k);
      sum.set(j, (sum.get(j) ?? 0) + w);
    }
  }
  const top = [...sum].sort((x, y) => y[1] - x[1]).slice(0, 4);
  const total = top.reduce((s, [, w]) => s + w, 0) || 1;
  top.forEach(([j, w], k) => {
    joints[into * 4 + k] = j;
    weights[into * 4 + k] = w / total;
  });
}

/**
 * Every triangle into four, through the middle of each edge.
 *
 * His body is a game mesh, a few hundred points on a trunk; cloth relaxed
 * at that density stays faceted. One split gives the relaxing room to round
 * it, and costs four times the triangles of a cut that is small to start.
 */
export function subdivide(cloth: Cloth): Cloth {
  const n = cloth.pos.length / 3;
  const middle = new Map<number, number>();
  const pairs: [number, number][] = [];
  const key = (a: number, b: number): number => (a < b ? a * n + b : b * n + a);
  const mid = (a: number, b: number): number => {
    const k = key(a, b);
    let id = middle.get(k);
    if (id === undefined) {
      id = n + pairs.length;
      middle.set(k, id);
      pairs.push([a, b]);
    }
    return id;
  };
  const tris: number[] = [];
  for (let t = 0; t < cloth.tris.length; t += 3) {
    const a = at(cloth.tris, t);
    const b = at(cloth.tris, t + 1);
    const c = at(cloth.tris, t + 2);
    const ab = mid(a, b);
    const bc = mid(b, c);
    const ca = mid(c, a);
    tris.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  const total = n + pairs.length;
  const pos = new Float32Array(total * 3);
  const rest = new Float32Array(total * 3);
  const joints = new Uint16Array(total * 4);
  const weights = new Float32Array(total * 4);
  pos.set(cloth.pos);
  rest.set(cloth.rest);
  joints.set(cloth.joints);
  weights.set(cloth.weights);
  pairs.forEach(([a, b], i) => {
    const v = n + i;
    for (let k = 0; k < 3; k += 1) {
      pos[v * 3 + k] = (at(cloth.pos, a * 3 + k) + at(cloth.pos, b * 3 + k)) / 2;
      rest[v * 3 + k] = (at(cloth.rest, a * 3 + k) + at(cloth.rest, b * 3 + k)) / 2;
    }
    blendSkin(cloth, a, b, 0.5, v, joints, weights);
  });
  return { pos, rest, joints, weights, tris };
}

/** Who is next to whom, and the open edge: the collar, the cuffs and the hem. */
export function topology(count: number, tris: readonly number[]): Topology {
  const neighbours = Array.from({ length: count }, () => new Set<number>());
  const uses = new Map<number, number>();
  const key = (a: number, b: number): number => (a < b ? a * count + b : b * count + a);
  for (let t = 0; t < tris.length; t += 3) {
    for (let k = 0; k < 3; k += 1) {
      const a = at(tris, t + k);
      const b = at(tris, t + ((k + 1) % 3));
      neighbours[a]?.add(b);
      neighbours[b]?.add(a);
      uses.set(key(a, b), (uses.get(key(a, b)) ?? 0) + 1);
    }
  }
  const rim = new Map<number, number[]>();
  for (const [k, used] of uses) {
    if (used !== 1) continue;
    const a = Math.floor(k / count);
    const b = k % count;
    rim.set(a, [...(rim.get(a) ?? []), b]);
    rim.set(b, [...(rim.get(b) ?? []), a]);
  }
  return { neighbours, rim };
}

/**
 * Taubin relaxing: a pull toward the neighbours, then a slightly larger
 * push away, which smooths without the shrinking a plain average does.
 */
export function relax(
  pos: Float32Array<ArrayBuffer>,
  around: (i: number) => Iterable<number> | undefined,
  passes: number,
): Float32Array<ArrayBuffer> {
  const count = pos.length / 3;
  const pass = (from: Float32Array<ArrayBuffer>, factor: number): Float32Array<ArrayBuffer> => {
    const out = new Float32Array(from);
    for (let i = 0; i < count; i += 1) {
      const near = around(i);
      if (near === undefined) continue;
      let x = 0;
      let y = 0;
      let z = 0;
      let m = 0;
      for (const u of near) {
        x += at(from, u * 3);
        y += at(from, u * 3 + 1);
        z += at(from, u * 3 + 2);
        m += 1;
      }
      if (m === 0) continue;
      out[i * 3] = at(from, i * 3) + factor * (x / m - at(from, i * 3));
      out[i * 3 + 1] = at(from, i * 3 + 1) + factor * (y / m - at(from, i * 3 + 1));
      out[i * 3 + 2] = at(from, i * 3 + 2) + factor * (z / m - at(from, i * 3 + 2));
    }
    return out;
  };
  let out = pos;
  for (let k = 0; k < passes; k += 1) out = pass(pass(out, 0.5), -0.53);
  return out;
}

/** How far each point is from the open edge, over the cloth, up to `limit`. */
export function fromEdge(pos: Float32Array, topo: Topology, limit: number): Float32Array {
  const count = pos.length / 3;
  const out = new Float32Array(count).fill(Infinity);
  const queue: number[] = [];
  for (const v of topo.rim.keys()) {
    out[v] = 0;
    queue.push(v);
  }
  for (let head = 0; head < queue.length; head += 1) {
    const v = at(queue, head);
    for (const u of topo.neighbours[v] ?? []) {
      const d =
        at(out, v) +
        Math.hypot(
          at(pos, u * 3) - at(pos, v * 3),
          at(pos, u * 3 + 1) - at(pos, v * 3 + 1),
          at(pos, u * 3 + 2) - at(pos, v * 3 + 2),
        );
      if (d < limit && d < (out[u] ?? Infinity)) {
        out[u] = d;
        queue.push(u);
      }
    }
  }
  return out;
}

/** Area-weighted, unit-length normals. */
export function normals(pos: Float32Array, tris: readonly number[]): Float32Array<ArrayBuffer> {
  const count = pos.length / 3;
  const out = new Float32Array(count * 3);
  for (let t = 0; t < tris.length; t += 3) {
    const a = at(tris, t);
    const b = at(tris, t + 1);
    const c = at(tris, t + 2);
    const abx = at(pos, b * 3) - at(pos, a * 3);
    const aby = at(pos, b * 3 + 1) - at(pos, a * 3 + 1);
    const abz = at(pos, b * 3 + 2) - at(pos, a * 3 + 2);
    const acx = at(pos, c * 3) - at(pos, a * 3);
    const acy = at(pos, c * 3 + 1) - at(pos, a * 3 + 1);
    const acz = at(pos, c * 3 + 2) - at(pos, a * 3 + 2);
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    for (const v of [a, b, c]) {
      out[v * 3] = at(out, v * 3) + nx;
      out[v * 3 + 1] = at(out, v * 3 + 1) + ny;
      out[v * 3 + 2] = at(out, v * 3 + 2) + nz;
    }
  }
  for (let i = 0; i < count; i += 1) {
    const length = Math.hypot(at(out, i * 3), at(out, i * 3 + 1), at(out, i * 3 + 2)) || 1;
    for (let k = 0; k < 3; k += 1) out[i * 3 + k] = at(out, i * 3 + k) / length;
  }
  return out;
}

/**
 * The cloth on the kept side of a field: points where `side` is negative are
 * kept, positive are cut away, and every triangle that crosses zero is cut
 * along it, so the hem, the cuffs and the collar are clean lines rather than
 * the zigzag of whichever triangles a joint happens to move.
 */
export function clip(cloth: Cloth, side: Float32Array): Cloth {
  const n = cloth.pos.length / 3;
  const keepOf = new Int32Array(n).fill(-1);
  const pos: number[] = [];
  const rest: number[] = [];
  const joints: number[] = [];
  const weights: number[] = [];
  const point = (v: number): number => {
    const known = keepOf[v] ?? -1;
    if (known >= 0) return known;
    const id = pos.length / 3;
    for (let k = 0; k < 3; k += 1) {
      pos.push(at(cloth.pos, v * 3 + k));
      rest.push(at(cloth.rest, v * 3 + k));
    }
    for (let k = 0; k < 4; k += 1) {
      joints.push(at(cloth.joints, v * 4 + k));
      weights.push(at(cloth.weights, v * 4 + k));
    }
    keepOf[v] = id;
    return id;
  };
  const crossing = new Map<number, number>();
  const blendJoints = new Uint16Array(4);
  const blendWeights = new Float32Array(4);
  const cross = (a: number, b: number): number => {
    const k = a < b ? a * n + b : b * n + a;
    const known = crossing.get(k);
    if (known !== undefined) return known;
    const da = at(side, a);
    const db = at(side, b);
    const t = da / (da - db);
    const id = pos.length / 3;
    for (let c = 0; c < 3; c += 1) {
      pos.push(
        at(cloth.pos, a * 3 + c) + t * (at(cloth.pos, b * 3 + c) - at(cloth.pos, a * 3 + c)),
      );
      rest.push(
        at(cloth.rest, a * 3 + c) + t * (at(cloth.rest, b * 3 + c) - at(cloth.rest, a * 3 + c)),
      );
    }
    blendSkin(cloth, a, b, t, 0, blendJoints, blendWeights);
    for (let c = 0; c < 4; c += 1) {
      joints.push(at(blendJoints, c));
      weights.push(at(blendWeights, c));
    }
    blendJoints.fill(0);
    blendWeights.fill(0);
    crossing.set(k, id);
    return id;
  };
  const tris: number[] = [];
  for (let t = 0; t < cloth.tris.length; t += 3) {
    const corner = [at(cloth.tris, t), at(cloth.tris, t + 1), at(cloth.tris, t + 2)];
    const inside = corner.map((v) => at(side, v) < 0);
    const count = inside.filter(Boolean).length;
    if (count === 0) continue;
    if (count === 3) {
      tris.push(point(corner[0] ?? 0), point(corner[1] ?? 0), point(corner[2] ?? 0));
      continue;
    }
    /* Rotate so the odd corner out is first; winding is kept. */
    const odd = inside.findIndex((kept) => (count === 1 ? kept : !kept));
    const a = corner[odd] ?? 0;
    const b = corner[(odd + 1) % 3] ?? 0;
    const c = corner[(odd + 2) % 3] ?? 0;
    const ab = cross(a, b);
    const ac = cross(a, c);
    if (count === 1) tris.push(point(a), ab, ac);
    else tris.push(ab, point(b), point(c), ab, point(c), ac);
  }
  return {
    pos: Float32Array.from(pos),
    rest: Float32Array.from(rest),
    joints: Uint16Array.from(joints),
    weights: Float32Array.from(weights),
    tris,
  };
}
