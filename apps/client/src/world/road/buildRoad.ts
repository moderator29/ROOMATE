/**
 * A road layout, turned into geometry: one merged mesh per material.
 *
 * Every segment, junction and corner of a network is written into the same
 * seven buffers (asphalt, gutter, kerb, paving, tactile, verge, paint), and
 * the big ones are then cut into tiles (`perf/tileGeometry.ts`), so a street
 * costs a draw call per material per tile in view. Nothing here
 * decides where things go; `layout.ts` did that. This file only builds
 * faces, normals and coordinates for them:
 *
 * - asphalt UVs are world metres, so the surface runs on across a junction
 *   without a seam; its `aRoad` attribute carries each point's offset from
 *   its lane's middle (for wheel tracks) and the class's wear (for patches);
 * - footway and kerb UVs run along the kerb, so slab joints and the stone's
 *   grain follow a curve the way they do on a real street;
 * - kerbs are a real profile (face, chamfered arris, top, back) at the
 *   kerb's height, lowered to a lip at every crossing with a ramp either
 *   side, and the footway behind a dropped kerb falls to meet it.
 */

import { BufferAttribute, BufferGeometry, Color } from 'three';
import { KERB, MARKINGS, MERGED_TILES, PAVEMENT } from '@roomate/content';
import { tileGeometry } from '../../perf/tileGeometry.ts';
import { add, bendsOf, distance, normalise, p2, scale, sub, type P2 } from './geometry2d.ts';
import { kerbHeightAt, offsetRun, type KerbRun, type RoadLayout } from './layout.ts';

/** Many small shapes close together: cut finer, so a crossing behind him is not drawn with the one ahead. */
const FINE_PARTS: ReadonlySet<string> = new Set(['paint', 'kerb', 'tactile']);

export type RoadPart = 'asphalt' | 'gutter' | 'kerb' | 'paving' | 'tactile' | 'verge' | 'paint';

/** Collects triangles for one material. */
class Builder {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly uv: number[] = [];
  private readonly road: number[] = [];
  private readonly colour: number[] = [];

  vertex(
    x: number,
    y: number,
    z: number,
    n: readonly [number, number, number],
    u: number,
    v: number,
    road: readonly [number, number] = [99, 0],
    c: Color | null = null,
  ): void {
    this.position.push(x, y, z);
    this.normal.push(n[0], n[1], n[2]);
    this.uv.push(u, v);
    this.road.push(road[0], road[1]);
    if (c) this.colour.push(c.r, c.g, c.b);
  }

  build(): BufferGeometry | null {
    if (this.position.length === 0) return null;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.normal), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('aRoad', new BufferAttribute(new Float32Array(this.road), 2));
    if (this.colour.length > 0)
      g.setAttribute('color', new BufferAttribute(new Float32Array(this.colour), 3));
    return g;
  }
}

const UP = [0, 1, 0] as const;

type V3 = readonly [number, number, number];

/** One corner of a triangle: where it is, its texture coordinate, its road data. */
interface Corner3 {
  readonly p: V3;
  readonly uv: readonly [number, number];
  readonly road?: readonly [number, number];
  readonly colour?: Color;
}

/**
 * A triangle, wound so its front faces along `n`. Callers give corners in
 * whatever order their loop produces; the kit's surfaces are single-sided,
 * so a triangle wound the wrong way would simply vanish.
 */
function tri(b: Builder, a: Corner3, c: Corner3, d: Corner3, n: V3): void {
  const ux = c.p[0] - a.p[0];
  const uy = c.p[1] - a.p[1];
  const uz = c.p[2] - a.p[2];
  const vx = d.p[0] - a.p[0];
  const vy = d.p[1] - a.p[1];
  const vz = d.p[2] - a.p[2];
  const cx = uy * vz - uz * vy;
  const cy = uz * vx - ux * vz;
  const cz = ux * vy - uy * vx;
  const order = cx * n[0] + cy * n[1] + cz * n[2] >= 0 ? [a, c, d] : [a, d, c];
  for (const v of order)
    b.vertex(v.p[0], v.p[1], v.p[2], n, v.uv[0], v.uv[1], v.road, v.colour ?? null);
}

/** A quad from four points given round its edge, each with its own uv. */
function quad(
  b: Builder,
  pts: readonly V3[],
  uvs: readonly (readonly [number, number])[],
  n: V3,
  road: readonly [number, number] = [99, 0],
): void {
  const corner = (i: number): Corner3 => ({ p: pts[i] ?? [0, 0, 0], uv: uvs[i] ?? [0, 0], road });
  tri(b, corner(0), corner(1), corner(2), n);
  tri(b, corner(0), corner(2), corner(3), n);
}

/** Insert points at a run's drop edges and ramp ends, so the profile bends where it should. */
function densify(run: KerbRun): KerbRun {
  if (run.drops.length === 0 || run.centre) return run;
  /* In order along the kerb: one long straight piece can hold several. */
  const marks = run.drops
    .flatMap((d) => [d.from - KERB.dropRamp, d.from, d.to, d.to + KERB.dropRamp])
    .sort((a, b) => a - b);
  const points: P2[] = [];
  const outward: P2[] = [];
  const s: number[] = [];
  for (let k = 0; k < run.points.length; k += 1) {
    const here = run.points[k];
    const sk = run.s[k] ?? 0;
    const ok = run.outward[k];
    if (!here || !ok) continue;
    if (k > 0) {
      const prev = run.points[k - 1];
      const sp = run.s[k - 1] ?? 0;
      const op = run.outward[k - 1];
      if (prev && op) {
        for (const m of marks) {
          if (m > sp + 0.02 && m < sk - 0.02) {
            const f = (m - sp) / (sk - sp);
            points.push(add(prev, scale(sub(here, prev), f)));
            outward.push(add(op, scale(sub(ok, op), f)));
            s.push(m);
          }
        }
      }
    }
    points.push(here);
    outward.push(ok);
    s.push(sk);
  }
  return { ...run, points, outward, s };
}

/** The run with only the samples where it bends: a straight kerb is one long piece. */
function thinned(run: KerbRun): KerbRun {
  const keep = new Set(bendsOf(run.points, offsetRun(run, 1)));
  const at = <T>(list: readonly T[]): T[] => list.filter((_, k) => keep.has(k));
  return { ...run, points: at(run.points), outward: at(run.outward), s: at(run.s) };
}

const inDrop = (run: KerbRun, s: number, kind?: 'crossing' | 'driveway'): boolean =>
  run.drops.some(
    (d) => (kind === undefined || d.kind === kind) && s > d.from - 0.01 && s < d.to + 0.01,
  );

/** Within a driveway's drop or its ramps: the crossover is concrete, not footway. */
const onDriveway = (run: KerbRun, s: number): boolean =>
  run.drops.some(
    (d) => d.kind === 'driveway' && s > d.from - KERB.dropRamp && s < d.to + KERB.dropRamp,
  );

function kerbRun(run: KerbRun, out: Record<RoadPart, Builder>): void {
  const r = densify(thinned(run));
  const W = KERB.width;
  const c = KERB.chamfer;
  const n = r.points.length;
  const heights = r.s.map((s) => kerbHeightAt(r, s));
  const back = offsetRun(r, W);
  const gutterLine = offsetRun(r, -KERB.gutterWidth);

  for (let k = 1; k < n; k += 1) {
    const a = r.points[k - 1];
    const b = r.points[k];
    const oa = r.outward[k - 1];
    const ob = r.outward[k];
    const ba = back[k - 1];
    const bb = back[k];
    const ga = gutterLine[k - 1];
    const gb = gutterLine[k];
    if (!a || !b || !oa || !ob || !ba || !bb || !ga || !gb) continue;
    const ha = heights[k - 1] ?? KERB.height;
    const hb = heights[k] ?? KERB.height;
    const sa = r.s[k - 1] ?? 0;
    const sb = r.s[k] ?? 0;
    /* The kerb face looks at the road, square to this stretch of kerb. */
    const along = normalise(sub(b, a));
    let fx = -along.z;
    let fz = along.x;
    if (fx * (oa.x + ob.x) + fz * (oa.z + ob.z) > 0) {
      fx = -fx;
      fz = -fz;
    }
    const face: [number, number, number] = [fx, 0, fz];
    const ca = add(a, scale(oa, c));
    const cb = add(b, scale(ob, c));

    /* Gutter channel in front of the kerb face. */
    if (!r.island) {
      quad(
        out.gutter,
        [
          [ga.x, 0.003, ga.z],
          [gb.x, 0.003, gb.z],
          [b.x, 0.003, b.z],
          [a.x, 0.003, a.z],
        ],
        [
          [ga.x, ga.z],
          [gb.x, gb.z],
          [b.x, b.z],
          [a.x, a.z],
        ],
        UP,
      );
    }
    /* Face, arris, top, back. */
    quad(
      out.kerb,
      [
        [a.x, 0, a.z],
        [b.x, 0, b.z],
        [b.x, hb - c, b.z],
        [a.x, ha - c, a.z],
      ],
      [
        [sa, 0],
        [sb, 0],
        [sb, hb - c],
        [sa, ha - c],
      ],
      face,
    );
    const arris: [number, number, number] = [face[0] * 0.7, 0.7, face[2] * 0.7];
    quad(
      out.kerb,
      [
        [a.x, ha - c, a.z],
        [b.x, hb - c, b.z],
        [cb.x, hb, cb.z],
        [ca.x, ha, ca.z],
      ],
      [
        [sa, 0.2],
        [sb, 0.2],
        [sb, 0.24],
        [sa, 0.24],
      ],
      arris,
    );
    quad(
      out.kerb,
      [
        [ca.x, ha, ca.z],
        [cb.x, hb, cb.z],
        [bb.x, hb, bb.z],
        [ba.x, ha, ba.z],
      ],
      [
        [sa, 0.3],
        [sb, 0.3],
        [sb, 0.3 + W],
        [sa, 0.3 + W],
      ],
      UP,
    );
    const backN: [number, number, number] = [-face[0], 0, -face[2]];
    quad(
      out.kerb,
      [
        [ba.x, ha, ba.z],
        [bb.x, hb, bb.z],
        [bb.x, -0.05, bb.z],
        [ba.x, -0.05, ba.z],
      ],
      [
        [sa, 0.7],
        [sb, 0.7],
        [sb, 0.9],
        [sa, 0.9],
      ],
      backN,
    );
  }

  /* Behind the kerb: verge, then footway, then a skirt down to the ground. */
  const verge = r.verge;
  const pave = r.pavement;
  const footTop = KERB.height;
  const vergeTop = KERB.height - PAVEMENT.vergeDrop;
  const vIn = offsetRun(r, W);
  const vOut = offsetRun(r, W + verge);
  const pOut = offsetRun(r, W + verge + pave);
  for (let k = 1; k < n; k += 1) {
    const sa = r.s[k - 1] ?? 0;
    const sb = r.s[k] ?? 0;
    const ha = heights[k - 1] ?? footTop;
    const hb = heights[k] ?? footTop;
    const mid = (sa + sb) / 2;
    const dropped = inDrop(r, mid);
    if (verge > 0) {
      const a0 = vIn[k - 1];
      const b0 = vIn[k];
      const a1 = vOut[k - 1];
      const b1 = vOut[k];
      if (a0 && b0 && a1 && b1) {
        if (dropped || (Math.min(ha, hb) < footTop - 0.005 && !r.island)) {
          /* A paved path across the verge, falling to the dropped kerb; a
             driveway's is a concrete crossover. */
          quad(
            onDriveway(r, mid) ? out.kerb : out.paving,
            [
              [a0.x, ha, a0.z],
              [b0.x, hb, b0.z],
              [b1.x, footTop, b1.z],
              [a1.x, footTop, a1.z],
            ],
            [
              [sa, W],
              [sb, W],
              [sb, W + verge],
              [sa, W + verge],
            ],
            UP,
          );
        } else {
          const top = r.island ? KERB.height - PAVEMENT.vergeDrop : vergeTop;
          quad(
            out.verge,
            [
              [a0.x, top, a0.z],
              [b0.x, top, b0.z],
              [b1.x, top, b1.z],
              [a1.x, top, a1.z],
            ],
            [
              [a0.x, a0.z],
              [b0.x, b0.z],
              [b1.x, b1.z],
              [a1.x, a1.z],
            ],
            UP,
          );
        }
      }
    }
    if (pave > 0) {
      const a0 = vOut[k - 1];
      const b0 = vOut[k];
      const a1 = pOut[k - 1];
      const b1 = pOut[k];
      if (a0 && b0 && a1 && b1) {
        const ia = verge > 0 ? footTop : ha;
        const ib = verge > 0 ? footTop : hb;
        quad(
          out.paving,
          [
            [a0.x, ia, a0.z],
            [b0.x, ib, b0.z],
            [b1.x, footTop, b1.z],
            [a1.x, footTop, a1.z],
          ],
          [
            [sa, W + verge],
            [sb, W + verge],
            [sb, W + verge + pave],
            [sa, W + verge + pave],
          ],
          UP,
        );
        const o = r.outward[k] ?? p2(0, 0);
        quad(
          out.paving,
          [
            [a1.x, footTop, a1.z],
            [b1.x, footTop, b1.z],
            [b1.x, -0.05, b1.z],
            [a1.x, -0.05, a1.z],
          ],
          [
            [sa, 0],
            [sb, 0],
            [sb, 0.2],
            [sa, 0.2],
          ],
          [o.x, 0, o.z],
        );
      }
    }
  }

  /* Tactile blisters behind every dropped kerb. */
  if (!r.island) {
    const depth = PAVEMENT.tactileDepth;
    const slope = verge > 0 ? verge : pave;
    const tIn = offsetRun(r, W + 0.02);
    const tOut = offsetRun(r, W + 0.02 + depth);
    for (let k = 1; k < n; k += 1) {
      const sa = r.s[k - 1] ?? 0;
      const sb = r.s[k] ?? 0;
      if (!inDrop(r, (sa + sb) / 2, 'crossing')) continue;
      const a0 = tIn[k - 1];
      const b0 = tIn[k];
      const a1 = tOut[k - 1];
      const b1 = tOut[k];
      if (!a0 || !b0 || !a1 || !b1) continue;
      const ha = heights[k - 1] ?? footTop;
      const hb = heights[k] ?? footTop;
      const f = Math.min(1, depth / Math.max(slope, 0.01));
      const lift = 0.004;
      quad(
        out.tactile,
        [
          [a0.x, ha + lift, a0.z],
          [b0.x, hb + lift, b0.z],
          [b1.x, ha + (footTop - ha) * f + lift, b1.z],
          [a1.x, ha + (footTop - ha) * f + lift, a1.z],
        ],
        [
          [sa, 0],
          [sb, 0],
          [sb, depth],
          [sa, depth],
        ],
        UP,
      );
    }
  }

  /* An island's two ends get a face of kerb and a lid of verge. */
  if (r.island) {
    for (const k of [0, n - 1]) {
      const p = r.points[k];
      const o = r.outward[k];
      if (!p || !o) continue;
      const tip = offsetRun(r, W + r.verge)[k];
      if (!tip) continue;
      const along = k === 0 ? -1 : 1;
      const d = p2(-o.z * along, o.x * along);
      const nrm: [number, number, number] = [d.x, 0, d.z];
      quad(
        out.kerb,
        [
          [p.x, 0, p.z],
          [tip.x, 0, tip.z],
          [tip.x, KERB.height, tip.z],
          [p.x, KERB.height, p.z],
        ],
        [
          [0, 0],
          [distance(p, tip), 0],
          [distance(p, tip), KERB.height],
          [0, KERB.height],
        ],
        nrm,
      );
    }
  }
}

/** Each material's geometry for a whole network, in tiles that are culled apart. */
export function buildRoadGeometry(
  layout: RoadLayout,
): Partial<Record<RoadPart, readonly BufferGeometry[]>> {
  const out: Record<RoadPart, Builder> = {
    asphalt: new Builder(),
    gutter: new Builder(),
    kerb: new Builder(),
    paving: new Builder(),
    tactile: new Builder(),
    verge: new Builder(),
    paint: new Builder(),
  };

  /* Carriageways: each band its own strip, so a lane knows its own middle. */
  for (const seg of layout.segments) {
    const wear = seg.cls.wear;
    for (const strip of seg.bands) {
      const lane = strip.band.kind === 'running' || strip.band.kind === 'bus';
      const w = strip.band.width;
      const cols = lane ? [0, 0.5, 1] : [0, 1];
      const kept = bendsOf(strip.left, strip.right);
      for (let k = 1; k < kept.length; k += 1) {
        const from = kept[k - 1] ?? 0;
        const to = kept[k] ?? 0;
        const la = strip.left[from];
        const lb = strip.left[to];
        const ra = strip.right[from];
        const rb = strip.right[to];
        if (!la || !lb || !ra || !rb) continue;
        for (let c = 1; c < cols.length; c += 1) {
          const f0 = cols[c - 1] ?? 0;
          const f1 = cols[c] ?? 1;
          const p00 = add(la, scale(sub(ra, la), f0));
          const p01 = add(la, scale(sub(ra, la), f1));
          const p10 = add(lb, scale(sub(rb, lb), f0));
          const p11 = add(lb, scale(sub(rb, lb), f1));
          const off = (f: number): number => (lane ? (f - 0.5) * w : 99);
          const at = (p: P2, o: number): Corner3 => ({
            p: [p.x, 0, p.z],
            uv: [p.x, p.z],
            road: [o, wear],
          });
          tri(out.asphalt, at(p00, off(f0)), at(p10, off(f0)), at(p11, off(f1)), UP);
          tri(out.asphalt, at(p00, off(f0)), at(p11, off(f1)), at(p01, off(f1)), UP);
        }
      }
    }
  }
  for (const junction of layout.junctions) {
    const ring = junction.outline;
    const c = junction.centre;
    const wear = 0.4;
    for (let k = 0; k < ring.length; k += 1) {
      const a = ring[k];
      const b = ring[(k + 1) % ring.length];
      if (!a || !b) continue;
      const at = (p: P2): Corner3 => ({ p: [p.x, 0, p.z], uv: [p.x, p.z], road: [99, wear] });
      tri(out.asphalt, at(c), at(b), at(a), UP);
    }
  }

  for (const run of layout.kerbs) kerbRun(run, out);

  /* Paint. */
  const colours = {
    white: new Color(MARKINGS.white),
    yellow: new Color(MARKINGS.yellow),
    cycle: new Color('#7d4a40'),
  };
  for (const piece of layout.paint) {
    const colour = colours[piece.colour];
    const wear: readonly [number, number] = [
      piece.colour === 'cycle' ? piece.wear * 0.3 : piece.wear,
      0,
    ];
    const lift = MARKINGS.lift + (piece.colour === 'cycle' ? 0 : MARKINGS.overLane);
    for (let k = 0; k + 2 < piece.tris.length; k += 3) {
      const at = (p: P2 | undefined): Corner3 => ({
        p: [p?.x ?? 0, lift, p?.z ?? 0],
        uv: [p?.x ?? 0, p?.z ?? 0],
        road: wear,
        colour,
      });
      tri(out.paint, at(piece.tris[k]), at(piece.tris[k + 1]), at(piece.tris[k + 2]), UP);
    }
  }

  const geometries: Partial<Record<RoadPart, readonly BufferGeometry[]>> = {};
  for (const part of Object.keys(out) as RoadPart[]) {
    const g = out[part].build();
    if (g === null) continue;
    const { tileM, closeTileM, wholeUnder } = MERGED_TILES;
    geometries[part] = tileGeometry(g, FINE_PARTS.has(part) ? closeTileM : tileM, wholeUnder);
  }
  return geometries;
}
