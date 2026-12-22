/**
 * A road network, worked out: carriageways, junction footprints, kerb runs,
 * crossings and paint, all as plain numbers in district metres.
 *
 * This is the half of the road kit that decides *where* everything goes. It
 * has no three.js in it, so it is tested on its own (`layout.test.ts`), and
 * the other half (`buildRoad.ts`) only turns its answer into buffers.
 *
 * **Junctions.** Every corner between two neighbouring arms is a kerb arc
 * of the class's radius, tangent to both arms' kerb lines; the arc's centre
 * is where the two kerb lines, pushed out by the radius, cross. Each arm's
 * carriageway starts where its corner arcs end (its *mouth*), and the
 * junction's own footprint is the polygon of mouths and arcs. Two arms in a
 * straight line (the far side of a T) meet in a straight kerb instead.
 *
 * **Kerb runs.** Every kerb in the network is one run: a polyline along the
 * kerb face, the side the footway is on, and where it is dropped for a
 * crossing. The pavement, the verge and the gutter are all offsets of runs,
 * so a corner's footway meets its street's footway without a seam.
 */

import {
  CROSSING,
  DRAINAGE,
  DRIVE_SIDE,
  GATE,
  KERB,
  MARKINGS,
  ROAD_CLASSES,
  ROAD_GEOMETRY,
  TURNING_HEAD,
  type CrossBand,
  type RoadClass,
  type RoadNetwork,
  type RoadNode,
  type RoadSegment,
} from '@roomate/content';
import {
  add,
  bendsOf,
  along,
  cumulative,
  distance,
  hash01,
  intersect,
  normalise,
  p2,
  resample,
  rightOf,
  scale,
  smoothThrough,
  sub,
  type P2,
} from './geometry2d.ts';

/** A stretch of kerb that is lowered to the road, in metres along its run. */
export interface KerbDrop {
  readonly from: number;
  readonly to: number;
  /** A crossing gets tactile paving; a driveway gets a concrete crossover. */
  readonly kind: 'crossing' | 'driveway';
}

/** One kerb, from end to end. */
export interface KerbRun {
  readonly id: string;
  /** Along the kerb face, at road level. */
  readonly points: readonly P2[];
  /** Unit vectors from each point towards the footway. */
  readonly outward: readonly P2[];
  /** For a corner arc: the arc's centre, so the footway can be offset without folding. */
  readonly centre: P2 | null;
  readonly radius: number;
  /** Metres along the run at each point. */
  readonly s: readonly number[];
  readonly drops: readonly KerbDrop[];
  readonly pavement: number;
  readonly verge: number;
  /** How wide the parking beside this kerb is, metres, where cars stand along it. */
  readonly parking?: number;
  /** A planted median's kerb: no footway behind it, only the island. */
  readonly island: boolean;
  /** A turning head: the footway lies outside the circle, not inside it. */
  readonly convex?: boolean;
}

/** Something set into the road: a gully grate in the gutter, a manhole cover. */
export interface RoadFixture {
  readonly kind: 'gully' | 'manhole';
  readonly x: number;
  readonly z: number;
  /** Turn about y: a grate lies along its kerb. */
  readonly rot: number;
}

/** A gated entry: the barrier across the carriageway, and Lane 10's guardhouse slot. */
export interface GateRecord {
  readonly id: string;
  /** The barrier's pivot post, on the kerb, and the arm's heading across the road. */
  readonly post: P2;
  readonly armHeading: number;
  readonly armLength: number;
  /** Where the guardhouse stands, its turn, and its footprint. */
  readonly house: {
    readonly x: number;
    readonly z: number;
    readonly rot: number;
    readonly width: number;
    readonly depth: number;
  };
}

/** One band of carriageway, as a strip down one segment. */
export interface BandStrip {
  readonly band: CrossBand;
  /** Left and right edges of the band, point for point along the segment. */
  readonly left: readonly P2[];
  readonly right: readonly P2[];
  /** Metres along the segment at each point. */
  readonly s: readonly number[];
}

/** A painted shape: a rectangle on the road, or a list of triangles. */
export interface Paint {
  readonly colour: 'white' | 'yellow' | 'cycle';
  /** Triangles as x,z triples, three points each. */
  readonly tris: readonly P2[];
  /** How worn: 0 fresh, 1 gone. Seeded per piece. */
  readonly wear: number;
}

export interface ResolvedSegment {
  readonly id: string;
  readonly cls: RoadClass;
  readonly centre: readonly P2[];
  readonly dirs: readonly P2[];
  readonly s: readonly number[];
  readonly length: number;
  readonly halfWidth: number;
  readonly bands: readonly BandStrip[];
  /** Crossings on this segment, in metres along it. */
  readonly crossings: readonly { readonly from: number; readonly to: number }[];
}

export interface JunctionFootprint {
  readonly id: string;
  readonly centre: P2;
  /** The carriageway inside the junction, a star-shaped polygon about `centre`. */
  readonly outline: readonly P2[];
  readonly control: RoadNode['control'];
  /** Each arm's heading out of the junction and its approach group. */
  readonly arms: readonly { readonly segmentId: string; readonly heading: number }[];
}

export interface RoadLayout {
  readonly network: RoadNetwork;
  readonly segments: readonly ResolvedSegment[];
  readonly junctions: readonly JunctionFootprint[];
  readonly kerbs: readonly KerbRun[];
  readonly paint: readonly Paint[];
  readonly fixtures: readonly RoadFixture[];
  readonly gates: readonly GateRecord[];
}

interface Arm {
  readonly segment: RoadSegment;
  /** True when the segment starts at this node. */
  readonly starts: boolean;
  readonly heading: number;
  readonly halfWidth: number;
  readonly cls: RoadClass;
}

/** The width of the parking band against a road's left (-1) or right (1) kerb, or nought. */
function parkingBeside(cls: RoadClass, sign: 1 | -1): number {
  const band = sign < 0 ? cls.bands[0] : cls.bands[cls.bands.length - 1];
  return band?.kind === 'parking' ? band.width : 0;
}

const halfWidthOf = (cls: RoadClass): number => cls.bands.reduce((t, b) => t + b.width, 0) / 2;

/** The centreline of a segment, node to node, before any trimming. */
function rawCentre(segment: RoadSegment, nodes: ReadonlyMap<string, RoadNode>): P2[] {
  const a = nodes.get(segment.from);
  const b = nodes.get(segment.to);
  if (!a || !b) throw new Error(`segment ${segment.id} names a missing node`);
  const through = [p2(a.x, a.z), ...segment.via.map((v) => p2(v.x, v.z)), p2(b.x, b.z)];
  return segment.via.length > 0 ? smoothThrough(through, ROAD_GEOMETRY.curveStep) : through;
}

/** A corner between two arms, and where each arm's kerb leaves it. */
interface Corner {
  /** Distance out along arm i and arm j where the kerb meets the straight. */
  readonly ti: number;
  readonly tj: number;
  /** The kerb, from arm i's mouth round to arm j's. */
  readonly arc: readonly P2[];
  readonly centre: P2 | null;
  readonly radius: number;
}

function cornerBetween(node: P2, i: Arm, j: Arm): Corner {
  const di = along(i.heading);
  const dj = along(j.heading);
  /* Arm i's kerb on the side facing arm j, and arm j's facing arm i. */
  const ni = rightOf(di);
  const nj = rightOf(dj);
  let sweep = j.heading - i.heading;
  while (sweep <= 0) sweep += Math.PI * 2;
  const radius = Math.min(i.cls.cornerRadius, j.cls.cornerRadius);
  if (sweep > Math.PI + 0.02) {
    /* The outside of a bend (an L corner): the two kerbs meet in a square
       corner where their lines cross, behind the node. */
    const miter = intersect(
      add(node, scale(ni, i.halfWidth)),
      di,
      sub(node, scale(nj, j.halfWidth)),
      dj,
    );
    if (miter === null) return { ti: 0, tj: 0, arc: [], centre: null, radius: 0 };
    const corner = add(add(node, scale(ni, i.halfWidth)), scale(di, miter.t));
    return { ti: 0, tj: 0, arc: [corner], centre: null, radius: 0 };
  }
  if (sweep >= Math.PI - 0.02) {
    return { ti: 0, tj: 0, arc: [], centre: null, radius: 0 };
  }
  const hit = intersect(
    add(node, scale(ni, i.halfWidth + radius)),
    di,
    sub(node, scale(nj, j.halfWidth + radius)),
    dj,
  );
  if (hit === null) return { ti: 0, tj: 0, arc: [], centre: null, radius: 0 };
  const c = add(add(node, scale(ni, i.halfWidth + radius)), scale(di, hit.t));
  const startPoint = sub(c, scale(ni, radius));
  const endPoint = add(c, scale(nj, radius));
  const a0 = Math.atan2(startPoint.z - c.z, startPoint.x - c.x);
  let a1 = Math.atan2(endPoint.z - c.z, endPoint.x - c.x);
  /* The kerb turns the short way round its centre. */
  while (a1 - a0 > Math.PI) a1 -= Math.PI * 2;
  while (a0 - a1 > Math.PI) a1 += Math.PI * 2;
  const steps = Math.max(
    2,
    Math.ceil((ROAD_GEOMETRY.cornerSteps * Math.abs(a1 - a0)) / (Math.PI / 2)),
  );
  const arc: P2[] = [];
  for (let k = 0; k <= steps; k += 1) {
    const a = a0 + ((a1 - a0) * k) / steps;
    arc.push(p2(c.x + Math.cos(a) * radius, c.z + Math.sin(a) * radius));
  }
  return { ti: hit.t, tj: hit.s, arc, centre: c, radius };
}

/** The cross-section's boundaries, from the left kerb, in metres right of centre. */
function bandOffsets(cls: RoadClass): number[] {
  const out = [-halfWidthOf(cls)];
  for (const band of cls.bands) out.push((out[out.length - 1] ?? 0) + band.width);
  return out;
}

function rect(a: P2, b: P2, width: number): P2[] {
  const d = normalise(sub(b, a));
  const n = scale(rightOf(d), width / 2);
  const a0 = sub(a, n);
  const a1 = add(a, n);
  const b0 = sub(b, n);
  const b1 = add(b, n);
  return [a0, b0, b1, a0, b1, a1];
}

/** Paint along a segment between two distances, at a fixed offset right of centre. */
function lineAlong(
  seg: { readonly centre: readonly P2[]; readonly s: readonly number[] },
  offset: number,
  from: number,
  to: number,
  width: number,
): P2[] {
  const { points, dirs } = resample(seg.centre, from, to, 1.0);
  const tris: P2[] = [];
  /* One piece for each straight run: cut every metre, paint was half the road's triangles. */
  const kept = bendsOf(points);
  for (let k = 1; k < kept.length; k += 1) {
    const from = kept[k - 1] ?? 0;
    const to = kept[k] ?? 0;
    const a = points[from];
    const b = points[to];
    const da = dirs[from];
    const db = dirs[to];
    if (!a || !b || !da || !db) continue;
    const pa = add(a, scale(rightOf(da), offset));
    const pb = add(b, scale(rightOf(db), offset));
    tris.push(...rect(pa, pb, width));
  }
  return tris;
}

/** An arrow pointing along `dir`, nose at `tip`. `turn` bends it: -1 left, 0 straight, 1 right. */
function arrow(tip: P2, dir: P2, turn: -1 | 0 | 1): P2[] {
  const { length: len, width } = MARKINGS.arrow;
  const r = rightOf(dir);
  /* `u` metres back from the nose, `v` metres to the driver's right. */
  const at = (u: number, v: number): P2 => add(tip, add(scale(dir, -u), scale(r, v)));
  const shaft = 0.3;
  const head = len * 0.3;
  if (turn === 0) {
    return [
      at(0, 0),
      at(head, -width / 2),
      at(head, width / 2),
      ...rect(at(head - 0.05, 0), at(len, 0), shaft),
    ];
  }
  /* A straight tail, a diagonal bend to one side, and the head at its end. */
  const elbow = at(len * 0.5, 0);
  const bendEnd = at(len * 0.32, turn * width * 0.5);
  const hd = normalise(sub(bendEnd, elbow));
  const hn = rightOf(hd);
  const nose = add(bendEnd, scale(hd, head * 0.8));
  return [
    ...rect(at(len, 0), at(len * 0.5 + shaft / 2, 0), shaft),
    ...rect(elbow, bendEnd, shaft),
    nose,
    add(bendEnd, scale(hn, -width * 0.42)),
    add(bendEnd, scale(hn, width * 0.42)),
  ];
}

/**
 * The painted bicycle of a cycle lane, lying along the lane with its front
 * wheel towards `dir`: two wheel rings, the frame, the seat and the bars,
 * as thin strokes (ref `intersection-cycle-lanes.png`).
 */
export function bicycleGlyph(centre: P2, dir: P2): P2[] {
  const { wheel, ring, base, stroke } = MARKINGS.cycleSymbol;
  const r = rightOf(dir);
  /* `u` metres forward along the lane, `v` metres to its right: the side view, laid flat. */
  const at = (u: number, v: number): P2 => add(centre, add(scale(dir, u), scale(r, v)));
  const tris: P2[] = [];
  const wheelAt = (u: number): void => {
    const steps = 14;
    for (let k = 0; k < steps; k += 1) {
      const a0 = (k / steps) * Math.PI * 2;
      const a1 = ((k + 1) / steps) * Math.PI * 2;
      const o0 = at(u + Math.cos(a0) * wheel, Math.sin(a0) * wheel);
      const o1 = at(u + Math.cos(a1) * wheel, Math.sin(a1) * wheel);
      const i0 = at(u + Math.cos(a0) * (wheel - ring), Math.sin(a0) * (wheel - ring));
      const i1 = at(u + Math.cos(a1) * (wheel - ring), Math.sin(a1) * (wheel - ring));
      tris.push(o0, o1, i1, o0, i1, i0);
    }
  };
  const rear = -base / 2;
  const front = base / 2;
  wheelAt(rear);
  wheelAt(front);
  /* Hub to crank, crank to seat post, the top tube, the fork, the saddle, the bars. */
  const crank = at(-0.05, 0);
  const seat = at(-0.22, -0.42);
  const head = at(front - 0.12, -0.44);
  tris.push(
    ...rect(at(rear, 0), crank, stroke),
    ...rect(at(rear, 0), seat, stroke),
    ...rect(crank, seat, stroke),
    ...rect(seat, head, stroke),
    ...rect(crank, head, stroke),
    ...rect(head, at(front, 0), stroke),
    ...rect(at(-0.34, -0.5), at(-0.1, -0.5), stroke * 1.4),
    ...rect(head, at(front - 0.2, -0.6), stroke),
  );
  return tris;
}

/** A give-way triangle, point towards the junction. */
function giveWayTriangle(tip: P2, dir: P2): P2[] {
  const r = rightOf(dir);
  const len = 3.0;
  const w = 1.25;
  const base = add(tip, scale(dir, -len));
  return [tip, add(base, scale(r, -w / 2)), add(base, scale(r, w / 2))];
}

export function layoutRoads(network: RoadNetwork): RoadLayout {
  const nodes = new Map(network.nodes.map((n) => [n.id, n] as const));
  const centres = new Map(network.segments.map((s) => [s.id, rawCentre(s, nodes)] as const));

  /* Every arm at every node, by heading. */
  const arms = new Map<string, Arm[]>();
  for (const segment of network.segments) {
    const line = centres.get(segment.id) ?? [];
    const cls = ROAD_CLASSES[segment.classId];
    for (const starts of [true, false]) {
      const nodeId = starts ? segment.from : segment.to;
      const a = starts ? line[0] : line[line.length - 1];
      const b = starts ? line[1] : line[line.length - 2];
      if (!a || !b) continue;
      const list = arms.get(nodeId) ?? [];
      list.push({
        segment,
        starts,
        heading: Math.atan2(b.z - a.z, b.x - a.x),
        halfWidth: halfWidthOf(cls),
        cls,
      });
      arms.set(nodeId, list);
    }
  }

  const kerbs: KerbRun[] = [];
  const junctions: JunctionFootprint[] = [];
  const fixtures: RoadFixture[] = [];
  const gates: GateRecord[] = [];
  const boxes: { readonly node: RoadNode; readonly mouths: P2[] }[] = [];
  /* How far each segment end is set back from its node. */
  const setback = new Map<string, number>();
  const key = (segmentId: string, starts: boolean): string => `${segmentId}:${starts ? 'a' : 'b'}`;

  /**
   * A cul-de-sac's turning head: a circle of kerb round the node, the street
   * entering it where its kerbs meet the circle, the footway outside it.
   */
  const turningHead = (node: RoadNode, arm: Arm): void => {
    const c = p2(node.x, node.z);
    const radius = Math.max(arm.halfWidth + 2, node.head ?? TURNING_HEAD.radius);
    const hw = arm.halfWidth;
    /*
     * A fillet each side eases the street's kerb into the circle: a small
     * arc tangent to the kerb line and to the head, so the footway bends
     * round instead of meeting the circle at a corner.
     */
    const rf = TURNING_HEAD.fillet;
    const t = Math.sqrt((radius + rf) ** 2 - (hw + rf) ** 2);
    setback.set(key(arm.segment.id, arm.starts), t);
    const d = along(arm.heading);
    const n = rightOf(d);
    const arcAbout = (centre: P2, r: number, a0: number, a1: number, steps: number): P2[] =>
      Array.from({ length: steps + 1 }, (_, k) => {
        const a = a0 + ((a1 - a0) * k) / steps;
        return p2(centre.x + Math.cos(a) * r, centre.z + Math.sin(a) * r);
      });
    const angleOf = (from: P2, to: P2): number => Math.atan2(to.z - from.z, to.x - from.x);
    const shortWay = (a0: number, a1: number): number => {
      let x = a1;
      while (x - a0 > Math.PI) x -= Math.PI * 2;
      while (a0 - x > Math.PI) x += Math.PI * 2;
      return x;
    };
    const fillets = ([1, -1] as const).map((side) => {
      const f = add(add(c, scale(d, t)), scale(n, side * (hw + rf)));
      const edge = add(add(c, scale(d, t)), scale(n, side * hw));
      const touch = add(c, scale(normalise(sub(f, c)), radius));
      const a0 = angleOf(f, edge);
      const pts = arcAbout(f, rf, a0, shortWay(a0, angleOf(f, touch)), 6);
      return { f, pts };
    });
    const [right, left] = fillets;
    if (!right || !left) return;
    const from = angleOf(c, right.pts[right.pts.length - 1] ?? c);
    let to = angleOf(c, left.pts[left.pts.length - 1] ?? c);
    while (to <= from) to += Math.PI * 2;
    const ring = arcAbout(
      c,
      radius,
      from,
      to,
      Math.ceil((TURNING_HEAD.steps * (to - from)) / (Math.PI * 2)),
    );
    junctions.push({
      id: node.id,
      centre: c,
      outline: [...right.pts, ...ring.slice(1, -1), ...[...left.pts].reverse()],
      control: node.control,
      arms: [{ segmentId: arm.segment.id, heading: arm.heading }],
    });
    const run = (
      id: string,
      points: P2[],
      centre: P2,
      r: number,
      convex: boolean,
      ends: readonly [P2, P2],
    ): KerbRun => ({
      id,
      points,
      outward: points.map((p, k) =>
        k === 0
          ? ends[0]
          : k === points.length - 1
            ? ends[1]
            : normalise(convex ? sub(p, centre) : sub(centre, p)),
      ),
      centre,
      radius: r,
      s: cumulative(points),
      drops: [],
      pavement: arm.cls.pavement,
      verge: arm.cls.verge,
      island: false,
      convex,
    });
    const radialAt = (p: P2): P2 => normalise(sub(p, c));
    const rEnd = right.pts[right.pts.length - 1] ?? c;
    const lEnd = left.pts[left.pts.length - 1] ?? c;
    kerbs.push(run(`${node.id}-head-in-a`, right.pts, right.f, rf, false, [n, radialAt(rEnd)]));
    kerbs.push(run(`${node.id}-head`, ring, c, radius, true, [radialAt(rEnd), radialAt(lEnd)]));
    kerbs.push(
      run(`${node.id}-head-in-b`, [...left.pts].reverse(), left.f, rf, false, [
        radialAt(lEnd),
        scale(n, -1),
      ]),
    );
    /* A manhole in the head, off-centre, where the drains meet. */
    fixtures.push({ kind: 'manhole', x: c.x - d.x * 2, z: c.z - d.z * 2, rot: 0 });
  };

  for (const node of network.nodes) {
    const list = (arms.get(node.id) ?? []).sort((p, q) => p.heading - q.heading);
    const only = list[0];
    if (list.length === 1 && only && node.head !== undefined) {
      turningHead(node, only);
      continue;
    }
    if (list.length < 2) continue;
    const at = p2(node.x, node.z);
    const corners = list.map((arm, idx) =>
      cornerBetween(at, arm, list[(idx + 1) % list.length] ?? arm),
    );
    const back = list.map((_arm, idx) => {
      const mine = corners[idx]?.ti ?? 0;
      const before = corners[(idx - 1 + list.length) % list.length]?.tj ?? 0;
      return Math.max(mine, before, 0);
    });
    list.forEach((arm, idx) => setback.set(key(arm.segment.id, arm.starts), back[idx] ?? 0));

    const outline: P2[] = [];
    list.forEach((arm, idx) => {
      const d = along(arm.heading);
      const n = rightOf(d);
      const mouth = add(at, scale(d, back[idx] ?? 0));
      const rightMouth = sub(mouth, scale(n, arm.halfWidth));
      const leftMouth = add(mouth, scale(n, arm.halfWidth));
      outline.push(rightMouth, leftMouth);
      const corner = corners[idx];
      const next = list[(idx + 1) % list.length];
      if (!corner || !next) return;
      const nd = along(next.heading);
      const nn = rightOf(nd);
      const nextMouth = add(at, scale(nd, back[(idx + 1) % list.length] ?? 0));
      const nextRight = sub(nextMouth, scale(nn, next.halfWidth));
      const run: P2[] = [leftMouth];
      for (const point of corner.arc) {
        const last = run[run.length - 1];
        if (!last || distance(last, point) > 0.01) run.push(point);
      }
      const last = run[run.length - 1];
      if (!last || distance(last, nextRight) > 0.01) run.push(nextRight);
      outline.push(...run.slice(1, -1));
      const outward = run.map((point, k) => {
        if (corner.centre && k > 0 && k < run.length - 1) {
          return normalise(sub(corner.centre, point));
        }
        /* A square outside corner: the sum of the two kerbs' normals, so an
           offset of the run meets itself exactly at the mitre. */
        if (!corner.centre && k > 0 && k < run.length - 1) return sub(n, nn);
        return k === 0 ? n : scale(nn, -1);
      });
      if (corner.centre) {
        /* The lead-in points belong to the arc's circle as well, as tangents. */
        outward[0] = n;
        outward[outward.length - 1] = scale(nn, -1);
      }
      kerbs.push({
        id: `${node.id}-corner-${idx}`,
        points: run,
        outward,
        centre: corner.centre,
        radius: corner.radius,
        s: cumulative(run),
        drops: [],
        pavement: Math.min(arm.cls.pavement, next.cls.pavement),
        verge: Math.min(arm.cls.verge, next.cls.verge),
        island: false,
      });
    });
    if (node.box) {
      boxes.push({
        node,
        mouths: list.flatMap((arm, idx) => {
          const d = along(arm.heading);
          const n = rightOf(d);
          const mouth = add(at, scale(d, back[idx] ?? 0));
          return [sub(mouth, scale(n, arm.halfWidth)), add(mouth, scale(n, arm.halfWidth))];
        }),
      });
    }
    fixtures.push({ kind: 'manhole', x: at.x + 2.2, z: at.z - 1.6, rot: 0 });
    junctions.push({
      id: node.id,
      centre: at,
      outline,
      control: node.control,
      arms: list.map((arm) => ({ segmentId: arm.segment.id, heading: arm.heading })),
    });
  }

  const segments: ResolvedSegment[] = [];
  const paint: Paint[] = [];
  let paintIndex = 0;
  const wearOf = (cls: RoadClass, harder: number): number =>
    Math.min(
      0.95,
      harder * cls.wear * MARKINGS.wearScale * (0.6 + 0.8 * hash01(network.seed, paintIndex++)),
    );
  const push = (colour: Paint['colour'], tris: P2[], cls: RoadClass, harder = 1): void => {
    if (tris.length > 0) paint.push({ colour, tris, wear: wearOf(cls, harder) });
  };

  for (const segment of network.segments) {
    const cls = ROAD_CLASSES[segment.classId];
    const raw = centres.get(segment.id) ?? [];
    const rawLength = cumulative(raw)[raw.length - 1] ?? 0;
    const s0 = setback.get(key(segment.id, true)) ?? 0;
    const s1 = rawLength - (setback.get(key(segment.id, false)) ?? 0);
    const { points, dirs } = resample(raw, s0, s1, segment.sampleM ?? ROAD_GEOMETRY.curveStep);
    const s = cumulative(points);
    const len = s[s.length - 1] ?? 0;
    const offsets = bandOffsets(cls);
    const half = halfWidthOf(cls);

    const bands: BandStrip[] = cls.bands.map((band, b) => ({
      band,
      left: points.map((pt, k) => add(pt, scale(rightOf(dirs[k] ?? p2(1, 0)), offsets[b] ?? 0))),
      right: points.map((pt, k) =>
        add(pt, scale(rightOf(dirs[k] ?? p2(1, 0)), offsets[b + 1] ?? 0)),
      ),
      s,
    }));

    /* Crossings: one at each signalled end, and the segment's own. */
    const fromNode = nodes.get(segment.from);
    const toNode = nodes.get(segment.to);
    const zebra = MARKINGS.zebra.length;
    const crossings: { from: number; to: number }[] = [];
    if (fromNode?.control === 'signals')
      crossings.push({ from: CROSSING.fromMouth, to: CROSSING.fromMouth + zebra });
    if (toNode?.control === 'signals') {
      crossings.push({ from: len - CROSSING.fromMouth - zebra, to: len - CROSSING.fromMouth });
    }
    for (const c of segment.crossings)
      crossings.push({ from: c.along - zebra / 2, to: c.along + zebra / 2 });

    const resolved: ResolvedSegment = {
      id: segment.id,
      cls,
      centre: points,
      dirs,
      s,
      length: len,
      halfWidth: half,
      bands,
      crossings,
    };
    segments.push(resolved);

    /* The two kerbs, footway outwards. Medians get kerbs of their own. */
    const drivewayDrops = (side: 'left' | 'right'): KerbDrop[] =>
      (segment.driveways ?? [])
        .filter((d) => d.side === side)
        .map((d) => ({ from: d.along - d.width / 2, to: d.along + d.width / 2, kind: 'driveway' }));
    const edge = (offset: number, sign: 1 | -1, id: string, island: boolean): KerbRun => ({
      id,
      points: points.map((pt, k) => add(pt, scale(rightOf(dirs[k] ?? p2(1, 0)), offset))),
      outward: dirs.map((d) => scale(rightOf(d), sign)),
      centre: null,
      radius: 0,
      s,
      drops: island
        ? []
        : [
            ...crossings.map((c): KerbDrop => ({ from: c.from, to: c.to, kind: 'crossing' })),
            ...drivewayDrops(sign < 0 ? 'left' : 'right'),
          ],
      pavement: island ? 0 : cls.pavement,
      verge: island ? 0 : cls.verge,
      parking: island ? 0 : parkingBeside(cls, sign),
      island,
    });
    kerbs.push(edge(-half, -1, `${segment.id}-left`, false));
    kerbs.push(edge(half, 1, `${segment.id}-right`, false));
    cls.bands.forEach((band, b) => {
      if (band.kind !== 'median') return;
      const nose = CROSSING.fromMouth + MARKINGS.zebra.length + 1;
      const trimmed = (offset: number, sign: 1 | -1, id: string): KerbRun => {
        const r = resample(points, nose, len - nose, ROAD_GEOMETRY.curveStep);
        return {
          id,
          points: r.points.map((pt, k) => add(pt, scale(rightOf(r.dirs[k] ?? p2(1, 0)), offset))),
          outward: r.dirs.map((d) => scale(rightOf(d), sign)),
          centre: null,
          radius: 0,
          s: cumulative(r.points),
          drops: [],
          pavement: 0,
          verge: (band.width - 2 * KERB.width) / 2,
          island: true,
        };
      };
      kerbs.push(trimmed(offsets[b] ?? 0, 1, `${segment.id}-median-a`));
      kerbs.push(trimmed(offsets[b + 1] ?? 0, -1, `${segment.id}-median-b`));
    });

    /* Paint. */
    /* Where the two directions meet, whichever side traffic keeps to. */
    const firstAgainst = cls.bands.findIndex(
      (band, b) => b > 0 && band.flow !== 0 && cls.bands[b - 1]?.flow === -band.flow,
    );
    const approachA = fromNode?.control === 'signals' || fromNode?.control === 'give-way';
    const approachB = toNode?.control === 'signals' || toNode?.control === 'give-way';
    const stopA = approachA
      ? crossings.length > 0 && fromNode?.control === 'signals'
        ? CROSSING.fromMouth + zebra + MARKINGS.stopBack
        : 0.6
      : 0;
    const stopB = approachB
      ? toNode?.control === 'signals'
        ? CROSSING.fromMouth + zebra + MARKINGS.stopBack
        : 0.6
      : 0;

    if (firstAgainst > 0) {
      const offset = offsets[firstAgainst] ?? 0;
      const solidA = approachA ? stopA + MARKINGS.approachSolid : 0;
      const solidB = approachB ? len - stopB - MARKINGS.approachSolid : len;
      if (cls.centreLine === 'dashed') {
        const { dash, gap, width } = MARKINGS.centre;
        const pitch = dash + gap;
        const usable = solidB - solidA;
        const count = Math.floor((usable + gap) / pitch);
        const startAt = solidA + (usable - (count * pitch - gap)) / 2;
        for (let k = 0; k < count; k += 1) {
          push(
            'white',
            lineAlong(resolved, offset, startAt + k * pitch, startAt + k * pitch + dash, width),
            cls,
          );
        }
        if (approachA && solidA > stopA)
          push('white', lineAlong(resolved, offset, stopA, solidA, width), cls);
        if (approachB && solidB < len - stopB)
          push('white', lineAlong(resolved, offset, solidB, len - stopB, width), cls);
      } else if (cls.centreLine === 'solid' || cls.centreLine === 'double') {
        const from = stopA;
        const to = len - stopB;
        const { width } = MARKINGS.centre;
        const pair = cls.centreLine === 'double' ? [-0.12, 0.12] : [0];
        for (const d of pair) push('white', lineAlong(resolved, offset + d, from, to, width), cls);
      }
    }

    cls.bands.forEach((band, b) => {
      const next = cls.bands[b + 1];
      const offset = offsets[b + 1] ?? 0;
      if (!next) return;
      /* Lane divider between two running lanes the same way. */
      if (band.kind === 'running' && next.kind === 'running' && band.flow === next.flow) {
        const { dash, gap, width } = MARKINGS.lane;
        for (let at = stopA + 4; at + dash < len - stopB - 4; at += dash + gap) {
          push('white', lineAlong(resolved, offset, at, at + dash, width), cls);
        }
      }
      /* A solid edge where traffic meets a cycle lane. */
      if ((band.kind === 'cycle') !== (next.kind === 'cycle')) {
        push('white', lineAlong(resolved, offset, stopA, len - stopB, MARKINGS.edge.width), cls);
      }
    });

    /* Cycle lanes are coloured asphalt, with a painted bicycle after each
       junction and at a steady pitch, facing the way the lane runs. */
    cls.bands.forEach((band, b) => {
      if (band.kind !== 'cycle') return;
      const mid = ((offsets[b] ?? 0) + (offsets[b + 1] ?? 0)) / 2;
      push('cycle', lineAlong(resolved, mid, 0, len, band.width - 0.02), cls);
      const { pitch, fromEnd } = MARKINGS.cycleSymbol;
      const free = (at: number): boolean =>
        crossings.every((c) => at < c.from - 1.5 || at > c.to + 1.5) &&
        at > stopA + 1.5 &&
        at < len - stopB - 1.5;
      const marks = new Set<number>();
      const first = band.flow >= 0 ? fromEnd : len - fromEnd;
      const stepDir = band.flow >= 0 ? 1 : -1;
      for (let at = first; at > 0 && at < len; at += stepDir * pitch) marks.add(at);
      for (const at of marks) {
        if (!free(at)) continue;
        const r = resample(points, at, at + 0.01, 1);
        const centre = r.points[0];
        const along = r.dirs[0];
        if (centre === undefined || along === undefined) continue;
        const facing = band.flow >= 0 ? along : scale(along, -1);
        push('white', bicycleGlyph(add(centre, scale(rightOf(along), mid)), facing), cls);
      }
    });

    /* Zebra bars, along the road, repeated across it. */
    for (const crossing of crossings) {
      const { bar, gap, wear } = MARKINGS.zebra;
      const across = half * 2;
      const count = Math.floor((across + gap) / (bar + gap));
      const first = -((count * (bar + gap) - gap) / 2) + bar / 2;
      for (let k = 0; k < count; k += 1) {
        push(
          'white',
          lineAlong(resolved, first + k * (bar + gap), crossing.from, crossing.to, bar),
          cls,
          wear,
        );
      }
    }

    /* Stop lines and give-way lines across the approach lanes. */
    const approachLine = (atEnd: boolean, control: RoadNode['control']): void => {
      const inbound = atEnd ? 1 : -1;
      const where = atEnd ? len - stopB : stopA;
      cls.bands.forEach((band, b) => {
        if (band.flow !== inbound) return;
        const lo = offsets[b] ?? 0;
        const hi = offsets[b + 1] ?? 0;
        const { at, dir } = (() => {
          const r = resample(points, where, where + 0.01, 1);
          return { at: r.points[0] ?? p2(0, 0), dir: r.dirs[0] ?? p2(1, 0) };
        })();
        const n = rightOf(dir);
        const a = add(at, scale(n, lo));
        const c = add(at, scale(n, hi));
        if (control === 'signals') {
          const w = MARKINGS.stopLine.width;
          const shift = scale(dir, atEnd ? -w / 2 : w / 2);
          push('white', rect(add(a, shift), add(c, shift), w), cls);
        } else {
          const { dash, gap, width } = MARKINGS.giveWay;
          const span = hi - lo;
          for (let t = 0; t + dash <= span; t += dash + gap) {
            const shift = scale(dir, atEnd ? -width / 2 : width / 2);
            push(
              'white',
              rect(add(add(a, scale(n, t)), shift), add(add(a, scale(n, t + dash)), shift), width),
              cls,
            );
          }
          if (band.kind === 'running') {
            const towards = atEnd ? dir : scale(dir, -1);
            const mid = add(at, scale(n, (lo + hi) / 2));
            push('white', giveWayTriangle(add(mid, scale(towards, -2.5)), towards), cls);
          }
        }
        if (control === 'signals' && band.kind === 'running') {
          const towards = atEnd ? dir : scale(dir, -1);
          const mid = add(at, scale(n, (lo + hi) / 2));
          const tip = add(mid, scale(towards, -MARKINGS.arrow.back));
          const inboundRunning = cls.bands
            .map((x, idx) => (x.kind === 'running' && x.flow === inbound ? idx : -1))
            .filter((idx) => idx >= 0);
          /* The lane nearest the kerb traffic keeps to, which turns towards
             it: keeping left, the lowest band going along and the highest
             coming back; keeping right, the other way round. */
          const lowest = (DRIVE_SIDE === 'left') === atEnd;
          const kerbLane = lowest ? Math.min(...inboundRunning) : Math.max(...inboundRunning);
          const kerbTurn: -1 | 1 = DRIVE_SIDE === 'left' ? -1 : 1;
          const turn: -1 | 0 | 1 = inboundRunning.length > 1 && b === kerbLane ? kerbTurn : 0;
          push('white', arrow(tip, towards, turn), cls);
        }
      });
    };
    if (toNode && approachB) approachLine(true, toNode.control);
    if (fromNode && approachA) approachLine(false, fromNode.control);

    /* Gullies in the gutter, kept off crossings, driveways and the ends. */
    for (const run of kerbs.filter(
      (k) => k.id === `${segment.id}-left` || k.id === `${segment.id}-right`,
    )) {
      const clear = DRAINAGE.gullyClear;
      for (let at = DRAINAGE.gullySpacing / 2; at < len - clear; at += DRAINAGE.gullySpacing) {
        if (run.drops.some((d) => at > d.from - clear && at < d.to + clear)) continue;
        const { points: pp, dirs: dd } = resample(run.points, at, at + 0.01, 1);
        const p = pp[0];
        const d = dd[0];
        const k = run.outward[0];
        if (!p || !d || !k) continue;
        const out = scale(rightOf(d), Math.sign(k.x * rightOf(d).x + k.z * rightOf(d).z) || 1);
        const c = sub(p, scale(out, DRAINAGE.gully.width / 2 + 0.03));
        fixtures.push({ kind: 'gully', x: c.x, z: c.z, rot: -Math.atan2(d.z, d.x) });
      }
    }
    /* Manholes down the middle of alternate running lanes. */
    const runningLanes = cls.bands
      .map((band, b) =>
        band.kind === 'running' ? ((offsets[b] ?? 0) + (offsets[b + 1] ?? 0)) / 2 : null,
      )
      .filter((v): v is number => v !== null);
    let lane = 0;
    for (let at = DRAINAGE.manholeSpacing * 0.6; at < len - 6; at += DRAINAGE.manholeSpacing) {
      const offset = runningLanes[lane % Math.max(1, runningLanes.length)] ?? 0;
      lane += 1;
      if (crossings.some((c) => at > c.from - 2 && at < c.to + 2)) continue;
      const { points: pp, dirs: dd } = resample(points, at, at + 0.01, 1);
      const p = pp[0];
      const d = dd[0];
      if (!p || !d) continue;
      const c = add(p, scale(rightOf(d), offset));
      fixtures.push({ kind: 'manhole', x: c.x, z: c.z, rot: 0 });
    }

    /* Kerbside paint: marked bays, double yellows, loading boxes. */
    const parkingIndex = (side: 'left' | 'right'): number => {
      const idx = side === 'left' ? 0 : cls.bands.length - 1;
      return cls.bands[idx]?.kind === 'parking' ? idx : -1;
    };
    const zones = [...(segment.zones ?? [])];
    if (cls.markedBays) {
      for (const side of ['left', 'right'] as const) {
        if (parkingIndex(side) < 0) continue;
        const blocked = [
          { from: 0, to: 10 },
          { from: len - 10, to: len },
          ...crossings.map((c) => ({ from: c.from - 6, to: c.to + 6 })),
          ...(segment.driveways ?? [])
            .filter((d) => d.side === side)
            .map((d) => ({ from: d.along - d.width / 2 - 1, to: d.along + d.width / 2 + 1 })),
          ...zones.filter((z) => z.side === side).map((z) => ({ from: z.from, to: z.to })),
        ].sort((a, b) => a.from - b.from);
        let cursor = 0;
        for (const block of blocked) {
          if (block.from > cursor + MARKINGS.bay.length)
            zones.push({ from: cursor, to: block.from, side, kind: 'bays' });
          if (block.from > 0 && block.to < len && block.to - block.from < 30) {
            zones.push({
              from: Math.max(0, block.from),
              to: Math.min(len, block.to),
              side,
              kind: 'no-waiting',
            });
          }
          cursor = Math.max(cursor, block.to);
        }
        if (len - cursor > MARKINGS.bay.length)
          zones.push({ from: cursor, to: len, side, kind: 'bays' });
      }
    }
    for (const zone of zones) {
      const sign = zone.side === 'left' ? -1 : 1;
      const kerbAt = sign * half;
      const pIdx = parkingIndex(zone.side);
      const bandW = pIdx >= 0 ? (cls.bands[pIdx]?.width ?? 2.4) : 2.4;
      const inner = kerbAt - sign * bandW;
      if (zone.kind === 'no-waiting') {
        const { width, gap, fromKerb } = MARKINGS.noWaiting;
        for (const k of [0, 1]) {
          const off = kerbAt - sign * (fromKerb + width / 2 + k * (width + gap));
          push('yellow', lineAlong(resolved, off, zone.from, zone.to, width), cls);
        }
      } else if (zone.kind === 'loading') {
        const w = MARKINGS.loading.width;
        push('yellow', lineAlong(resolved, inner + (sign * w) / 2, zone.from, zone.to, w), cls);
        for (const at of [zone.from + w / 2, zone.to - w / 2]) {
          const { points: pp, dirs: dd } = resample(points, at, at + 0.01, 1);
          const p = pp[0];
          const d = dd[0];
          if (!p || !d) continue;
          const r = rightOf(d);
          push(
            'yellow',
            rect(add(p, scale(r, kerbAt - sign * 0.2)), add(p, scale(r, inner)), w),
            cls,
          );
        }
      } else {
        const { length: bay, width } = MARKINGS.bay;
        push(
          'white',
          lineAlong(resolved, inner + (sign * width) / 2, zone.from, zone.to, width),
          cls,
        );
        const count = Math.floor((zone.to - zone.from) / bay);
        for (let k = 0; k <= count; k += 1) {
          const at = zone.from + k * bay;
          const { points: pp, dirs: dd } = resample(points, at, at + 0.01, 1);
          const p = pp[0];
          const d = dd[0];
          if (!p || !d) continue;
          const r = rightOf(d);
          push(
            'white',
            rect(
              add(p, scale(r, inner)),
              add(p, scale(r, inner + sign * MARKINGS.bay.tick)),
              width,
            ),
            cls,
          );
        }
      }
    }

    /* A gated entry: a give-way line, a barrier, a slot for the guardhouse. */
    if (segment.gate) {
      const at = segment.gate.along;
      const { points: pp, dirs: dd } = resample(points, at, at + 0.01, 1);
      const p = pp[0];
      const d = dd[0];
      if (p && d) {
        const r = rightOf(d);
        const sign = segment.gate.side === 'left' ? -1 : 1;
        const post = add(p, scale(r, sign * (half + KERB.width / 2)));
        const { dash, gap, width } = MARKINGS.giveWay;
        for (let t = -half; t + dash <= half; t += dash + gap) {
          const a = add(add(p, scale(d, -1.5)), scale(r, t));
          push('white', rect(a, add(a, scale(r, dash)), width), cls);
        }
        const behind = KERB.width + cls.verge + cls.pavement + GATE.house.depth / 2 + 0.4;
        const house = add(add(p, scale(r, sign * (half + behind))), scale(d, 2));
        gates.push({
          id: `${segment.id}-gate`,
          post,
          armHeading: Math.atan2(-r.z * sign, -r.x * sign),
          armLength: half * 2 - 0.4,
          house: {
            x: house.x,
            z: house.z,
            rot: -Math.atan2(d.z, d.x),
            width: GATE.house.width,
            depth: GATE.house.depth,
          },
        });
      }
    }
  }

  for (const box of boxes) {
    const cls = ROAD_CLASSES.main;
    const { width, pitch, border } = MARKINGS.hatch;
    const ring = box.mouths;
    for (let k = 0; k < ring.length; k += 1) {
      const a = ring[k];
      const b = ring[(k + 1) % ring.length];
      if (a && b && distance(a, b) > 0.3) push('yellow', rect(a, b, border), cls);
    }
    const cx = ring.reduce((t, p) => t + p.x, 0) / ring.length;
    const cz = ring.reduce((t, p) => t + p.z, 0) / ring.length;
    const reach = Math.max(...ring.map((p) => distance(p, p2(cx, cz))));
    for (const dir of [p2(Math.SQRT1_2, Math.SQRT1_2), p2(Math.SQRT1_2, -Math.SQRT1_2)]) {
      const across = rightOf(dir);
      for (let t = -reach; t <= reach; t += pitch) {
        const base = add(p2(cx, cz), scale(across, t));
        const clipped = clipToConvex(base, dir, ring);
        if (clipped && clipped.t1 - clipped.t0 > 0.5) {
          push(
            'yellow',
            rect(add(base, scale(dir, clipped.t0)), add(base, scale(dir, clipped.t1)), width),
            cls,
          );
        }
      }
    }
  }

  return { network, segments, junctions, kerbs, paint, fixtures, gates };
}

/**
 * Where a line `base + t*dir` lies inside a convex polygon, as a range of t.
 * The polygon may wind either way.
 */
function clipToConvex(
  base: P2,
  dir: P2,
  ring: readonly P2[],
): { readonly t0: number; readonly t1: number } | null {
  const cx = ring.reduce((t, p) => t + p.x, 0) / ring.length;
  const cz = ring.reduce((t, p) => t + p.z, 0) / ring.length;
  let t0 = -Infinity;
  let t1 = Infinity;
  for (let k = 0; k < ring.length; k += 1) {
    const a = ring[k];
    const b = ring[(k + 1) % ring.length];
    if (!a || !b || distance(a, b) < 1e-6) continue;
    let n = rightOf(normalise(sub(b, a)));
    /* Point the edge normal inward. */
    if (n.x * (cx - a.x) + n.z * (cz - a.z) < 0) n = scale(n, -1);
    const denom = n.x * dir.x + n.z * dir.z;
    const num = n.x * (base.x - a.x) + n.z * (base.z - a.z);
    if (Math.abs(denom) < 1e-9) {
      if (num < 0) return null;
      continue;
    }
    const t = -num / denom;
    if (denom > 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
  }
  return t0 < t1 ? { t0, t1 } : null;
}

/** Kerb height at a point along a run, with its drops and their ramps. */
export function kerbHeightAt(run: KerbRun, s: number): number {
  let h: number = KERB.height;
  for (const drop of run.drops) {
    const ramp = KERB.dropRamp;
    const into = Math.min(s - (drop.from - ramp), drop.to + ramp - s);
    if (into <= 0) continue;
    const f = Math.min(1, into / ramp);
    const low = drop.kind === 'driveway' ? KERB.drivewayHeight : KERB.droppedHeight;
    h = Math.min(h, KERB.height + (low - KERB.height) * f);
  }
  return h;
}

/** Offset a kerb run's points towards the footway, folding arcs safely about their centre. */
export function offsetRun(run: KerbRun, by: number): P2[] {
  return run.points.map((point, k) => {
    const out = run.outward[k] ?? p2(0, 0);
    if (run.centre && (run.convex || (k > 0 && k < run.points.length - 1))) {
      const toCentre = sub(run.centre, point);
      const room = run.convex ? run.radius + by : Math.max(0.05, run.radius - by);
      return add(run.centre, scale(normalise(scale(toCentre, -1)), room));
    }
    return add(point, scale(out, by));
  });
}
