/**
 * The road as a driver meets it: every stretch in each direction it may be
 * driven, down the middle of the lane that is painted for it, and the kerb
 * beside it where a car may be left.
 *
 * It reads the `RoadNetwork` the road kit draws, so a lane is where the paint
 * is. A road that runs on past the edge of the walkable world is there to be
 * looked at: its stretch stops short of the edge and leads nowhere.
 */

import {
  DRIVE_SIDE,
  GUIDE_DRIVE,
  GUIDE_PARKING,
  ROAD_CLASSES,
  type RoadClass,
  type RoadNetwork,
  type RoadNode,
  type RoadSegment,
} from '@roomate/content';
import type { Bounds } from '../world/collision.js';
import { apartM, guideSolids, lengthOf, type GuideArea, type GuidePoint } from './area.js';
import { lineIsClear } from './walk.js';

/** One stretch of road, one way. */
export interface DriveLane {
  readonly id: string;
  readonly segment: string;
  /** The junction it leaves and the one it comes to. */
  readonly from: string;
  readonly to: string;
  /** Down the middle of the lane, junction mouth to junction mouth. */
  readonly points: readonly GuidePoint[];
  readonly metres: number;
  /** Headings as (x, z) of length one, leaving and arriving. */
  readonly sets: GuidePoint;
  readonly comes: GuidePoint;
  /** Whether the road goes on at its far end. False at the edge of the world. */
  readonly leadsOn: boolean;
  /** A place the car may turn about: the end of a road. */
  readonly turnsBack: boolean;
  /** Places along the kerb on this lane's own side a car may be left. */
  readonly bays: readonly ParkingSpot[];
}

export interface ParkingSpot extends GuidePoint {
  /** Radians about y, the way the lane runs. */
  readonly facing: number;
  /** Metres along the lane where the driver pulls in. */
  readonly along: number;
  /** Metres along the road's own segment, and the side of it, looking along it. */
  readonly segmentM: number;
  readonly side: 'left' | 'right';
}

export interface DriveNet {
  readonly area: string;
  readonly lanes: readonly DriveLane[];
  readonly nodes: ReadonlyMap<string, RoadNode>;
  /** Lanes by the junction they leave. */
  readonly leaving: ReadonlyMap<string, readonly DriveLane[]>;
}

const widthOf = (cls: RoadClass): number => cls.bands.reduce((sum, band) => sum + band.width, 0);

/** To the right of a heading: x east, z south, seen from above. */
const rightOf = (dir: GuidePoint): GuidePoint => ({ x: -dir.z, z: dir.x });

export function headingBetween(a: GuidePoint, b: GuidePoint): GuidePoint {
  const metres = apartM(a, b);
  return metres === 0 ? { x: 0, z: 1 } : { x: (b.x - a.x) / metres, z: (b.z - a.z) / metres };
}

/** How far right of the middle line a band of this kind lies for a direction. Null: none. */
function bandRight(cls: RoadClass, kind: 'running' | 'parking', flow: 1 | -1): number | null {
  return bandOf(cls, kind, flow)?.middle ?? null;
}

function bandOf(
  cls: RoadClass,
  kind: 'running' | 'parking',
  flow: 1 | -1,
): { readonly middle: number; readonly width: number } | null {
  let edge = -widthOf(cls) / 2;
  let best: { middle: number; width: number } | null = null;
  for (const band of cls.bands) {
    const middle = edge + band.width / 2;
    edge += band.width;
    if (band.kind !== kind) continue;
    /* A parking band runs neither way: it belongs to the side it lies on. */
    const kept = DRIVE_SIDE === 'right' ? Math.sign(middle) : -Math.sign(middle);
    if (kind === 'running' ? band.flow !== flow : kept !== flow) continue;
    if (best === null || Math.abs(middle) > Math.abs(best.middle))
      best = { middle, width: band.width };
  }
  return best;
}

/** The line moved sideways, to the right of the way it runs. */
function shifted(line: readonly GuidePoint[], right: number): GuidePoint[] {
  return line.map((point, k) => {
    const before = line[k - 1];
    const after = line[k + 1];
    const side = rightOf(headingBetween(before ?? point, after ?? point));
    return { x: point.x + side.x * right, z: point.z + side.z * right };
  });
}

/** The stretch of a line between two distances along it. */
export function sliceLine(
  line: readonly GuidePoint[],
  from: number,
  to: number,
): readonly GuidePoint[] {
  const out: GuidePoint[] = [];
  let walked = 0;
  for (let k = 1; k < line.length; k += 1) {
    const a = line[k - 1];
    const b = line[k];
    if (a === undefined || b === undefined) continue;
    const span = apartM(a, b);
    const at = (metres: number): GuidePoint => {
      const t = span === 0 ? 0 : (metres - walked) / span;
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
    };
    if (walked + span >= from && walked <= to) {
      if (out.length === 0) out.push(at(Math.max(from, walked)));
      if (walked + span <= to) out.push(b);
      else out.push(at(to));
    }
    walked += span;
  }
  return out.filter((point, k) => {
    const before = out[k - 1];
    return before === undefined || apartM(before, point) > 1e-6;
  });
}

const inside = (at: GuidePoint, arena: Bounds, inset: number): boolean =>
  at.x >= arena.minX + inset &&
  at.x <= arena.maxX - inset &&
  at.z >= arena.minZ + inset &&
  at.z <= arena.maxZ - inset;

/** How far along a line it first leaves the arena, or its whole length. */
function leavesAt(line: readonly GuidePoint[], arena: Bounds, inset: number): number {
  const total = lengthOf(line);
  for (let metres = 0; metres <= total; metres += 0.25) {
    const at = sliceLine(line, metres, metres + 0.001)[0];
    if (at !== undefined && !inside(at, arena, inset)) return Math.max(0, metres - 0.25);
  }
  return total;
}

function baysOf(
  area: GuideArea,
  segment: RoadSegment,
  cls: RoadClass,
  lane: readonly GuidePoint[],
  pullIn: number,
  side: 'left' | 'right',
  alongSegment: (alongLane: number) => number,
  totalM: number,
): readonly ParkingSpot[] {
  const spots: ParkingSpot[] = [];
  const total = lengthOf(lane);
  const solids = guideSolids(area);
  const kept = (segment.zones ?? []).filter((zone) => zone.side === side && zone.kind !== 'bays');
  for (
    let along = GUIDE_PARKING.clearOfMouthM;
    along <= total - GUIDE_PARKING.clearOfMouthM;
    along += GUIDE_PARKING.stepM
  ) {
    const [at, ahead] = sliceLine(lane, along, along + 0.5);
    if (at === undefined || ahead === undefined) continue;
    const dir = headingBetween(at, ahead);
    const right = rightOf(dir);
    const spot = { x: at.x + right.x * pullIn, z: at.z + right.z * pullIn };
    const onSegment = alongSegment(along);
    const halfCar = GUIDE_PARKING.carM.long / 2;
    if (kept.some((zone) => onSegment >= zone.from - halfCar && onSegment <= zone.to + halfCar))
      continue;
    const toEnd = Math.min(onSegment, totalM - onSegment);
    if (toEnd < GUIDE_PARKING.clearOfEndM) continue;
    const drives = (segment.driveways ?? []).filter((drive) => drive.side === side);
    if (drives.some((drive) => Math.abs(drive.along - onSegment) < drive.width / 2 + halfCar + 1))
      continue;
    const atDoor = area.landmarks.some((door) => {
      const dx = door.x - spot.x;
      const dz = door.z - spot.z;
      return (
        Math.abs(dx * dir.x + dz * dir.z) < GUIDE_PARKING.clearOfDoorM &&
        Math.abs(dx * right.x + dz * right.z) < GUIDE_PARKING.doorAcrossM
      );
    });
    if (atDoor) continue;
    if (area.parked.some((car) => apartM(car, spot) < GUIDE_PARKING.bayM)) continue;
    /* Measured across the whole road: a crossing's two kerbs are one crossing. */
    const half = widthOf(cls) / 2;
    const nearCrossing = area.crossings.some((crossing) => {
      const mid = { x: (crossing.a.x + crossing.b.x) / 2, z: (crossing.a.z + crossing.b.z) / 2 };
      const dx = mid.x - spot.x;
      const dz = mid.z - spot.z;
      const down = Math.abs(dx * dir.x + dz * dir.z);
      const across = Math.abs(dx * right.x + dz * right.z);
      return down < GUIDE_PARKING.clearOfCrossingM && across < half + 1;
    });
    if (nearCrossing) continue;
    /* A wall can stand out over the kerb: the bay and the way into it are proved like any line. */
    const [pullFrom] = sliceLine(lane, Math.max(0, along - GUIDE_PARKING.pullInM), along);
    if (pullFrom === undefined || !lineIsClear(solids, pullFrom, spot, GUIDE_DRIVE.bodyRadiusM)) {
      continue;
    }
    const reach = halfCar - GUIDE_PARKING.carM.wide / 2;
    const tail = { x: spot.x - dir.x * reach, z: spot.z - dir.z * reach };
    const nose = { x: spot.x + dir.x * reach, z: spot.z + dir.z * reach };
    if (!lineIsClear(solids, tail, nose, GUIDE_PARKING.carM.wide / 2)) continue;
    spots.push({ ...spot, facing: Math.atan2(dir.x, dir.z), along, segmentM: onSegment, side });
  }
  return spots;
}

/** A length of kerb a car may be left at, bumper to bumper: every bay offered lies in one. */
export interface BayStretch {
  readonly segment: string;
  readonly side: 'left' | 'right';
  /** Metres along the segment, from its `from` end. */
  readonly from: number;
  readonly to: number;
  /** The middle of a car stood at each end of it. */
  readonly first: GuidePoint;
  readonly last: GuidePoint;
}

/** The kerb the guide sends cars to, for whoever clears the snow from it. */
export function bayStretches(net: DriveNet): readonly BayStretch[] {
  const half = GUIDE_PARKING.carM.long / 2;
  const out: BayStretch[] = [];
  for (const lane of net.lanes) {
    const bays = [...lane.bays].sort((a, b) => a.segmentM - b.segmentM);
    let start = bays[0];
    bays.forEach((bay, k) => {
      const next = bays[k + 1];
      if (start === undefined) return;
      if (next !== undefined && next.segmentM - bay.segmentM < GUIDE_PARKING.stepM * 1.5) return;
      out.push({
        segment: lane.segment,
        side: bay.side,
        from: start.segmentM - half,
        to: bay.segmentM + half,
        first: { x: start.x, z: start.z },
        last: { x: bay.x, z: bay.z },
      });
      start = next;
    });
  }
  return out;
}

/** Every lane of a place a player may drive, and the junctions between them. */
export function driveNet(area: GuideArea): DriveNet | null {
  const { roads } = area;
  if (roads === null) return null;
  const nodes = new Map(roads.nodes.map((node) => [node.id, node] as const));
  const lanes: DriveLane[] = [];
  for (const segment of roads.segments) lanes.push(...lanesOf(area, roads, nodes, segment));
  const leaving = new Map<string, DriveLane[]>();
  for (const lane of lanes) {
    const held = leaving.get(lane.from);
    if (held === undefined) leaving.set(lane.from, [lane]);
    else held.push(lane);
  }
  return { area: area.id, lanes, nodes, leaving };
}

/** Where a junction's own ground ends, along a road that meets it. */
function mouthOf(roads: RoadNetwork, node: RoadNode, segment: RoadSegment): number {
  const others = roads.segments.filter(
    (other) => other.id !== segment.id && (other.from === node.id || other.to === node.id),
  );
  if (others.length === 0) return 0;
  const own = ROAD_CLASSES[segment.classId];
  return Math.max(
    ...others.map((other) => {
      const cls = ROAD_CLASSES[other.classId];
      return widthOf(cls) / 2 + Math.min(cls.cornerRadius, own.cornerRadius);
    }),
  );
}

function lanesOf(
  area: GuideArea,
  roads: RoadNetwork,
  nodes: ReadonlyMap<string, RoadNode>,
  segment: RoadSegment,
): readonly DriveLane[] {
  const start = nodes.get(segment.from);
  const end = nodes.get(segment.to);
  if (start === undefined || end === undefined) return [];
  const cls = ROAD_CLASSES[segment.classId];
  const arena = area.solid.arena;
  const inset = GUIDE_DRIVE.edgeInsetM;
  const centre: GuidePoint[] = [start, ...segment.via, end].map((p) => ({ x: p.x, z: p.z }));
  const total = lengthOf(centre);
  const startsIn = inside(start, arena, inset);
  const endsIn = inside(end, arena, inset);
  if (!startsIn && !endsIn) {
    /* A road right across the world with both ends outside is not one the content has. */
    return [];
  }
  const first = startsIn
    ? mouthOf(roads, start, segment)
    : total - leavesAt([...centre].reverse(), arena, inset);
  const last = endsIn ? total - mouthOf(roads, end, segment) : leavesAt(centre, arena, inset);
  if (last - first < 1) return [];

  const lanes: DriveLane[] = [];
  for (const flow of [1, -1] as const) {
    const right = bandRight(cls, 'running', flow);
    if (right === null) continue;
    const along = shifted(centre, right);
    const way = sliceLine(along, first, last);
    const points = flow === 1 ? way : [...way].reverse();
    const a = points[0];
    const b = points[1];
    const y = points[points.length - 2];
    const z = points[points.length - 1];
    if (a === undefined || b === undefined || y === undefined || z === undefined) continue;
    const toNode = flow === 1 ? end : start;
    const leadsOn = flow === 1 ? endsIn : startsIn;
    const parking = bandOf(cls, 'parking', flow);
    const metres = lengthOf(points);
    lanes.push({
      id: `${segment.id}${flow === 1 ? '>' : '<'}`,
      segment: segment.id,
      from: flow === 1 ? start.id : end.id,
      to: toNode.id,
      points,
      metres,
      sets: headingBetween(a, b),
      comes: headingBetween(y, z),
      leadsOn: leadsOn && toNode.control !== 'end',
      turnsBack: !leadsOn || toNode.control === 'end',
      bays:
        parking === null
          ? []
          : baysOf(
              area,
              segment,
              cls,
              points,
              /* Up against the bay's line, not its middle: the snow lies along the kerb. */
              (Math.abs(parking.middle) -
                parking.width / 2 +
                GUIDE_PARKING.insideLineM +
                GUIDE_PARKING.carM.wide / 2 -
                Math.abs(right)) *
                (DRIVE_SIDE === 'right' ? 1 : -1),
              flow === 1 ? DRIVE_SIDE : DRIVE_SIDE === 'right' ? 'left' : 'right',
              (metresAlong) => (flow === 1 ? first + metresAlong : last - metresAlong),
              total,
            ),
    });
  }
  return lanes;
}
