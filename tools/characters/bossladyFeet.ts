/**
 * The Boss Lady's bare paws (founder rule: barefoot by default).
 *
 * The Student's body wears trainers that are part of its mesh. Re-dyeing
 * them still read as grey sneakers, so here the trainers are cut away and
 * the Boss's own barefoot paws are put in their place. Both models share
 * the 28-joint rig, so each paw vertex keeps the Boss's skin weights on
 * the same named joints: it is carried from the Boss's bind pose into the
 * Student's through each joint's inverse bind matrix, scaled to her foot.
 *
 * The paws are coloured from a small ramp painted into the texels the
 * trainers used to cover: her fur colour on top and the toes, dark on the
 * pads, following how light or dark the Boss's own paw is at each vertex.
 *
 * Both documents must be dequantized first, so positions are floats.
 */

import type { Accessor, Document, Primitive } from '@gltf-transform/core';

type Mat4 = readonly number[];

/** Her fur and pad colours, 0 to 1. The fur matches the re-dyed body's warm taupe. */
const TOE = [0.56, 0.49, 0.44] as const;
const PAD = [0.14, 0.11, 0.1] as const;
/** Ramp width in texels, and how many rows either side of its centre must be free. */
const RAMP_WIDTH = 32;
const RAMP_REACH = 3;

export interface Ramp {
  readonly u0: number;
  readonly u1: number;
  readonly v: number;
}

export interface Feet {
  readonly positions: number[][];
  readonly normals: number[][];
  readonly joints: string[][];
  readonly weights: number[][];
  /** 0 for a pad, 1 for fur: how light the Boss's paw is there. */
  readonly shade: number[];
  readonly triangles: number[];
}

function onlyPrimitive(doc: Document): Primitive {
  const prim = doc.getRoot().listMeshes()[0]?.listPrimitives()[0];
  if (prim === undefined) throw new Error('no mesh');
  return prim;
}

function attribute(prim: Primitive, name: string): Accessor {
  const found = prim.getAttribute(name);
  if (found === null) throw new Error(`no ${name}`);
  return found;
}

function heightCut(position: Accessor, share: number): number {
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i < position.getCount(); i += 1) {
    const y = position.getElement(i, [0, 0, 0])[1] ?? 0;
    low = Math.min(low, y);
    high = Math.max(high, y);
  }
  return low + (high - low) * share;
}

function cornerOf(prim: Primitive): { count: number; at: (k: number) => number } {
  const indices = prim.getIndices();
  const position = attribute(prim, 'POSITION');
  return {
    count: indices === null ? position.getCount() : indices.getCount(),
    at: (k) => (indices === null ? k : indices.getScalar(k)),
  };
}

/** Drops every triangle that lies wholly below the cut: the trainers. */
export function removeShoes(doc: Document, share: number): number {
  const prim = onlyPrimitive(doc);
  const position = attribute(prim, 'POSITION');
  const indices = prim.getIndices();
  if (indices === null) throw new Error('the body is not indexed');
  const cut = heightCut(position, share);
  const kept: number[] = [];
  let dropped = 0;
  const { count, at } = cornerOf(prim);
  for (let t = 0; t + 2 < count; t += 3) {
    const ids = [at(t), at(t + 1), at(t + 2)];
    if (ids.every((id) => (position.getElement(id, [0, 0, 0])[1] ?? 0) <= cut)) {
      dropped += 1;
      continue;
    }
    kept.push(...ids);
  }
  indices.setArray(new Uint32Array(kept));
  return dropped;
}

function luminanceAt(rgb: Uint8Array, width: number, height: number, u: number, v: number): number {
  const x = Math.min(width - 1, Math.max(0, Math.floor(u * width)));
  const y = Math.min(height - 1, Math.max(0, Math.floor(v * height)));
  const i = (y * width + x) * 3;
  return (0.3 * (rgb[i] ?? 0) + 0.59 * (rgb[i + 1] ?? 0) + 0.11 * (rgb[i + 2] ?? 0)) / 255;
}

/** The Boss's paws: every triangle wholly below the cut, with its skin and shade. */
export function bossFeet(
  doc: Document,
  share: number,
  rgb: Uint8Array,
  width: number,
  height: number,
): Feet {
  const prim = onlyPrimitive(doc);
  const position = attribute(prim, 'POSITION');
  const normal = attribute(prim, 'NORMAL');
  const uv = attribute(prim, 'TEXCOORD_0');
  const joint = attribute(prim, 'JOINTS_0');
  const weight = attribute(prim, 'WEIGHTS_0');
  const names = doc
    .getRoot()
    .listSkins()[0]
    ?.listJoints()
    .map((node) => node.getName());
  if (names === undefined) throw new Error('the Boss has no skin');
  const cut = heightCut(position, share);
  const remap = new Map<number, number>();
  const feet: Feet = {
    positions: [],
    normals: [],
    joints: [],
    weights: [],
    shade: [],
    triangles: [],
  };
  const { count, at } = cornerOf(prim);
  for (let t = 0; t + 2 < count; t += 3) {
    const ids = [at(t), at(t + 1), at(t + 2)];
    if (ids.some((id) => (position.getElement(id, [0, 0, 0])[1] ?? 0) > cut)) continue;
    for (const id of ids) {
      let local = remap.get(id);
      if (local === undefined) {
        local = feet.positions.length;
        remap.set(id, local);
        feet.positions.push(position.getElement(id, [0, 0, 0]));
        feet.normals.push(normal.getElement(id, [0, 0, 0]));
        feet.joints.push(joint.getElement(id, [0, 0, 0, 0]).map((j) => names[j] ?? ''));
        feet.weights.push(weight.getElement(id, [0, 0, 0, 0]));
        const [u = 0, v = 0] = uv.getElement(id, [0, 0]);
        feet.shade.push(luminanceAt(rgb, width, height, u, v));
      }
      feet.triangles.push(local);
    }
  }
  /* Spread the shade over 0 to 1 between the darkest and lightest tenth. */
  const sorted = [...feet.shade].sort((a, b) => a - b);
  const low = sorted[Math.floor(sorted.length * 0.1)] ?? 0;
  const high = sorted[Math.floor(sorted.length * 0.9)] ?? 1;
  for (let i = 0; i < feet.shade.length; i += 1) {
    const s = ((feet.shade[i] ?? 0) - low) / Math.max(high - low, 1e-3);
    feet.shade[i] = Math.min(1, Math.max(0, s));
  }
  return feet;
}

/**
 * Paints the pad-to-fur ramp into a strip of texels the trainers freed, so
 * nothing else on the body samples it. Returns where it is, in UV.
 */
export function paintRamp(rgb: Buffer, width: number, height: number, free: Uint8Array): Ramp {
  const isFree = (x: number, y: number): boolean => free[y * width + x] === 1;
  for (let y = RAMP_REACH; y < height - RAMP_REACH; y += 1) {
    for (let x = 0; x + RAMP_WIDTH <= width; x += 1) {
      let fits = true;
      for (let dy = -RAMP_REACH; dy <= RAMP_REACH && fits; dy += 1) {
        for (let dx = -1; dx <= RAMP_WIDTH && fits; dx += 1) {
          const px = x + dx;
          if (px < 0 || px >= width || !isFree(px, y + dy)) fits = false;
        }
      }
      if (!fits) continue;
      for (let dy = -RAMP_REACH; dy <= RAMP_REACH; dy += 1) {
        for (let dx = 0; dx < RAMP_WIDTH; dx += 1) {
          const t = dx / (RAMP_WIDTH - 1);
          /* Pads stay dark until the paw turns to fur, then fur shades up to the toe tops. */
          const mix = Math.min(1, Math.max(0, (t - 0.08) / 0.22));
          const lift = 0.82 + 0.18 * t;
          const i = ((y + dy) * width + x + dx) * 3;
          for (let k = 0; k < 3; k += 1) {
            const c = ((PAD[k] ?? 0) * (1 - mix) + (TOE[k] ?? 0) * mix) * lift;
            rgb[i + k] = Math.round(Math.min(1, c) * 255);
          }
        }
      }
      return {
        u0: (x + 0.5) / width,
        u1: (x + RAMP_WIDTH - 0.5) / width,
        v: (y + 0.5) / height,
      };
    }
  }
  throw new Error('no free texels for the paw ramp');
}

function multiply(a: Mat4, b: Mat4): number[] {
  const out = new Array<number>(16).fill(0);
  for (let c = 0; c < 4; c += 1) {
    for (let r = 0; r < 4; r += 1) {
      let sum = 0;
      for (let k = 0; k < 4; k += 1) sum += (a[k * 4 + r] ?? 0) * (b[c * 4 + k] ?? 0);
      out[c * 4 + r] = sum;
    }
  }
  return out;
}

function invert(m: Mat4): number[] {
  /* General 4x4 inverse by cofactors (column-major, as glTF stores it). */
  const a = (i: number): number => m[i] ?? 0;
  const inv = new Array<number>(16).fill(0);
  inv[0] =
    a(5) * a(10) * a(15) -
    a(5) * a(11) * a(14) -
    a(9) * a(6) * a(15) +
    a(9) * a(7) * a(14) +
    a(13) * a(6) * a(11) -
    a(13) * a(7) * a(10);
  inv[4] =
    -a(4) * a(10) * a(15) +
    a(4) * a(11) * a(14) +
    a(8) * a(6) * a(15) -
    a(8) * a(7) * a(14) -
    a(12) * a(6) * a(11) +
    a(12) * a(7) * a(10);
  inv[8] =
    a(4) * a(9) * a(15) -
    a(4) * a(11) * a(13) -
    a(8) * a(5) * a(15) +
    a(8) * a(7) * a(13) +
    a(12) * a(5) * a(11) -
    a(12) * a(7) * a(9);
  inv[12] =
    -a(4) * a(9) * a(14) +
    a(4) * a(10) * a(13) +
    a(8) * a(5) * a(14) -
    a(8) * a(6) * a(13) -
    a(12) * a(5) * a(10) +
    a(12) * a(6) * a(9);
  inv[1] =
    -a(1) * a(10) * a(15) +
    a(1) * a(11) * a(14) +
    a(9) * a(2) * a(15) -
    a(9) * a(3) * a(14) -
    a(13) * a(2) * a(11) +
    a(13) * a(3) * a(10);
  inv[5] =
    a(0) * a(10) * a(15) -
    a(0) * a(11) * a(14) -
    a(8) * a(2) * a(15) +
    a(8) * a(3) * a(14) +
    a(12) * a(2) * a(11) -
    a(12) * a(3) * a(10);
  inv[9] =
    -a(0) * a(9) * a(15) +
    a(0) * a(11) * a(13) +
    a(8) * a(1) * a(15) -
    a(8) * a(3) * a(13) -
    a(12) * a(1) * a(11) +
    a(12) * a(3) * a(9);
  inv[13] =
    a(0) * a(9) * a(14) -
    a(0) * a(10) * a(13) -
    a(8) * a(1) * a(14) +
    a(8) * a(2) * a(13) +
    a(12) * a(1) * a(10) -
    a(12) * a(2) * a(9);
  inv[2] =
    a(1) * a(6) * a(15) -
    a(1) * a(7) * a(14) -
    a(5) * a(2) * a(15) +
    a(5) * a(3) * a(14) +
    a(13) * a(2) * a(7) -
    a(13) * a(3) * a(6);
  inv[6] =
    -a(0) * a(6) * a(15) +
    a(0) * a(7) * a(14) +
    a(4) * a(2) * a(15) -
    a(4) * a(3) * a(14) -
    a(12) * a(2) * a(7) +
    a(12) * a(3) * a(6);
  inv[10] =
    a(0) * a(5) * a(15) -
    a(0) * a(7) * a(13) -
    a(4) * a(1) * a(15) +
    a(4) * a(3) * a(13) +
    a(12) * a(1) * a(7) -
    a(12) * a(3) * a(5);
  inv[14] =
    -a(0) * a(5) * a(14) +
    a(0) * a(6) * a(13) +
    a(4) * a(1) * a(14) -
    a(4) * a(2) * a(13) -
    a(12) * a(1) * a(6) +
    a(12) * a(2) * a(5);
  inv[3] =
    -a(1) * a(6) * a(11) +
    a(1) * a(7) * a(10) +
    a(5) * a(2) * a(11) -
    a(5) * a(3) * a(10) -
    a(9) * a(2) * a(7) +
    a(9) * a(3) * a(6);
  inv[7] =
    a(0) * a(6) * a(11) -
    a(0) * a(7) * a(10) -
    a(4) * a(2) * a(11) +
    a(4) * a(3) * a(10) +
    a(8) * a(2) * a(7) -
    a(8) * a(3) * a(6);
  inv[11] =
    -a(0) * a(5) * a(11) +
    a(0) * a(7) * a(9) +
    a(4) * a(1) * a(11) -
    a(4) * a(3) * a(9) -
    a(8) * a(1) * a(7) +
    a(8) * a(3) * a(5);
  inv[15] =
    a(0) * a(5) * a(10) -
    a(0) * a(6) * a(9) -
    a(4) * a(1) * a(10) +
    a(4) * a(2) * a(9) +
    a(8) * a(1) * a(6) -
    a(8) * a(2) * a(5);
  const det =
    a(0) * (inv[0] ?? 0) + a(1) * (inv[4] ?? 0) + a(2) * (inv[8] ?? 0) + a(3) * (inv[12] ?? 0);
  if (Math.abs(det) < 1e-12) throw new Error('a joint matrix cannot be inverted');
  return inv.map((v) => v / det);
}

function transform(m: Mat4, p: readonly number[], w: number): number[] {
  const [x = 0, y = 0, z = 0] = p;
  return [0, 1, 2].map(
    (r) => (m[r] ?? 0) * x + (m[4 + r] ?? 0) * y + (m[8 + r] ?? 0) * z + (m[12 + r] ?? 0) * w,
  );
}

function bindMatrices(doc: Document): Map<string, number[]> {
  const skin = doc.getRoot().listSkins()[0];
  const ibm = skin?.getInverseBindMatrices();
  if (skin === undefined || ibm === null || ibm === undefined) throw new Error('no skin');
  const out = new Map<string, number[]>();
  skin.listJoints().forEach((node, i) => {
    out.set(node.getName(), ibm.getElement(i, new Array<number>(16).fill(0)));
  });
  return out;
}

/** How long a foot is (heel joint to toe joint) in the heel joint's own frame. */
function footLength(ibms: Map<string, number[]>, side: 'Left' | 'Right'): number {
  const heel = ibms.get(`mixamorig:${side}Foot`);
  const toe = ibms.get(`mixamorig:${side}ToeBase`);
  if (heel === undefined || toe === undefined) throw new Error('no foot joints');
  const toeAt = transform(invert(toe), [0, 0, 0], 1);
  const inHeel = transform(heel, toeAt, 1);
  return Math.hypot(...inHeel);
}

/** Carries the Boss's paws onto her body and appends them to its one primitive. */
export function fitFeet(target: Document, source: Document, feet: Feet, ramp: Ramp): number {
  const prim = onlyPrimitive(target);
  const into = bindMatrices(target);
  const from = bindMatrices(source);
  const names = target
    .getRoot()
    .listSkins()[0]
    ?.listJoints()
    .map((node) => node.getName());
  if (names === undefined) throw new Error('no skin');
  const scale = footLength(into, 'Left') / footLength(from, 'Left');
  const carry = new Map<string, number[]>();
  for (const [name, ibm] of from) {
    const mine = into.get(name);
    if (mine === undefined) continue;
    /* Boss bind -> joint frame, scaled to her foot -> her bind. */
    const scaled = ibm.map((v, i) => (i % 4 === 3 ? v : v * scale));
    carry.set(name, multiply(invert(mine), scaled));
  }
  const base = attribute(prim, 'POSITION').getCount();
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const joints: number[] = [];
  const weights: number[] = [];
  feet.positions.forEach((p, i) => {
    const w = feet.weights[i] ?? [1, 0, 0, 0];
    const js = feet.joints[i] ?? [];
    const sum = [0, 0, 0];
    const turn = [0, 0, 0];
    let total = 0;
    js.forEach((name, k) => {
      const weight = w[k] ?? 0;
      const m = carry.get(name);
      if (weight <= 0 || m === undefined) return;
      total += weight;
      transform(m, p, 1).forEach((v, a) => (sum[a] = (sum[a] ?? 0) + v * weight));
      transform(m, feet.normals[i] ?? [0, 1, 0], 0).forEach(
        (v, a) => (turn[a] = (turn[a] ?? 0) + v * weight),
      );
    });
    if (total <= 0) throw new Error('a paw vertex has no joint the body shares');
    positions.push(...sum.map((v) => v / total));
    const length = Math.hypot(...turn) || 1;
    normals.push(...turn.map((v) => v / length));
    const shade = feet.shade[i] ?? 1;
    uvs.push(ramp.u0 + (ramp.u1 - ramp.u0) * shade, ramp.v);
    js.forEach((name) => joints.push(Math.max(0, names.indexOf(name))));
    weights.push(...w.map((v) => v / total));
  });
  const append = (name: string, extra: number[]): void => {
    const accessor = attribute(prim, name);
    const old = accessor.getArray();
    if (old === null) throw new Error(`${name} is empty`);
    const Kind = old.constructor as new (length: number) => NonNullable<typeof old>;
    const next = new Kind(old.length + extra.length);
    next.set(old);
    next.set(extra, old.length);
    accessor.setArray(next);
  };
  append('POSITION', positions);
  append('NORMAL', normals);
  append('TEXCOORD_0', uvs);
  append('JOINTS_0', joints);
  append('WEIGHTS_0', weights);
  const indices = prim.getIndices();
  if (indices === null) throw new Error('the body is not indexed');
  const old = indices.getArray();
  if (old === null) throw new Error('no indices');
  const next = new Uint32Array(old.length + feet.triangles.length);
  next.set(old);
  next.set(
    feet.triangles.map((t) => t + base),
    old.length,
  );
  indices.setArray(next);
  return feet.triangles.length / 3;
}
