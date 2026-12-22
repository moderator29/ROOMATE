/**
 * The line a taxi is drawn along: the roads of the plan, joined where they
 * cross and where one ends beside another. A picture of the trip only; fares
 * and times never come from it.
 *
 * The roads are tied together once, on the first trip drawn, and kept.
 */

import type { CityPoint, DrawnRoad } from './types.ts';

/** A road ending this near another runs into it. */
const JOIN_M = 130;
/** A door may stand this far from the nearest road on the plan. */
const KERB_REACH_M = 200;

interface Line {
  readonly road: number;
  readonly a: CityPoint;
  readonly b: CityPoint;
  /** Places along it, 0 to 1, where something joins: the ends to begin with. */
  readonly stops: { readonly t: number; readonly node: number }[];
}

export interface RoadNet {
  readonly lines: readonly Line[];
  readonly nodes: readonly CityPoint[];
  readonly next: readonly (readonly { readonly to: number; readonly metres: number }[])[];
}

interface Beside {
  readonly line: Line;
  readonly t: number;
  readonly at: CityPoint;
  readonly off: number;
}

const apart = (a: CityPoint, b: CityPoint): number => Math.hypot(b.x - a.x, b.z - a.z);

/** The nearest place on any road, leaving one road out. */
function nearest(lines: readonly Line[], at: CityPoint, not: number | null): Beside | null {
  return lines.reduce<Beside | null>((best, line) => {
    if (line.road === not) return best;
    const dx = line.b.x - line.a.x;
    const dz = line.b.z - line.a.z;
    const span = dx * dx + dz * dz;
    const raw = span === 0 ? 0 : ((at.x - line.a.x) * dx + (at.z - line.a.z) * dz) / span;
    const t = Math.max(0, Math.min(1, raw));
    const point = { x: line.a.x + dx * t, z: line.a.z + dz * t };
    const off = apart(at, point);
    return best === null || off < best.off ? { line, t, at: point, off } : best;
  }, null);
}

/** How far along each of two lines they cross, or null. */
function crossing(p: Line, q: Line): readonly [number, number] | null {
  const rx = p.b.x - p.a.x;
  const rz = p.b.z - p.a.z;
  const sx = q.b.x - q.a.x;
  const sz = q.b.z - q.a.z;
  const turn = rx * sz - rz * sx;
  if (Math.abs(turn) < 1e-6) return null;
  const x = q.a.x - p.a.x;
  const z = q.a.z - p.a.z;
  const t = (x * sz - z * sx) / turn;
  const u = (x * rz - z * rx) / turn;
  return t < 0 || t > 1 || u < 0 || u > 1 ? null : [t, u];
}

export function roadNet(roads: readonly DrawnRoad[]): RoadNet {
  const nodes: CityPoint[] = [];
  const node = (at: CityPoint): number => nodes.push(at) - 1;
  const lines: Line[] = roads.flatMap((road, index) => {
    const ids = road.points.map(node);
    return road.points.slice(1).flatMap((b, k): Line[] => {
      const a = road.points[k];
      const from = ids[k];
      const to = ids[k + 1];
      if (a === undefined || from === undefined || to === undefined) return [];
      const stops = [
        { t: 0, node: from },
        { t: 1, node: to },
      ];
      return [{ road: index, a, b, stops }];
    });
  });
  lines.forEach((p, i) => {
    for (const q of lines.slice(i + 1)) {
      if (p.road === q.road) continue;
      const hit = crossing(p, q);
      if (hit === null) continue;
      const shared = node({
        x: p.a.x + (p.b.x - p.a.x) * hit[0],
        z: p.a.z + (p.b.z - p.a.z) * hit[0],
      });
      p.stops.push({ t: hit[0], node: shared });
      q.stops.push({ t: hit[1], node: shared });
    }
  });
  const next: { to: number; metres: number }[][] = [];
  const tie = (a: number, b: number): void => {
    const from = nodes[a];
    const to = nodes[b];
    if (from === undefined || to === undefined) return;
    const metres = apart(from, to);
    (next[a] ??= []).push({ to: b, metres });
    (next[b] ??= []).push({ to: a, metres });
  };
  const joinEnd = (road: number, at: CityPoint | undefined, own: number | undefined): void => {
    if (at === undefined || own === undefined) return;
    const by = nearest(lines, at, road);
    if (by === null || by.off > JOIN_M) return;
    const joined = node(by.at);
    by.line.stops.push({ t: by.t, node: joined });
    tie(own, joined);
  };
  roads.forEach((_, index) => {
    const own = lines.filter((line) => line.road === index);
    const first = own[0];
    const last = own[own.length - 1];
    const start = first?.stops.find((stop) => stop.t === 0)?.node;
    const end = last?.stops.find((stop) => stop.t === 1)?.node;
    joinEnd(index, first?.a, start);
    joinEnd(index, last?.b, end);
  });
  for (const line of lines) {
    line.stops.sort((a, b) => a.t - b.t);
    line.stops.slice(1).forEach((stop, k) => {
      const before = line.stops[k];
      if (before !== undefined) tie(before.node, stop.node);
    });
  }
  return { lines, nodes, next: nodes.map((_, k) => next[k] ?? []) };
}

/** The way by road from one point to another; the straight line where no road goes. */
export function alongRoads(net: RoadNet, from: CityPoint, to: CityPoint): readonly CityPoint[] {
  const a = nearest(net.lines, from, null);
  const b = nearest(net.lines, to, null);
  if (a === null || b === null || a.off > KERB_REACH_M || b.off > KERB_REACH_M) return [from, to];
  if (a.line === b.line) return [from, a.at, b.at, to];
  const cost = net.nodes.map(() => Number.POSITIVE_INFINITY);
  const back = new Map<number, number>();
  const open = new Set<number>();
  const enter = (id: number, metres: number, via: number | null): void => {
    if (metres >= (cost[id] ?? 0)) return;
    cost[id] = metres;
    if (via !== null) back.set(id, via);
    open.add(id);
  };
  const reach = (id: number, at: CityPoint): number => apart(net.nodes[id] ?? at, at);
  for (const stop of a.line.stops) enter(stop.node, reach(stop.node, a.at), null);
  while (open.size > 0) {
    let at = -1;
    for (const id of open) if (at < 0 || (cost[id] ?? 0) < (cost[at] ?? 0)) at = id;
    open.delete(at);
    for (const way of net.next[at] ?? []) enter(way.to, (cost[at] ?? 0) + way.metres, at);
  }
  const last = b.line.stops
    .map((stop) => ({ id: stop.node, metres: (cost[stop.node] ?? 0) + reach(stop.node, b.at) }))
    .reduce((best, stop) => (stop.metres < best.metres ? stop : best));
  if (!Number.isFinite(last.metres)) return [from, to];
  const way: CityPoint[] = [b.at, to];
  for (let id: number | undefined = last.id; id !== undefined; id = back.get(id)) {
    const at = net.nodes[id];
    if (at !== undefined) way.unshift(at);
  }
  return [from, a.at, ...way];
}
