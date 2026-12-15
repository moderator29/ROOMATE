/**
 * The back of the Boss Lady's head, painted to match the front.
 *
 * The Student's colour map has a pale cream patch on the back of the head
 * that reads as a different animal from behind. Here every texel the back
 * half of the head uses is repainted in the front fur's own mean colour,
 * keeping a softened share of its light and dark so the tufts still read
 * as fur, and the dark eye mask is carried round the sides as a tail that
 * fades out before the back.
 *
 * The head is found by the skin (vertices mostly on the head joints) and
 * front and back by where each vertex sits in the head's own bounds: the
 * muzzle side is +z in the body's mesh space.
 */

import type { Document } from '@gltf-transform/core';

/** How much of the back's own light and dark is kept: 1 is all of it. */
const DETAIL = 0.45;
/** How dark the mask's tail gets at its strongest, 0 to 1. */
const TAIL = 0.7;
/** The back sits in shadow more than the face: its fur a shade deeper than the front's mean. */
const BACK_TONE = 0.84;
/** The front's mean is warmed by its cream cheeks; the fur itself is a cooler grey-taupe. */
const COOL = [0.94, 0.99, 1.07] as const;

interface HeadVertex {
  readonly y: number;
  /** -1 at the back of the head, +1 at the muzzle. */
  readonly front: number;
  /** 0 on the centre line, 1 at the widest side. */
  readonly side: number;
  readonly u: number;
  readonly v: number;
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

function texel(width: number, height: number, u: number, v: number): number {
  const x = Math.min(width - 1, Math.max(0, Math.floor(u * width)));
  const y = Math.min(height - 1, Math.max(0, Math.floor(v * height)));
  return (y * width + x) * 3;
}

function lumAt(rgb: Buffer, i: number): number {
  return (0.3 * (rgb[i] ?? 0) + 0.59 * (rgb[i + 1] ?? 0) + 0.11 * (rgb[i + 2] ?? 0)) / 255;
}

export function paintHeadBack(doc: Document, rgb: Buffer, width: number, height: number): void {
  const prim = doc.getRoot().listMeshes()[0]?.listPrimitives()[0];
  const names = doc
    .getRoot()
    .listSkins()[0]
    ?.listJoints()
    .map((node) => node.getName());
  const position = prim?.getAttribute('POSITION');
  const uv = prim?.getAttribute('TEXCOORD_0');
  const joint = prim?.getAttribute('JOINTS_0');
  const weight = prim?.getAttribute('WEIGHTS_0');
  const indices = prim?.getIndices();
  if (!position || !uv || !joint || !weight || !indices || names === undefined) {
    throw new Error('the body has no skinned head');
  }
  const onHead = (i: number): boolean => {
    const js = joint.getElement(i, [0, 0, 0, 0]);
    const ws = weight.getElement(i, [0, 0, 0, 0]);
    let share = 0;
    js.forEach((j, k) => {
      if (/Head|headfront/.test(names[j] ?? '')) share += ws[k] ?? 0;
    });
    return share >= 0.5;
  };
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  const head = new Set<number>();
  for (let i = 0; i < position.getCount(); i += 1) {
    if (!onHead(i)) continue;
    head.add(i);
    position.getElement(i, [0, 0, 0]).forEach((x, k) => {
      lo[k] = Math.min(lo[k] ?? x, x);
      hi[k] = Math.max(hi[k] ?? x, x);
    });
  }
  const mid = lo.map((l, k) => (l + (hi[k] ?? l)) / 2);
  const half = lo.map((l, k) => Math.max(((hi[k] ?? l) - l) / 2, 1e-3));
  const vertex = new Map<number, HeadVertex>();
  for (const i of head) {
    const [x = 0, y = 0, z = 0] = position.getElement(i, [0, 0, 0]);
    const [u = 0, v = 0] = uv.getElement(i, [0, 0]);
    vertex.set(i, {
      y,
      front: (z - (mid[2] ?? 0)) / (half[2] ?? 1),
      side: Math.abs(x - (mid[0] ?? 0)) / (half[0] ?? 1),
      u,
      v,
    });
  }

  /* The front fur's colour, and the eye mask's height, from the front of the head. */
  const fur = [0, 0, 0];
  let furCount = 0;
  let maskY = 0;
  let maskY2 = 0;
  let maskCount = 0;
  for (const p of vertex.values()) {
    if (p.front < 0.2) continue;
    const i = texel(width, height, p.u, p.v);
    const lum = lumAt(rgb, i);
    if (lum > 0.3 && lum < 0.75) {
      for (let k = 0; k < 3; k += 1) fur[k] = (fur[k] ?? 0) + (rgb[i + k] ?? 0);
      furCount += 1;
    } else if (lum < 0.16 && p.side > 0.2) {
      maskY += p.y;
      maskY2 += p.y * p.y;
      maskCount += 1;
    }
  }
  if (furCount === 0 || maskCount === 0) throw new Error('no front fur or mask found');
  const target = fur.map((c, k) => (c / furCount / 255) * BACK_TONE * (COOL[k] ?? 1));
  const eyeY = maskY / maskCount;
  const band = Math.max(Math.sqrt(Math.max(maskY2 / maskCount - eyeY * eyeY, 0)) * 1.6, 0.02);

  /* Per vertex: how far into the back it is, and how much mask tail it carries. */
  const back = (p: HeadVertex): number => clamp01((0.15 - p.front) / 0.45);
  /* The back's own mean light, so its tufts keep their light and dark around the new colour. */
  let backLum = 0;
  let backCount = 0;
  for (const p of vertex.values()) {
    if (back(p) < 0.5) continue;
    backLum += lumAt(rgb, texel(width, height, p.u, p.v));
    backCount += 1;
  }
  backLum = backCount > 0 ? backLum / backCount : 0.5;
  const tail = (p: HeadVertex): number =>
    Math.exp(-(((p.y - eyeY) / band) ** 2)) *
    clamp01((p.side - 0.35) / 0.35) *
    clamp01((p.front + 0.55) / 0.5) *
    clamp01((0.25 - p.front) / 0.25);

  const source = Buffer.from(rgb);
  const done = new Uint8Array(width * height);
  for (let t = 0; t + 2 < indices.getCount(); t += 3) {
    const ps = [indices.getScalar(t), indices.getScalar(t + 1), indices.getScalar(t + 2)].map(
      (id) => vertex.get(id),
    );
    const [a, b, c] = ps;
    if (a === undefined || b === undefined || c === undefined) continue;
    const ax = a.u * width;
    const ay = a.v * height;
    const bx = b.u * width;
    const by = b.v * height;
    const cx = c.u * width;
    const cy = c.v * height;
    const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(area) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)) - 1);
    const x1 = Math.min(width - 1, Math.ceil(Math.max(ax, bx, cx)) + 1);
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)) - 1);
    const y1 = Math.min(height - 1, Math.ceil(Math.max(ay, by, cy)) + 1);
    const backs = [back(a), back(b), back(c)];
    const tails = [tail(a), tail(b), tail(c)];
    if (Math.max(...backs, ...tails) <= 0) continue;
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const px = x + 0.5;
        const py = y + 0.5;
        const w0 = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / area;
        const w1 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / area;
        const w2 = 1 - w0 - w1;
        /* A texel's width of slack, so island edges are painted too. */
        if (w0 < -0.08 || w1 < -0.08 || w2 < -0.08) continue;
        const cell = y * width + x;
        if (done[cell] === 1) continue;
        done[cell] = 1;
        const wb = clamp01(w0 * (backs[0] ?? 0) + w1 * (backs[1] ?? 0) + w2 * (backs[2] ?? 0));
        const wt = clamp01(w0 * (tails[0] ?? 0) + w1 * (tails[1] ?? 0) + w2 * (tails[2] ?? 0));
        const i = cell * 3;
        const lum = lumAt(source, i);
        const shade = Math.max(0.4, 1 + DETAIL * (lum / Math.max(backLum, 0.05) - 1));
        for (let k = 0; k < 3; k += 1) {
          const was = (source[i + k] ?? 0) / 255;
          const furred = Math.min(1, (target[k] ?? 0) * shade);
          const mixed = was * (1 - wb) + furred * wb;
          rgb[i + k] = Math.round(mixed * (1 - TAIL * wt) * 255);
        }
      }
    }
  }
}
