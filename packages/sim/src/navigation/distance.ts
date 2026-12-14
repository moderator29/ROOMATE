/**
 * Real distance and time: along the streets where the streets are known.
 *
 * Directive §9F: "Use actual world coordinates and real navigation data. Do
 * not create misleading distances or fake journey estimates." So a walk is
 * measured door to pavement, along the street centre lines the district
 * generator laid, and pavement to door, by the shortest path through the
 * street graph. Where no street network covers both ends (another district,
 * another city), the answer is the straight line and it says so: `basis`
 * is `straight`, and the map writes "about" in front of it.
 *
 * Pure: the network is handed in (the client reads it off the generated
 * district), so this file knows nothing about how streets are made.
 */

import type { CityPoint } from './places.js';

export interface StreetLine {
  readonly from: CityPoint;
  readonly to: CityPoint;
}

export interface StreetNetwork {
  readonly lines: readonly StreetLine[];
  /**
   * The furthest a point may be from a street and still be on this network.
   * Beyond it the point is somewhere else, and the route falls back to the
   * straight line rather than pretending.
   */
  readonly reachM: number;
}

export type DistanceBasis = 'street' | 'straight';

export interface WalkRoute {
  readonly metres: number;
  /** The way, as a polyline in city metres: the route line the map draws. */
  readonly points: readonly CityPoint[];
  readonly basis: DistanceBasis;
}

const EPS = 1e-6;

export function straightMetres(a: CityPoint, b: CityPoint): number {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

/** Sim minutes to cover a distance at a speed, never less than zero. */
export function minutesAtSpeed(metres: number, speedKph: number): number {
  if (speedKph <= 0) return 0;
  return (Math.max(0, metres) / 1000 / speedKph) * 60;
}

interface Projection {
  readonly line: number;
  readonly t: number;
  readonly point: CityPoint;
  readonly offset: number;
}

function project(lines: readonly StreetLine[], at: CityPoint): Projection | null {
  let best: Projection | null = null;
  lines.forEach((line, index) => {
    const dx = line.to.x - line.from.x;
    const dz = line.to.z - line.from.z;
    const lengthSq = dx * dx + dz * dz;
    const raw =
      lengthSq < EPS ? 0 : ((at.x - line.from.x) * dx + (at.z - line.from.z) * dz) / lengthSq;
    const t = Math.min(1, Math.max(0, raw));
    const point = { x: line.from.x + dx * t, z: line.from.z + dz * t };
    const offset = straightMetres(at, point);
    if (best === null || offset < best.offset) best = { line: index, t, point, offset };
  });
  return best;
}

function intersect(a: StreetLine, b: StreetLine): { ta: number; tb: number } | null {
  const rx = a.to.x - a.from.x;
  const rz = a.to.z - a.from.z;
  const sx = b.to.x - b.from.x;
  const sz = b.to.z - b.from.z;
  const denom = rx * sz - rz * sx;
  if (Math.abs(denom) < EPS) return null;
  const qx = b.from.x - a.from.x;
  const qz = b.from.z - a.from.z;
  const ta = (qx * sz - qz * sx) / denom;
  const tb = (qx * rz - qz * rx) / denom;
  if (ta < -EPS || ta > 1 + EPS || tb < -EPS || tb > 1 + EPS) return null;
  return { ta: Math.min(1, Math.max(0, ta)), tb: Math.min(1, Math.max(0, tb)) };
}

interface Graph {
  readonly points: CityPoint[];
  readonly edges: Map<number, { to: number; metres: number }[]>;
}

function addEdge(graph: Graph, a: number, b: number): void {
  const pa = graph.points[a];
  const pb = graph.points[b];
  if (pa === undefined || pb === undefined || a === b) return;
  const metres = straightMetres(pa, pb);
  const fromA = graph.edges.get(a) ?? [];
  fromA.push({ to: b, metres });
  graph.edges.set(a, fromA);
  const fromB = graph.edges.get(b) ?? [];
  fromB.push({ to: a, metres });
  graph.edges.set(b, fromB);
}

/** Every line cut at every junction and at the two extra stops given. */
function buildGraph(
  lines: readonly StreetLine[],
  extra: readonly { readonly line: number; readonly t: number; readonly point: CityPoint }[],
): Graph {
  const graph: Graph = { points: [], edges: new Map() };
  const onLine: { t: number; node: number }[][] = lines.map(() => []);
  const nodeFor = (point: CityPoint): number => {
    const found = graph.points.findIndex((p) => straightMetres(p, point) < 0.01);
    if (found >= 0) return found;
    graph.points.push(point);
    return graph.points.length - 1;
  };
  lines.forEach((line, index) => {
    onLine[index]?.push({ t: 0, node: nodeFor(line.from) }, { t: 1, node: nodeFor(line.to) });
  });
  for (let i = 0; i < lines.length; i += 1) {
    for (let j = i + 1; j < lines.length; j += 1) {
      const a = lines[i];
      const b = lines[j];
      if (a === undefined || b === undefined) continue;
      const hit = intersect(a, b);
      if (hit === null) continue;
      const node = nodeFor({
        x: a.from.x + (a.to.x - a.from.x) * hit.ta,
        z: a.from.z + (a.to.z - a.from.z) * hit.ta,
      });
      onLine[i]?.push({ t: hit.ta, node });
      onLine[j]?.push({ t: hit.tb, node });
    }
  }
  for (const stop of extra) onLine[stop.line]?.push({ t: stop.t, node: nodeFor(stop.point) });
  for (const stops of onLine) {
    stops.sort((a, b) => a.t - b.t);
    for (let k = 1; k < stops.length; k += 1) {
      const prev = stops[k - 1];
      const next = stops[k];
      if (prev !== undefined && next !== undefined) addEdge(graph, prev.node, next.node);
    }
  }
  return graph;
}

function shortestPath(graph: Graph, from: number, to: number): readonly number[] | null {
  const dist = graph.points.map(() => Number.POSITIVE_INFINITY);
  const prev: (number | null)[] = graph.points.map(() => null);
  const done = new Set<number>();
  dist[from] = 0;
  for (;;) {
    let current = -1;
    let bestDist = Number.POSITIVE_INFINITY;
    dist.forEach((d, index) => {
      if (!done.has(index) && d < bestDist) {
        bestDist = d;
        current = index;
      }
    });
    if (current < 0) return null;
    if (current === to) break;
    done.add(current);
    for (const edge of graph.edges.get(current) ?? []) {
      const next = bestDist + edge.metres;
      if (next < (dist[edge.to] ?? Number.POSITIVE_INFINITY)) {
        dist[edge.to] = next;
        prev[edge.to] = current;
      }
    }
  }
  const path: number[] = [to];
  let step = prev[to] ?? null;
  while (step !== null) {
    path.unshift(step);
    step = prev[step] ?? null;
  }
  return path[0] === from ? path : null;
}

function straightRoute(a: CityPoint, b: CityPoint): WalkRoute {
  return { metres: straightMetres(a, b), points: [a, b], basis: 'straight' };
}

/**
 * The walk from one point to another: along the streets when the network
 * covers both ends, otherwise the straight line, labelled as such.
 */
export function walkRoute(network: StreetNetwork | null, a: CityPoint, b: CityPoint): WalkRoute {
  if (network === null || network.lines.length === 0) return straightRoute(a, b);
  const pa = project(network.lines, a);
  const pb = project(network.lines, b);
  if (pa === null || pb === null) return straightRoute(a, b);
  if (pa.offset > network.reachM || pb.offset > network.reachM) return straightRoute(a, b);
  const graph = buildGraph(network.lines, [pa, pb]);
  const start = graph.points.findIndex((p) => straightMetres(p, pa.point) < 0.01);
  const end = graph.points.findIndex((p) => straightMetres(p, pb.point) < 0.01);
  const path = start === end ? [start] : shortestPath(graph, start, end);
  if (path === null) return straightRoute(a, b);
  const way = path
    .map((index) => graph.points[index])
    .filter((p): p is CityPoint => p !== undefined);
  const points = [a, ...way, b];
  let metres = 0;
  for (let k = 1; k < points.length; k += 1) {
    const prev = points[k - 1];
    const next = points[k];
    if (prev !== undefined && next !== undefined) metres += straightMetres(prev, next);
  }
  return { metres, points, basis: 'street' };
}
