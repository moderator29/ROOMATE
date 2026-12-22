/**
 * Which triangles of a cast raccoon are the garment.
 *
 * The cast models are one welded mesh under one colour map, so cloth and fur
 * are told apart the way an eye does it: by colour, and by where on the body
 * it is. A spec names the colours of the cloth and the colours that are not
 * cloth (fur, paw, another garment); each triangle goes to whichever named
 * colour its texels sit nearest, and only counts if the joint that moves it
 * is one the garment covers. Then the cut is tidied the way a tailor would:
 * a stray triangle the wrong side of the line joins its neighbours, and
 * scraps too small to be cloth are dropped.
 */

import { texel, type Body } from './skin.ts';

export type Rgb = readonly [number, number, number];

/** One region of the body and what is cloth on it. */
export interface LiftPart {
  /** Joints whose triangles this part judges. */
  readonly covers: readonly string[];
  /** Colours of the cloth, sampled from the source's colour map. */
  readonly cloth: readonly Rgb[];
  /** Colours on the same joints that are not this garment: fur, a paw, another garment. */
  readonly notCloth: readonly Rgb[];
  /** Only what stands this far forward in the mesh's own space or further: a face, not a nape. */
  readonly front?: number;
  /** Only what lies between these two heights in the mesh's own space: eyes, not a nose. */
  readonly band?: readonly [number, number];
}

export interface LiftSpec {
  /** The cast model the garment is lifted from, by file name under the raccoon folder. */
  readonly source: string;
  /** The garment, region by region of the body. */
  readonly parts: readonly LiftPart[];
  /** Pieces smaller than this share of the whole cut are dropped. */
  readonly keepShare: number;
  /** Joints whose open ends are closed with a dark cap: the hems and cuffs (`cap.ts`). */
  readonly caps: readonly string[];
  /**
   * Models the garment is not for though the measure passes them
   * (`standsOut`), each with what the eye saw. The measure cannot see what
   * hangs clear behind a raccoon below the waist.
   */
  readonly notFor?: Readonly<Record<string, string>>;
  /** Hems let down before they are closed: the height each named joint's hem is dropped to. */
  readonly hemTo?: Readonly<Record<string, number>>;
}

/** Hue matters more than light: a fold in navy is still navy, and the map has shading baked in. */
function distance(a: Rgb, b: Rgb): number {
  const la = (a[0] + a[1] + a[2]) / 3;
  const lb = (b[0] + b[1] + b[2]) / 3;
  const chroma = Math.hypot(
    a[0] - la - (b[0] - lb),
    a[1] - la - (b[1] - lb),
    a[2] - la - (b[2] - lb),
  );
  return chroma * 2 + Math.abs(la - lb) * 0.6;
}

/** Points inside a triangle to read the map at, as barycentric weights. */
const SAMPLES: readonly Rgb[] = [
  [1 / 3, 1 / 3, 1 / 3],
  [0.6, 0.2, 0.2],
  [0.2, 0.6, 0.2],
  [0.2, 0.2, 0.6],
  [0.45, 0.45, 0.1],
  [0.1, 0.45, 0.45],
  [0.45, 0.1, 0.45],
];

/** For every vertex, the first vertex at the same place: UV seams split a welded surface. */
export function weld(position: Float32Array): Uint32Array {
  const first = new Map<string, number>();
  const out = new Uint32Array(position.length / 3);
  for (let v = 0; v < out.length; v += 1) {
    const key = `${(position[v * 3] ?? 0).toFixed(4)},${(position[v * 3 + 1] ?? 0).toFixed(4)},${(position[v * 3 + 2] ?? 0).toFixed(4)}`;
    const known = first.get(key);
    if (known === undefined) first.set(key, v);
    out[v] = known ?? v;
  }
  return out;
}

/** Each triangle's neighbours across its three edges, on the welded surface. */
export function neighbours(index: Uint32Array, welded: Uint32Array): Int32Array {
  const count = index.length / 3;
  const out = new Int32Array(index.length).fill(-1);
  const edges = new Map<number, number>();
  const size = welded.length;
  for (let t = 0; t < count; t += 1) {
    for (let e = 0; e < 3; e += 1) {
      const a = welded[index[t * 3 + e] ?? 0] ?? 0;
      const b = welded[index[t * 3 + ((e + 1) % 3)] ?? 0] ?? 0;
      const key = Math.min(a, b) * size + Math.max(a, b);
      const other = edges.get(key);
      if (other === undefined) edges.set(key, t * 3 + e);
      else {
        out[t * 3 + e] = Math.floor(other / 3);
        out[other] = t;
      }
    }
  }
  return out;
}

/** The joint that moves most of each triangle. */
export function leadJoint(body: Body): Uint16Array {
  const count = body.index.length / 3;
  const out = new Uint16Array(count);
  const sum = new Float32Array(body.joints.length);
  for (let t = 0; t < count; t += 1) {
    sum.fill(0);
    for (let k = 0; k < 3; k += 1) {
      const v = body.index[t * 3 + k] ?? 0;
      for (let j = 0; j < 4; j += 1)
        sum[body.joint[v * 4 + j] ?? 0] =
          (sum[body.joint[v * 4 + j] ?? 0] ?? 0) + (body.weight[v * 4 + j] ?? 0);
    }
    let best = 0;
    for (let j = 1; j < sum.length; j += 1) if ((sum[j] ?? 0) > (sum[best] ?? 0)) best = j;
    out[t] = best;
  }
  return out;
}

/** One entry a triangle: 1 where it is the garment. */
export function segment(body: Body, spec: LiftSpec): Uint8Array {
  const count = body.index.length / 3;
  const partOf = new Map<string, LiftPart>();
  for (const part of spec.parts) for (const joint of part.covers) partOf.set(joint, part);
  const covered = new Set(partOf.keys());
  const lead = leadJoint(body);
  const kept = new Uint8Array(count);
  for (let t = 0; t < count; t += 1) {
    const part = partOf.get(body.joints[lead[t] ?? 0] ?? '');
    if (part === undefined) continue;
    const first = (body.index[t * 3] ?? 0) * 3;
    if (part.front !== undefined && (body.position[first + 2] ?? 0) < part.front) continue;
    const height = body.position[first + 1] ?? 0;
    if (part.band !== undefined && (height < part.band[0] || height > part.band[1])) continue;
    const a = body.index[t * 3] ?? 0;
    const b = body.index[t * 3 + 1] ?? 0;
    const c = body.index[t * 3 + 2] ?? 0;
    let votes = 0;
    for (const [wa, wb, wc] of SAMPLES) {
      const colour = texel(
        body.picture,
        wa * (body.uv[a * 2] ?? 0) + wb * (body.uv[b * 2] ?? 0) + wc * (body.uv[c * 2] ?? 0),
        wa * (body.uv[a * 2 + 1] ?? 0) +
          wb * (body.uv[b * 2 + 1] ?? 0) +
          wc * (body.uv[c * 2 + 1] ?? 0),
      );
      const near = Math.min(...part.cloth.map((cloth) => distance(colour, cloth)));
      const far = Math.min(...part.notCloth.map((other) => distance(colour, other)));
      if (near < far) votes += 1;
    }
    kept[t] = votes * 2 > SAMPLES.length ? 1 : 0;
  }

  const beside = neighbours(body.index, weld(body.position));
  /* A stray triangle joins its neighbours: three passes settle the line. */
  for (let pass = 0; pass < 3; pass += 1) {
    const next = Uint8Array.from(kept);
    for (let t = 0; t < count; t += 1) {
      let same = 0;
      let other = 0;
      for (let e = 0; e < 3; e += 1) {
        const n = beside[t * 3 + e] ?? -1;
        if (n < 0) continue;
        if (kept[n] === kept[t]) same += 1;
        else other += 1;
      }
      if (
        other >= 2 &&
        same <= 1 &&
        (kept[t] === 0 ? covered.has(body.joints[lead[t] ?? 0] ?? '') : true)
      )
        next[t] = kept[t] === 1 ? 0 : 1;
    }
    kept.set(next);
  }

  /* Scraps: pieces of the cut too small to be cloth. */
  const piece = new Int32Array(count).fill(-1);
  const sizes: number[] = [];
  for (let start = 0; start < count; start += 1) {
    if (kept[start] !== 1 || piece[start] !== -1) continue;
    const id = sizes.length;
    let size = 0;
    const stack = [start];
    piece[start] = id;
    for (let t = stack.pop(); t !== undefined; t = stack.pop()) {
      size += 1;
      for (let e = 0; e < 3; e += 1) {
        const n = beside[t * 3 + e] ?? -1;
        if (n >= 0 && kept[n] === 1 && piece[n] === -1) {
          piece[n] = id;
          stack.push(n);
        }
      }
    }
    sizes.push(size);
  }
  const total = sizes.reduce((sum, size) => sum + size, 0);
  for (let t = 0; t < count; t += 1) {
    const id = piece[t] ?? -1;
    if (id >= 0 && (sizes[id] ?? 0) < total * spec.keepShare) kept[t] = 0;
  }
  return kept;
}

/** How far back from the front of a frame a floating lens may stand, in the mesh's units. */
const LENS_DEPTH = 0.09;

/**
 * What the marked triangles close off: every piece of the rest of the surface
 * on `joints` with fewer than `most` triangles that touches them, or lies
 * wholly inside the box they fill. A pair of glasses is marked by its dark
 * frame; the lenses are the two small pieces the frame rings, joined to it
 * or floating in it, and they go with it.
 */
export function closedOff(
  body: Body,
  kept: Uint8Array,
  joints: ReadonlySet<string>,
  most: number,
): Uint8Array {
  const count = kept.length;
  const lead = leadJoint(body);
  const beside = neighbours(body.index, weld(body.position));
  const piece = new Int32Array(count).fill(-1);
  const out = Uint8Array.from(kept);
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < body.index.length; i += 1) {
    if (kept[Math.floor(i / 3)] !== 1) continue;
    for (let axis = 0; axis < 3; axis += 1) {
      const at = body.position[(body.index[i] ?? 0) * 3 + axis] ?? 0;
      lo[axis] = Math.min(lo[axis] ?? 0, at);
      hi[axis] = Math.max(hi[axis] ?? 0, at);
    }
  }
  const inside = (t: number): boolean => {
    for (let k = 0; k < 3; k += 1)
      for (let axis = 0; axis < 3; axis += 1) {
        const at = body.position[(body.index[t * 3 + k] ?? 0) * 3 + axis] ?? 0;
        if (at < (lo[axis] ?? 0) || at > (hi[axis] ?? 0)) return false;
        /* A lens stands at the front of the frame; an eye is on the face behind it. */
        if (axis === 2 && at < (hi[2] ?? 0) - LENS_DEPTH) return false;
      }
    return true;
  };
  for (let start = 0; start < count; start += 1) {
    if (kept[start] === 1 || piece[start] !== -1) continue;
    const members: number[] = [];
    const stack = [start];
    piece[start] = start;
    let touches = false;
    for (let t = stack.pop(); t !== undefined; t = stack.pop()) {
      members.push(t);
      for (let e = 0; e < 3; e += 1) {
        const n = beside[t * 3 + e] ?? -1;
        if (n >= 0 && kept[n] === 1) touches = true;
        if (n >= 0 && kept[n] !== 1 && piece[n] === -1) {
          piece[n] = start;
          stack.push(n);
        }
      }
    }
    if (members.length >= most || !(touches || members.every(inside))) continue;
    if (!members.every((t) => joints.has(body.joints[lead[t] ?? 0] ?? ''))) continue;
    for (const t of members) out[t] = 1;
  }
  return out;
}
