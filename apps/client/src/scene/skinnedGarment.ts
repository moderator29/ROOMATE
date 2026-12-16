/**
 * A garment cut from the raccoon's own body, so it bends with him.
 *
 * A rigid shell round a trunk read as a pack on the back on most of the
 * cast, which is why tops are not drawn at all (`UNDRAWN` in `WornItems`).
 * This is the other way: take the part of his own skinned mesh the garment
 * covers (by which joint moves each vertex), relax its fur spikes into
 * cloth, push it out a few millimetres, and draw it on his own skeleton.
 * It fits every model on the 28-joint rig without being authored per model,
 * and it deforms exactly as he does.
 *
 * Pure arithmetic on arrays, so it is tested without a renderer. The
 * boundary of the cut (the neck, the cuffs, the hem) is found for free, and
 * a band of fixed width in from it is drawn in the trim colour: a collar,
 * cuffs and a hem.
 */

import {
  clip,
  fromEdge,
  normals,
  relax,
  subdivide,
  topology,
  type Cloth,
  type Topology,
} from './clothMesh.ts';

export interface SkinSource {
  /** Bind-space positions, three per vertex. */
  readonly position: ArrayLike<number>;
  /** Four joint indices per vertex. */
  readonly skinIndex: ArrayLike<number>;
  /** Four weights per vertex. */
  readonly skinWeight: ArrayLike<number>;
  /** Triangles, three vertex indices each. */
  readonly index: ArrayLike<number>;
  /** Each joint's name, without any rig prefix, by joint index. */
  readonly joints: readonly string[];
  /** Each joint's bind-space position, three per joint: where the hem, cuffs and collar cross. */
  readonly jointPosition: ArrayLike<number>;
}

/**
 * An edge of the garment: a plane across the bone from one joint to the
 * next, `at` of the way along it (past 1 is beyond the second joint).
 * Everything on the far side, toward `to`, is cut away.
 */
export interface CutPlane {
  readonly from: string;
  readonly to: string;
  readonly at: number;
}

export interface GarmentCutSpec {
  /** Joints whose vertices the garment covers. */
  readonly covers: readonly string[];
  /** Where the garment ends: the hem, the cuffs, the collar. */
  readonly edges: readonly CutPlane[];
  /** How far the cloth stands off the body, as a share of the body's height. */
  readonly thickness: number;
  /** How many relaxing passes turn fur into cloth. */
  readonly smooth: number;
  /** How wide the collar, cuffs and hem are, in from the edge of the cut, as a share of the body's height. */
  readonly trimWidth: number;
  /** The most the cloth swells to clear the fur under it, as a share of the body's height. */
  readonly furCover: number;
}

/** Pieces of the cut smaller than this share of the largest are fur shingles, not body. */
const KEEP_SHARE = 0.2;

export interface SkinnedGarmentArrays {
  readonly position: Float32Array<ArrayBuffer>;
  readonly normal: Float32Array<ArrayBuffer>;
  readonly skinIndex: Uint16Array<ArrayBuffer>;
  readonly skinWeight: Float32Array<ArrayBuffer>;
  /** 1 on trim, 0 on the body of the garment. */
  readonly trim: Float32Array<ArrayBuffer>;
  readonly index: Uint32Array<ArrayBuffer>;
}

function dominant(source: SkinSource, vertex: number): number {
  let best = 0;
  let joint = source.skinIndex[vertex * 4] ?? 0;
  for (let k = 0; k < 4; k += 1) {
    const weight = source.skinWeight[vertex * 4 + k] ?? 0;
    if (weight > best) {
      best = weight;
      joint = source.skinIndex[vertex * 4 + k] ?? 0;
    }
  }
  return joint;
}

/** The garment's geometry, or null when the body has nothing the cut covers. */
export function cutGarment(source: SkinSource, spec: GarmentCutSpec): SkinnedGarmentArrays | null {
  const picked = pick(source, spec);
  if (picked === null) return null;
  const { tall, shingles } = picked;
  const cloth = subdivide(picked.cloth);
  const n = cloth.pos.length / 3;
  const topo = topology(n, cloth.tris);

  /* Relax the fur into cloth, then straighten the edges into a clean collar, cuffs and hem. */
  let pos = relax(cloth.pos, (i) => topo.neighbours[i], spec.smooth);
  pos = relax(pos, (i) => topo.rim.get(i), spec.smooth * 2);

  /* The collar, cuffs and hem are a band of fixed width, however finely his body is modelled. */
  const width = spec.trimWidth * tall;
  const edge = fromEdge(pos, topo, width * 2);
  const normal = normals(pos, cloth.tris);
  const clear = clearance(cloth, pos, normal, topo, shingles, spec.furCover * tall);

  const stand = spec.thickness * tall;
  /* Negative on the collar, cuffs and hem, positive on the body of the garment. */
  const band = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const distance = edge[i] ?? Infinity;
    band[i] = Math.min(distance, 2 * width) - width;
    /* The trim rolls a touch further out than the body of the garment, as a rib does. */
    const rib = distance < width ? 1.35 : 1;
    /* The edge hugs him: swelling there flares the collar into a frill. */
    const settle = Math.min(1, distance / (2 * width));
    const out = (clear[i] ?? 0) * settle + stand * rib;
    for (let k = 0; k < 3; k += 1)
      pos[i * 3 + k] = (pos[i * 3 + k] ?? 0) + (normal[i * 3 + k] ?? 0) * out;
  }
  /*
   * Cut the mesh along the line where the trim starts, so the collar, cuffs
   * and hem end in a clean line instead of fading into the body across a
   * triangle. Both halves share the points on the line, so nothing opens up;
   * the normals ride along in the rest slot and are cut the same way.
   */
  const line = evenLine(band, topo);
  const whole: Cloth = {
    pos,
    rest: normal,
    joints: cloth.joints,
    weights: cloth.weights,
    tris: cloth.tris,
  };
  const trimPart = clip(whole, line);
  const bodyPart = clip(
    whole,
    line.map((x) => -x),
  );
  return joinParts(trimPart, bodyPart);
}

/** Passes of neighbour averaging that take the stair steps out of the trim's line. */
const LINE_PASSES = 6;

/**
 * The distance in from the edge is counted along the mesh's own edges, so
 * the line where it reaches the trim's width zigzags from point to point.
 * Averaged over neighbours a few times (the open edge itself held), it runs
 * as straight as a knitted rib.
 */
function evenLine(band: Float32Array, topo: Topology): Float32Array {
  let field = Float32Array.from(band);
  for (let pass = 0; pass < LINE_PASSES; pass += 1) {
    const next = Float32Array.from(field);
    for (let i = 0; i < field.length; i += 1) {
      if (topo.rim.has(i)) continue;
      const around = topo.neighbours[i];
      if (around === undefined || around.size === 0) continue;
      let sum = field[i] ?? 0;
      for (const j of around) sum += field[j] ?? 0;
      next[i] = sum / (around.size + 1);
    }
    field = next;
  }
  return field;
}

/** The trim and the body as one mesh, with the trim flag set on the trim's points. */
function joinParts(trimPart: Cloth, bodyPart: Cloth): SkinnedGarmentArrays {
  const first = trimPart.pos.length / 3;
  const count = first + bodyPart.pos.length / 3;
  const join = <T extends Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer>>(
    a: T,
    b: T,
    make: (size: number) => T,
  ): T => {
    const out = make(a.length + b.length);
    out.set(a);
    out.set(b, a.length);
    return out;
  };
  const trim = new Float32Array(count);
  trim.fill(1, 0, first);
  return {
    position: join(trimPart.pos, bodyPart.pos, (size) => new Float32Array(size)),
    normal: join(trimPart.rest, bodyPart.rest, (size) => new Float32Array(size)),
    skinIndex: join(trimPart.joints, bodyPart.joints, (size) => new Uint16Array(size)),
    skinWeight: join(trimPart.weights, bodyPart.weights, (size) => new Float32Array(size)),
    trim,
    index: Uint32Array.from([...trimPart.tris, ...bodyPart.tris.map((v) => v + first)]),
  };
}

/**
 * The part of his body the garment covers, welded into one surface, cut
 * clean along its edges, with the loose fur shingles over it set aside.
 */
function pick(
  source: SkinSource,
  spec: GarmentCutSpec,
): { cloth: Cloth; tall: number; shingles: number[] } | null {
  const count = source.position.length / 3;
  let low = Infinity;
  let high = -Infinity;
  for (let v = 0; v < count; v += 1) {
    const y = source.position[v * 3 + 1] ?? 0;
    low = Math.min(low, y);
    high = Math.max(high, y);
  }
  const tall = Math.max(1e-6, high - low);
  const covered = new Set<number>();
  source.joints.forEach((name, joint) => {
    if (spec.covers.includes(name)) covered.add(joint);
  });
  const inCut = new Uint8Array(count);
  for (let v = 0; v < count; v += 1) if (covered.has(dominant(source, v))) inCut[v] = 1;

  /* Weld the seams: a UV seam splits one point into several vertices, and cloth must not tear there. */
  const grid = tall * 1e-4;
  const weldOf = new Int32Array(count).fill(-1);
  const keys = new Map<string, number>();
  const firstOf: number[] = [];
  const weld = (v: number): number => {
    const known = weldOf[v] ?? -1;
    if (known >= 0) return known;
    const key = [0, 1, 2]
      .map((k) => String(Math.round((source.position[v * 3 + k] ?? 0) / grid)))
      .join(',');
    let id = keys.get(key);
    if (id === undefined) {
      id = firstOf.length;
      keys.set(key, id);
      firstOf.push(v);
    }
    weldOf[v] = id;
    return id;
  };
  const raw: number[] = [];
  for (let t = 0; t + 2 < source.index.length; t += 3) {
    const a = source.index[t] ?? 0;
    const b = source.index[t + 1] ?? 0;
    const c = source.index[t + 2] ?? 0;
    if (inCut[a] === 1 && inCut[b] === 1 && inCut[c] === 1) {
      const wa = weld(a);
      const wb = weld(b);
      const wc = weld(c);
      if (wa !== wb && wb !== wc && wa !== wc) raw.push(wa, wb, wc);
    }
  }
  if (raw.length === 0) return null;
  const welded = clothOf(source, firstOf, raw);

  /* Cut along the garment's edges: the hem, the cuffs, the collar. */
  const side = new Float32Array(firstOf.length).fill(-1);
  for (const edge of spec.edges) {
    const plane = planeOf(source, edge);
    if (plane === null) continue;
    for (let i = 0; i < firstOf.length; i += 1) {
      let d = 0;
      for (let k = 0; k < 3; k += 1)
        d += ((welded.pos[i * 3 + k] ?? 0) - (plane.at[k] ?? 0)) * (plane.toward[k] ?? 0);
      side[i] = Math.max(side[i] ?? -1, d);
    }
  }
  const cut = clip(welded, side);
  if (cut.tris.length === 0) return null;
  return keepBody(cut, tall);
}

function clothOf(source: SkinSource, points: readonly number[], tris: number[]): Cloth {
  const n = points.length;
  const pos = new Float32Array(n * 3);
  const joints = new Uint16Array(n * 4);
  const weights = new Float32Array(n * 4);
  points.forEach((v, i) => {
    for (let k = 0; k < 3; k += 1) pos[i * 3 + k] = source.position[v * 3 + k] ?? 0;
    for (let k = 0; k < 4; k += 1) {
      joints[i * 4 + k] = source.skinIndex[v * 4 + k] ?? 0;
      weights[i * 4 + k] = source.skinWeight[v * 4 + k] ?? 0;
    }
  });
  return { pos, rest: new Float32Array(pos), joints, weights, tris };
}

/** A plane across the bone from `from` to `to`, `at` of the way along, facing the part cut away. */
function planeOf(
  source: SkinSource,
  edge: CutPlane,
): { at: [number, number, number]; toward: [number, number, number] } | null {
  const a = source.joints.indexOf(edge.from);
  const b = source.joints.indexOf(edge.to);
  if (a < 0 || b < 0) return null;
  const from = [0, 1, 2].map((k) => source.jointPosition[a * 3 + k] ?? 0);
  const to = [0, 1, 2].map((k) => source.jointPosition[b * 3 + k] ?? 0);
  const d = [0, 1, 2].map((k) => (to[k] ?? 0) - (from[k] ?? 0));
  const length = Math.hypot(d[0] ?? 0, d[1] ?? 0, d[2] ?? 0);
  if (length < 1e-9) return null;
  return {
    at: [0, 1, 2].map((k) => (from[k] ?? 0) + edge.at * (d[k] ?? 0)) as [number, number, number],
    toward: [0, 1, 2].map((k) => (d[k] ?? 0) / length) as [number, number, number],
  };
}

/**
 * Fur drawn as loose shingles over the body is not cloth: keep the body's
 * own surface (the big pieces), and hand back where the shingles stand so
 * the cloth can be pushed out over them.
 */
function keepBody(cloth: Cloth, tall: number): { cloth: Cloth; tall: number; shingles: number[] } {
  const total = cloth.pos.length / 3;
  const parent = Int32Array.from({ length: total }, (_, i) => i);
  const find = (v: number): number => {
    let root = v;
    while ((parent[root] ?? root) !== root) {
      parent[root] = parent[parent[root] ?? root] ?? root;
      root = parent[root] ?? root;
    }
    return root;
  };
  const tris = cloth.tris;
  for (let t = 0; t < tris.length; t += 3) {
    const a = find(tris[t] ?? 0);
    parent[find(tris[t + 1] ?? 0)] = a;
    parent[find(tris[t + 2] ?? 0)] = a;
  }
  const size = new Map<number, number>();
  for (let t = 0; t < tris.length; t += 3) {
    const root = find(tris[t] ?? 0);
    size.set(root, (size.get(root) ?? 0) + 1);
  }
  const largest = Math.max(...size.values());
  const keep = (v: number): boolean => (size.get(find(v)) ?? 0) >= KEEP_SHARE * largest;
  const compact = new Int32Array(total).fill(-1);
  const kept: number[] = [];
  const shingles: number[] = [];
  for (let v = 0; v < total; v += 1) {
    if (keep(v)) {
      compact[v] = kept.length;
      kept.push(v);
    } else for (let k = 0; k < 3; k += 1) shingles.push(cloth.pos[v * 3 + k] ?? 0);
  }
  const keptTris: number[] = [];
  for (let t = 0; t < tris.length; t += 3) {
    if (!keep(tris[t] ?? 0)) continue;
    for (let k = 0; k < 3; k += 1) keptTris.push(compact[tris[t + k] ?? 0] ?? 0);
  }
  const n = kept.length;
  const pos = new Float32Array(n * 3);
  const joints = new Uint16Array(n * 4);
  const weights = new Float32Array(n * 4);
  kept.forEach((v, i) => {
    for (let k = 0; k < 3; k += 1) pos[i * 3 + k] = cloth.pos[v * 3 + k] ?? 0;
    for (let k = 0; k < 4; k += 1) {
      joints[i * 4 + k] = cloth.joints[v * 4 + k] ?? 0;
      weights[i * 4 + k] = cloth.weights[v * 4 + k] ?? 0;
    }
  });
  return {
    cloth: { pos, rest: new Float32Array(pos), joints, weights, tris: keptTris },
    tall,
    shingles,
  };
}

/**
 * How far out each point must stand to clear the fur under it: its own
 * spike before relaxing, and any shingle tip nearest to it, measured along
 * its normal, up to `reach`. Spread a little so the knit swells rather than
 * tents.
 */
function clearance(
  cloth: Cloth,
  pos: Float32Array,
  normal: Float32Array,
  topo: Topology,
  shingles: readonly number[],
  reach: number,
): Float32Array {
  const n = pos.length / 3;
  const clear = new Float32Array(n);
  const outward = (i: number, x: number, y: number, z: number): number =>
    (x - (pos[i * 3] ?? 0)) * (normal[i * 3] ?? 0) +
    (y - (pos[i * 3 + 1] ?? 0)) * (normal[i * 3 + 1] ?? 0) +
    (z - (pos[i * 3 + 2] ?? 0)) * (normal[i * 3 + 2] ?? 0);
  for (let i = 0; i < n; i += 1) {
    clear[i] = Math.max(
      0,
      outward(i, cloth.rest[i * 3] ?? 0, cloth.rest[i * 3 + 1] ?? 0, cloth.rest[i * 3 + 2] ?? 0),
    );
  }
  /* A shingle further off than the cloth may swell is beyond covering: two of those to a cell. */
  const cell = Math.max(reach, 1e-6) * 2;
  const cellOf = (x: number, y: number, z: number): string =>
    `${String(Math.floor(x / cell))},${String(Math.floor(y / cell))},${String(Math.floor(z / cell))}`;
  const buckets = new Map<string, number[]>();
  for (let i = 0; i < n; i += 1) {
    const key = cellOf(pos[i * 3] ?? 0, pos[i * 3 + 1] ?? 0, pos[i * 3 + 2] ?? 0);
    const list = buckets.get(key);
    if (list === undefined) buckets.set(key, [i]);
    else list.push(i);
  }
  for (let s = 0; s + 2 < shingles.length; s += 3) {
    const x = shingles[s] ?? 0;
    const y = shingles[s + 1] ?? 0;
    const z = shingles[s + 2] ?? 0;
    let nearest = -1;
    let best = Infinity;
    for (let dx = -1; dx <= 1; dx += 1)
      for (let dy = -1; dy <= 1; dy += 1)
        for (let dz = -1; dz <= 1; dz += 1) {
          for (const i of buckets.get(cellOf(x + dx * cell, y + dy * cell, z + dz * cell)) ?? []) {
            const d = Math.hypot(
              x - (pos[i * 3] ?? 0),
              y - (pos[i * 3 + 1] ?? 0),
              z - (pos[i * 3 + 2] ?? 0),
            );
            if (d < best) {
              best = d;
              nearest = i;
            }
          }
        }
    if (nearest >= 0) clear[nearest] = Math.max(clear[nearest] ?? 0, outward(nearest, x, y, z));
  }
  for (let i = 0; i < n; i += 1) clear[i] = Math.min(reach, clear[i] ?? 0);
  for (let k = 0; k < 2; k += 1) {
    const from = Float32Array.from(clear);
    for (let i = 0; i < n; i += 1) {
      for (const u of topo.neighbours[i] ?? []) clear[i] = Math.max(clear[i] ?? 0, from[u] ?? 0);
    }
  }
  for (let k = 0; k < 4; k += 1) {
    const from = Float32Array.from(clear);
    for (let i = 0; i < n; i += 1) {
      const around = topo.neighbours[i];
      if (around === undefined || around.size === 0) continue;
      let sum = 0;
      for (const u of around) sum += from[u] ?? 0;
      clear[i] = 0.5 * (from[i] ?? 0) + (0.5 * sum) / around.size;
    }
  }
  return clear;
}
