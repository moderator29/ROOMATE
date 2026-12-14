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
  KERB,
  MARKINGS,
  ROAD_CLASSES,
  ROAD_GEOMETRY,
  type CrossBand,
  type RoadClass,
  type RoadNetwork,
  type RoadNode,
  type RoadSegment,
} from '@roomate/content';
import {
  add,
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
  /** A planted median's kerb: no footway behind it, only the island. */
  readonly island: boolean;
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
}

interface Arm {
  readonly segment: RoadSegment;
  /** True when the segment starts at this node. */
  readonly starts: boolean;
  readonly heading: number;
  readonly halfWidth: number;
  readonly cls: RoadClass;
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
  for (let k = 1; k < points.length; k += 1) {
    const a = points[k - 1];
    const b = points[k];
    const da = dirs[k - 1];
    const db = dirs[k];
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
  /* How far each segment end is set back from its node. */
  const setback = new Map<string, number>();
  const key = (segmentId: string, starts: boolean): string => `${segmentId}:${starts ? 'a' : 'b'}`;

  for (const node of network.nodes) {
    const list = (arms.get(node.id) ?? []).sort((p, q) => p.heading - q.heading);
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
  const wearOf = (cls: RoadClass): number =>
    Math.min(
      0.95,
      cls.wear * MARKINGS.wearScale * (0.6 + 0.8 * hash01(network.seed, paintIndex++)),
    );
  const push = (colour: Paint['colour'], tris: P2[], cls: RoadClass): void => {
    if (tris.length > 0) paint.push({ colour, tris, wear: wearOf(cls) });
  };

  for (const segment of network.segments) {
    const cls = ROAD_CLASSES[segment.classId];
    const raw = centres.get(segment.id) ?? [];
    const rawLength = cumulative(raw)[raw.length - 1] ?? 0;
    const s0 = setback.get(key(segment.id, true)) ?? 0;
    const s1 = rawLength - (setback.get(key(segment.id, false)) ?? 0);
    const { points, dirs } = resample(raw, s0, s1, ROAD_GEOMETRY.curveStep);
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
    const edge = (offset: number, sign: 1 | -1, id: string, island: boolean): KerbRun => ({
      id,
      points: points.map((pt, k) => add(pt, scale(rightOf(dirs[k] ?? p2(1, 0)), offset))),
      outward: dirs.map((d) => scale(rightOf(d), sign)),
      centre: null,
      radius: 0,
      s,
      drops: island ? [] : crossings.map((c) => ({ from: c.from, to: c.to })),
      pavement: island ? 0 : cls.pavement,
      verge: island ? 0 : cls.verge,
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
    const firstAgainst = cls.bands.findIndex((band) => band.flow === -1);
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

    if (firstAgainst > 0 && cls.bands[firstAgainst - 1]?.flow === 1) {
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

    /* Cycle lanes are coloured asphalt. */
    cls.bands.forEach((band, b) => {
      if (band.kind !== 'cycle') return;
      const mid = ((offsets[b] ?? 0) + (offsets[b + 1] ?? 0)) / 2;
      push('cycle', lineAlong(resolved, mid, 0, len, band.width - 0.02), cls);
    });

    /* Zebra bars, along the road, repeated across it. */
    for (const crossing of crossings) {
      const { bar, gap } = MARKINGS.zebra;
      const across = half * 2;
      const count = Math.floor((across + gap) / (bar + gap));
      const first = -((count * (bar + gap) - gap) / 2) + bar / 2;
      for (let k = 0; k < count; k += 1) {
        push(
          'white',
          lineAlong(resolved, first + k * (bar + gap), crossing.from, crossing.to, bar),
          cls,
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
          /* The lane nearest the driver's left kerb: the lowest band going along, the highest coming back. */
          const kerbLane = atEnd ? Math.min(...inboundRunning) : Math.max(...inboundRunning);
          const turn: -1 | 0 | 1 = inboundRunning.length > 1 && b === kerbLane ? -1 : 0;
          push('white', arrow(tip, towards, turn), cls);
        }
      });
    };
    if (toNode && approachB) approachLine(true, toNode.control);
    if (fromNode && approachA) approachLine(false, fromNode.control);
  }

  return { network, segments, junctions, kerbs, paint };
}

/** Kerb height at a point along a run, with its drops and their ramps. */
export function kerbHeightAt(run: KerbRun, s: number): number {
  let h: number = KERB.height;
  for (const drop of run.drops) {
    const ramp = KERB.dropRamp;
    const into = Math.min(s - (drop.from - ramp), drop.to + ramp - s);
    if (into <= 0) continue;
    const f = Math.min(1, into / ramp);
    h = Math.min(h, KERB.height + (KERB.droppedHeight - KERB.height) * f);
  }
  return h;
}

/** Offset a kerb run's points towards the footway, folding arcs safely about their centre. */
export function offsetRun(run: KerbRun, by: number): P2[] {
  return run.points.map((point, k) => {
    const out = run.outward[k] ?? p2(0, 0);
    if (run.centre && k > 0 && k < run.points.length - 1) {
      const toCentre = sub(run.centre, point);
      const room = Math.max(0.05, run.radius - by);
      return add(run.centre, scale(normalise(scale(toCentre, -1)), room));
    }
    return add(point, scale(out, by));
  });
}
