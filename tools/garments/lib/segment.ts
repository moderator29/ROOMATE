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
  /** A sleeve is cut off square this far from the middle along X (`cutSleeves`): at its cuff, not the wrist fur after it. */
  readonly reach?: number;
  /**
   * The colours of the garment's small pieces that touch nothing (a jacket's
   * buttons). Each is taken whole when it is that colour all in all, and is no
   * scrap however small.
   */
  readonly loose?: readonly Rgb[];
  /** A box nothing in is taken from, whatever its colour: a tuft of throat fur over a tie's knot. */
  readonly without?: { readonly from: readonly number[]; readonly to: readonly number[] };
  /** An open edge brought up level: a back collar's notch the fur hung over (`levelEdge`). */
  readonly level?: { readonly from: readonly number[]; readonly to: readonly number[] };
  /** Joints whose open ends are closed with a dark cap: the hems and cuffs (`cap.ts`). */
  readonly caps: readonly string[];
  /**
   * Models the garment is not for though the measure passes them
   * (`standsOut`), each with what the eye saw. The measure cannot see what
   * hangs clear behind a raccoon below the waist.
   */
  readonly notFor?: Readonly<Record<string, string>>;
  /**
   * The only models the garment is for, where the measure cannot be trusted
   * to say (it does not see a wearer's own long sleeve past a short one, or
   * the hem of his own top over a waistband): each was looked at and is clean.
   * Left out, the measure decides.
   */
  readonly onlyFor?: readonly string[];
  /** Trouser legs are cut off level here, under the knee, where they are one clean ring (`cutLegs`). */
  readonly legCut?: number;
  /** The height of the dark floor inside a closed collar (`plugCollar`): a top that replaces the wearer's own. */
  readonly collarFloor?: number;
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

/** Triangles this far past a sleeve's cut are taken, for the cut to go through. */
const PAST_THE_CUT = 0.03;

function inBox(at: readonly number[], box: LiftSpec['without']): boolean {
  if (box === undefined) return false;
  return at.every((x, axis) => x >= (box.from[axis] ?? 0) && x <= (box.to[axis] ?? 0));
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
    const at = [0, 1, 2].map((axis) =>
      [0, 1, 2].reduce(
        (sum, k) => sum + (body.position[(body.index[t * 3 + k] ?? 0) * 3 + axis] ?? 0) / 3,
        0,
      ),
    );
    if (Math.abs(at[0] ?? 0) > (spec.reach ?? Infinity) + PAST_THE_CUT) continue;
    if (inBox(at, spec.without)) continue;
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
      const v = (body.index[t * 3] ?? 0) * 3;
      if (
        kept[t] === 0 &&
        inBox(
          [0, 1, 2].map((axis) => body.position[v + axis] ?? 0),
          spec.without,
        )
      )
        continue;
      if (
        other >= 2 &&
        same <= 1 &&
        (kept[t] === 0 ? covered.has(body.joints[lead[t] ?? 0] ?? '') : true)
      )
        next[t] = kept[t] === 1 ? 0 : 1;
    }
    kept.set(next);
  }

  const own = spec.loose === undefined ? null : buttons(body, beside, spec.loose);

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
    if (own?.[t] === 1) kept[t] = 1;
    else if (id >= 0 && (sizes[id] ?? 0) < total * spec.keepShare) kept[t] = 0;
  }
  return kept;
}

/** A piece of a model with no more triangles than this is a button, not a sleeve. */
const BUTTON = 100;
/** A button is this near its colour (`distance`). */
const BUTTON_NEAR = 16;

/** 1 for every triangle of a small loose piece that is one of the colours, taken over the whole piece. */
function buttons(body: Body, beside: Int32Array, colours: readonly Rgb[]): Uint8Array {
  const count = beside.length / 3;
  const own = new Uint8Array(count);
  const seen = new Uint8Array(count);
  for (let start = 0; start < count; start += 1) {
    if (seen[start] === 1) continue;
    const members: number[] = [];
    const stack = [start];
    seen[start] = 1;
    for (let t = stack.pop(); t !== undefined; t = stack.pop()) {
      members.push(t);
      for (let e = 0; e < 3; e += 1) {
        const n = beside[t * 3 + e] ?? -1;
        if (n < 0 || seen[n] === 1) continue;
        seen[n] = 1;
        stack.push(n);
      }
    }
    if (members.length < 3 || members.length > BUTTON) continue;
    const sum: [number, number, number] = [0, 0, 0];
    for (const t of members) {
      const at = [0, 1].map((axis) =>
        [0, 1, 2].reduce(
          (all, k) => all + (body.uv[(body.index[t * 3 + k] ?? 0) * 2 + axis] ?? 0) / 3,
          0,
        ),
      );
      const colour = texel(body.picture, at[0] ?? 0, at[1] ?? 0);
      for (const axis of [0, 1, 2] as const) sum[axis] += colour[axis] / members.length;
    }
    if (colours.some((colour) => distance(sum, colour) < BUTTON_NEAR))
      for (const t of members) own[t] = 1;
  }
  return own;
}

/** 1 for every triangle of the model's largest connected piece: him, without what hangs loose on him. */
export function largestPiece(body: Body): Uint8Array {
  const count = body.index.length / 3;
  const beside = neighbours(body.index, weld(body.position));
  const seen = new Uint8Array(count);
  let most: number[] = [];
  for (let start = 0; start < count; start += 1) {
    if (seen[start] === 1) continue;
    const members: number[] = [];
    const stack = [start];
    seen[start] = 1;
    for (let t = stack.pop(); t !== undefined; t = stack.pop()) {
      members.push(t);
      for (let e = 0; e < 3; e += 1) {
        const n = beside[t * 3 + e] ?? -1;
        if (n < 0 || seen[n] === 1) continue;
        seen[n] = 1;
        stack.push(n);
      }
    }
    if (members.length > most.length) most = members;
  }
  const out = new Uint8Array(count);
  for (const t of most) out[t] = 1;
  return out;
}

/** A lens comes within this of the front of its frame; an eye behind it does not. */
const LENS_BACK = 0.04;

/**
 * The loose pieces of a model on `joints`: every connected piece of the
 * surface other than the body itself (the largest) that those joints alone
 * move and that lies wholly inside the box. The cast's glasses are made this
 * way: a frame and its lenses are pieces of their own, standing on the face,
 * with the face and its eyes whole behind them.
 */
export function loosePieces(
  body: Body,
  joints: ReadonlySet<string>,
  box: { readonly height: readonly [number, number]; readonly front: number },
): Uint8Array {
  const count = body.index.length / 3;
  const lead = leadJoint(body);
  const beside = neighbours(body.index, weld(body.position));
  const piece = new Int32Array(count).fill(-1);
  const pieces: number[][] = [];
  for (let start = 0; start < count; start += 1) {
    if (piece[start] !== -1) continue;
    const members: number[] = [];
    const stack = [start];
    piece[start] = pieces.length;
    for (let t = stack.pop(); t !== undefined; t = stack.pop()) {
      members.push(t);
      for (let e = 0; e < 3; e += 1) {
        const n = beside[t * 3 + e] ?? -1;
        if (n >= 0 && piece[n] === -1) {
          piece[n] = pieces.length;
          stack.push(n);
        }
      }
    }
    pieces.push(members);
  }
  const most = Math.max(...pieces.map((members) => members.length));
  const found: { members: number[]; fore: number }[] = [];
  for (const members of pieces) {
    if (members.length === most) continue;
    if (!members.every((t) => joints.has(body.joints[lead[t] ?? 0] ?? ''))) continue;
    let low = Infinity;
    let high = -Infinity;
    let fore = -Infinity;
    for (const t of members)
      for (let k = 0; k < 3; k += 1) {
        const v = (body.index[t * 3 + k] ?? 0) * 3;
        low = Math.min(low, body.position[v + 1] ?? 0);
        high = Math.max(high, body.position[v + 1] ?? 0);
        fore = Math.max(fore, body.position[v + 2] ?? 0);
      }
    if (low < box.height[0] || high > box.height[1] || fore < box.front) continue;
    found.push({ members, fore });
  }
  /* An eye can be a loose piece too, on the face behind the lens: it does not come so far forward. */
  const front = Math.max(...found.map((one) => one.fore));
  const out = new Uint8Array(count);
  for (const one of found) {
    if (one.fore < front - LENS_BACK) continue;
    for (const t of one.members) out[t] = 1;
  }
  return out;
}
