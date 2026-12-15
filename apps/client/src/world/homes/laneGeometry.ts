/**
 * The ground of a Leafy Modern lane, as buffers: the carriageway, stone
 * kerbs that drop at every drive, grass verges cut by each crossing, the
 * paved crossings themselves and the pavements, every strip following the
 * lane's bend. No React and no GPU: plain geometry, measurable in a test.
 *
 * UVs are world metres (x along, z across), so a texture runs on across
 * strips as if they were laid from one sheet; the material scales metres to
 * its tile.
 */

import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { LeafyLaneDef } from '@roomate/content';
import { laneCentre, laneEdges, type LeafyLane, type LaneSide } from '@roomate/world';

/** Metres between samples along the lane. The bend is gentle: a metre is smooth. */
const STEP = 1;
/** How long a dropped kerb takes to fall from full height to the road, metres. */
const DROP_RAMP = 0.6;
/** The kerb's height at a drop: a lip, not flush. */
const DROP_LIP = 0.025;
/** The verge's grass sits a little under the kerb's top. */
const VERGE_DROP = 0.03;

class Builder {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly uv: number[] = [];
  readonly index: number[] = [];

  vertex(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    u: number,
    v: number,
  ): number {
    this.position.push(x, y, z);
    this.normal.push(nx, ny, nz);
    this.uv.push(u, v);
    return this.position.length / 3 - 1;
  }

  quad(a: number, b: number, c: number, d: number): void {
    this.index.push(a, b, c, a, c, d);
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.position, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(this.normal, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    geometry.setIndex(this.index);
    geometry.computeBoundingSphere();
    return geometry;
  }
}

/** Sample positions from `a` to `b`, never further apart than STEP, both ends included. */
function samples(a: number, b: number): number[] {
  const count = Math.max(1, Math.ceil((b - a) / STEP));
  return Array.from({ length: count + 1 }, (_, i) => a + ((b - a) * i) / count);
}

/**
 * A flat-topped strip from offset `ta` to `tb` across the lane (signed, from
 * its middle), from `xa` to `xb` along it, at the height `y` gives.
 */
function strip(
  out: Builder,
  def: LeafyLaneDef,
  xa: number,
  xb: number,
  ta: number,
  tb: number,
  y: (x: number, t: number) => number,
): void {
  let last: [number, number] | null = null;
  for (const x of samples(xa, xb)) {
    const c = laneCentre(def, x);
    const za = c + ta;
    const zb = c + tb;
    /* Wound so the top faces up whichever side the strip is on. */
    const [z0, z1, t0, t1] = za < zb ? [za, zb, ta, tb] : [zb, za, tb, ta];
    const p = out.vertex(x, y(x, t0), z0, 0, 1, 0, x, z0);
    const q = out.vertex(x, y(x, t1), z1, 0, 1, 0, x, z1);
    if (last !== null) out.quad(last[0], last[1], q, p);
    last = [p, q];
  }
}

/** A vertical face along the lane at offset `t`, from `y0` up to `y1(x)`, facing `facing` (+1 is +z). */
function face(
  out: Builder,
  def: LeafyLaneDef,
  xa: number,
  xb: number,
  t: number,
  y0: number,
  y1: (x: number) => number,
  facing: 1 | -1,
): void {
  let last: [number, number] | null = null;
  for (const x of samples(xa, xb)) {
    const z = laneCentre(def, x) + t;
    const top = y1(x);
    const p = out.vertex(x, y0, z, 0, 0, facing, x, y0);
    const q = out.vertex(x, top, z, 0, 0, facing, x, top);
    if (last !== null) {
      if (facing > 0) out.quad(last[0], p, q, last[1]);
      else out.quad(p, last[0], last[1], q);
    }
    last = [p, q];
  }
}

/** The stretches of one side's verge between its crossings. */
export function vergeRuns(lane: LeafyLane, side: LaneSide): (readonly [number, number])[] {
  const cuts = lane.crossings
    .filter((c) => c.side === side)
    .map((c) => [c.x - c.width / 2, c.x + c.width / 2] as const)
    .sort((a, b) => a[0] - b[0]);
  const runs: (readonly [number, number])[] = [];
  let at = lane.x0;
  for (const [a, b] of cuts) {
    if (a > at) runs.push([at, a]);
    at = Math.max(at, b);
  }
  if (at < lane.x1) runs.push([at, lane.x1]);
  return runs;
}

/** The kerb's height at `x` on one side: full, or dropped where a drive or a path crosses. */
export function kerbHeight(lane: LeafyLane, side: LaneSide, x: number): number {
  const full = lane.def.section.kerbHeight;
  let height = full;
  for (const c of lane.crossings) {
    if (c.side !== side) continue;
    const half = c.width / 2;
    const into = half + DROP_RAMP - Math.abs(x - c.x);
    if (into <= 0) continue;
    const share = Math.min(1, into / DROP_RAMP);
    height = Math.min(height, full - (full - DROP_LIP) * share);
  }
  return height;
}

export interface LaneGround {
  readonly road: BufferGeometry;
  readonly kerbs: BufferGeometry;
  readonly verges: BufferGeometry;
  readonly paving: BufferGeometry;
  /** The road again, a hair above it, for the wear overlay: u along the lane, v across. */
  readonly wear: BufferGeometry;
}

export function laneGround(lane: LeafyLane): LaneGround {
  const { def, x0, x1 } = lane;
  const e = laneEdges(def);
  const s = def.section;

  const road = new Builder();
  strip(road, def, x0, x1, -e.road, e.road, () => 0);

  const kerbs = new Builder();
  const verges = new Builder();
  const paving = new Builder();
  for (const side of [-1, 1] as const) {
    const h = (x: number): number => kerbHeight(lane, side, x);
    strip(kerbs, def, x0, x1, side * e.road, side * e.kerb, (x) => h(x));
    face(kerbs, def, x0, x1, side * e.road, 0, h, side < 0 ? 1 : -1);

    for (const [a, b] of vergeRuns(lane, side)) {
      strip(verges, def, a, b, side * e.kerb, side * e.verge, () => s.kerbHeight - VERGE_DROP);
    }
    /* Each crossing paved over the verge, rising from the dropped kerb to the pavement. */
    for (const c of lane.crossings) {
      if (c.side !== side) continue;
      strip(
        paving,
        def,
        c.x - c.width / 2,
        c.x + c.width / 2,
        side * e.kerb,
        side * e.verge,
        (_x, t) => {
          const share = (Math.abs(t) - e.kerb) / (e.verge - e.kerb);
          return DROP_LIP + (s.pavementHeight - DROP_LIP) * share;
        },
      );
    }
    strip(paving, def, x0, x1, side * e.verge, side * e.pavement, () => s.pavementHeight);
    face(paving, def, x0, x1, side * e.pavement, -0.05, () => s.pavementHeight, side < 0 ? -1 : 1);
  }

  /* The overlay's UVs: u is metres along the lane over its length, v is across the road, 0 to 1. */
  const wear = new Builder();
  let last: [number, number] | null = null;
  const length = x1 - x0;
  for (const x of samples(x0, x1)) {
    const c = laneCentre(def, x);
    const u = (x - x0) / length;
    const p = wear.vertex(x, 0.006, c - e.road, 0, 1, 0, u, 0);
    const q = wear.vertex(x, 0.006, c + e.road, 0, 1, 0, u, 1);
    if (last !== null) wear.quad(last[0], last[1], q, p);
    last = [p, q];
  }

  return {
    road: road.build(),
    kerbs: kerbs.build(),
    verges: verges.build(),
    paving: paving.build(),
    wear: wear.build(),
  };
}
