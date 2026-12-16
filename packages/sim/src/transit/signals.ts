/**
 * Traffic lights: where the junctions are, and what each one shows.
 *
 * A junction is found, not authored: wherever lanes cross, the crossings
 * within a few metres of each other are one junction. Its lanes fall into
 * two directions (the two streets), and the two take turns: green, amber,
 * then a short all-red so the box clears before the other street goes.
 * What a light shows is a pure function of the sim clock, so every device
 * on the same street sees the same light, and a replay sees it change at
 * the same moment.
 *
 * What the heads show is Lane 21's `signalAt` (`sim/road/signal.ts`), the
 * one contract between the lights on the poles and the cars that obey them:
 * this file only finds the junctions on a set of lanes and names them, so a
 * junction's id is the same one the road kit gives its poles.
 *
 * Pure and deterministic: no `Math.random`, no `Date.now`, no timers. The
 * geometry is `TRAFFIC_SIGNALS` in `packages/content`; the timing is
 * Lane 21's `SIGNAL_TIMING`.
 */

import { TRAFFIC_SIGNALS } from '@roomate/content';
import { junctionCycle, signalAt, type Aspect } from '../road/signal.js';
import type { TrafficLane } from './traffic.js';

export type SignalAspect = Aspect;

/** One lane's approach to a junction. */
export interface JunctionApproach {
  readonly laneId: string;
  /** 0 or 1: which of the junction's two streets this lane is on. */
  readonly axis: 0 | 1;
  /** Where along the lane a vehicle's nose stops on red, in metres. */
  readonly stopAlongM: number;
  /** Where along the lane the junction box ends: past this it has cleared. */
  readonly clearAlongM: number;
}

export interface TrafficJunction {
  /** In order of discovery, which is the lanes' order: stable for a district. */
  readonly index: number;
  /**
   * The id `signalAt` is called with: where the junction is, to the metre,
   * so the same crossing of the same streets has the same lights on any
   * device and in the road kit.
   */
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly approaches: readonly JunctionApproach[];
}

interface Crossing {
  readonly laneId: string;
  readonly alongM: number;
  readonly x: number;
  readonly z: number;
}

function direction(lane: TrafficLane): { readonly x: number; readonly z: number } {
  if (lane.length <= 0) return { x: 0, z: 1 };
  return { x: (lane.toX - lane.fromX) / lane.length, z: (lane.toZ - lane.fromZ) / lane.length };
}

/** Every point where one lane crosses another, as seen from the first. */
function crossingsOf(lanes: readonly TrafficLane[]): Crossing[] {
  const found: Crossing[] = [];
  for (const lane of lanes) {
    const ax = lane.toX - lane.fromX;
    const az = lane.toZ - lane.fromZ;
    for (const other of lanes) {
      if (other.id === lane.id) continue;
      const bx = other.toX - other.fromX;
      const bz = other.toZ - other.fromZ;
      const denominator = ax * bz - az * bx;
      if (Math.abs(denominator) < 1e-6) continue;
      const dx = other.fromX - lane.fromX;
      const dz = other.fromZ - lane.fromZ;
      const t = (dx * bz - dz * bx) / denominator;
      const u = (dx * az - dz * ax) / denominator;
      if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      found.push({
        laneId: lane.id,
        alongM: t * lane.length,
        x: lane.fromX + ax * t,
        z: lane.fromZ + az * t,
      });
    }
  }
  return found;
}

/**
 * A signalled junction of the road network (Lane 21's `RoadNode` with
 * `control: 'signals'`): its id is the one the poles call `signalAt` with.
 */
export interface SignalNode {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  /**
   * Metres from the junction's centre back to its painted stop line, along
   * each approach (the road kit's own geometry: half the crossing street,
   * the corner, the zebra and the gap before it). Given, a car's nose stops
   * on the paint rather than just short of the crossing street's lanes,
   * which left it standing on the zebra; and the box it must clear runs as
   * far again past the centre. Left out, the old set-back from the first
   * lane crossed.
   */
  readonly stopM?: number;
  /**
   * The heading (`atan2(z, x)`) of the street whose arms are the pole's
   * approach group 0, so the heads on the poles and the cars agree which
   * street is moving. Left out, group 0 is the first lane found.
   */
  readonly groupZeroHeading?: number;
}

const junctionCache = new WeakMap<
  readonly TrafficLane[],
  { readonly nodes: readonly SignalNode[] | undefined; readonly value: readonly TrafficJunction[] }
>();

/**
 * Every signalled junction on a set of lanes.
 *
 * Without `nodes`, every meeting of two streets is signalled and named by
 * where it is. With them (the road network's signalled nodes), only those
 * are, and each takes its node's id, so the heads on its poles and the cars
 * at its stop lines read the same `signalAt`.
 *
 * Worked out once per lane list and kept: the list of a district never
 * changes while it is on screen, and the step reads this sixty times a
 * second.
 */
export function trafficJunctions(
  lanes: readonly TrafficLane[],
  nodes?: readonly SignalNode[],
): readonly TrafficJunction[] {
  const cached = junctionCache.get(lanes);
  if (cached !== undefined && cached.nodes === nodes) return cached.value;

  /* Group the crossing points: each joins the first group whose middle is
     within the merge distance, in a fixed order, so grouping is stable. */
  const groups: { x: number; z: number; points: Crossing[] }[] = [];
  for (const crossing of crossingsOf(lanes)) {
    const group = groups.find(
      (g) => Math.hypot(g.x - crossing.x, g.z - crossing.z) <= TRAFFIC_SIGNALS.junctionMergeM,
    );
    if (group === undefined) {
      groups.push({ x: crossing.x, z: crossing.z, points: [crossing] });
      continue;
    }
    group.points.push(crossing);
    const n = group.points.length;
    group.x += (crossing.x - group.x) / n;
    group.z += (crossing.z - group.z) / n;
  }

  const byId = new Map(lanes.map((lane) => [lane.id, lane]));
  const junctions: TrafficJunction[] = [];
  for (const group of groups) {
    const laneIds = [...new Set(group.points.map((p) => p.laneId))];
    const first = byId.get(laneIds[0] ?? '');
    if (first === undefined) continue;
    /* With the road's own signal list, only its signalled nodes have
       lights, under the node's id; every other crossing gives way. */
    const node =
      nodes === undefined
        ? undefined
        : nodes.find(
            (n) => Math.hypot(n.x - group.x, n.z - group.z) <= TRAFFIC_SIGNALS.junctionMergeM,
          );
    if (nodes !== undefined && node === undefined) continue;
    const reference =
      node?.groupZeroHeading === undefined
        ? direction(first)
        : { x: Math.cos(node.groupZeroHeading), z: Math.sin(node.groupZeroHeading) };
    const approaches: JunctionApproach[] = [];
    for (const laneId of laneIds) {
      const lane = byId.get(laneId);
      if (lane === undefined) continue;
      const dir = direction(lane);
      const axis: 0 | 1 = Math.abs(dir.x * reference.x + dir.z * reference.z) > 0.7 ? 0 : 1;
      const along = group.points.filter((p) => p.laneId === laneId).map((p) => p.alongM);
      const enter = Math.min(...along);
      const leave = Math.max(...along);
      if (node?.stopM !== undefined) {
        /* The painted line: the node's centre, projected on the lane, less the set-back. */
        const centre = (node.x - lane.fromX) * dir.x + (node.z - lane.fromZ) * dir.z;
        approaches.push({
          laneId,
          axis,
          stopAlongM: Math.max(0, centre - node.stopM),
          clearAlongM: Math.min(lane.length, centre + node.stopM),
        });
        continue;
      }
      approaches.push({
        laneId,
        axis,
        stopAlongM: Math.max(0, enter - TRAFFIC_SIGNALS.stopLineBackM),
        clearAlongM: Math.min(lane.length, leave + TRAFFIC_SIGNALS.stopLineBackM),
      });
    }
    /* Only a real meeting of two streets is signalled. */
    if (!approaches.some((a) => a.axis === 0) || !approaches.some((a) => a.axis === 1)) continue;
    const id = node?.id ?? junctionId(group.x, group.z);
    junctions.push({
      index: junctions.length,
      id,
      x: group.x,
      z: group.z,
      approaches,
    });
  }
  junctionCache.set(lanes, { nodes, value: junctions });
  return junctions;
}

/**
 * How far past its stop line a nose may be and still be short of the other
 * street's lanes: half the set-back, which leaves the crossing traffic's
 * half-width clear.
 */
export function stopLineSlackM(): number {
  return TRAFFIC_SIGNALS.stopLineBackM / 2;
}

/** A junction's id from where it is: `junction:x:z`, to the metre. */
export function junctionId(x: number, z: number): string {
  return `junction:${String(Math.round(x))}:${String(Math.round(z))}`;
}

/** Seconds for one full turn of a junction's lights: both streets, and the walk. */
export function signalCycleSeconds(): number {
  return junctionCycle();
}

/** What the light for one street of a junction shows at this moment. */
export function signalAspect(
  junction: TrafficJunction,
  axis: 0 | 1,
  clockSeconds: number,
): SignalAspect {
  return signalAt(junction.id, clockSeconds).groups[axis];
}
