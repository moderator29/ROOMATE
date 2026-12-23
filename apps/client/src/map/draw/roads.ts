/**
 * Every road on the map.
 *
 * Inside a built district they are the district's own `RoadNetwork`, the one
 * its asphalt and its traffic are laid from, and a car can drive them. The
 * avenues between districts are the lines the city's buses run
 * (`rail/network.ts`), bent round the blocks and the water they would
 * otherwise cut through. Those are on the plan and not yet laid in 3D, so
 * they say `drivable: false`.
 */

import {
  SEED_CITY,
  streetName,
  RING_ROAD,
  ROAD_CLASSES,
  carriagewayWidth,
  type RoadClassId,
} from '@roomate/content';
import { REGISTRY } from '../registry.ts';
import { KIT_DISTRICTS, type KitDistrict } from './kitDistricts.ts';
import { smoothLine } from './shapes.ts';
import type { CityPoint, DrawnRoad, RoadRank } from './types.ts';

const RANK: Readonly<Record<RoadClassId, RoadRank>> = {
  main: 'main',
  commercial: 'street',
  market: 'street',
  residential: 'lane',
  side: 'lane',
  gated: 'lane',
};

const AVENUE = { width: 15, pavement: 4 } as const;

function ringPoint(turn: number): CityPoint {
  const angle = turn * Math.PI * 2;
  return {
    x: RING_ROAD.centre.x + Math.cos(angle) * RING_ROAD.radiusX,
    z: RING_ROAD.centre.z + Math.sin(angle) * RING_ROAD.radiusZ,
  };
}

const RING: DrawnRoad = {
  id: 'ring-road',
  name: 'The Ring Road',
  rank: 'avenue',
  points: Array.from({ length: 73 }, (_, k) => ringPoint(k / 72)),
  width: RING_ROAD.carriagewayM,
  pavement: 4,
  state: 'planned',
  district: 'ring-road',
  drivable: false,
};

/** An avenue between districts, and the bus line that runs it. */
export interface AvenueDef {
  readonly id: string;
  /** A `TAILWAY_LINES` id: the reason the road is on the map. */
  readonly bus: string;
  /** The stops it joins, by `TAILWAY_STOPS` id. */
  readonly joins: readonly [string, string];
  readonly points: readonly CityPoint[];
}

export const AVENUES: readonly AvenueDef[] = [
  {
    id: 'avenue-hub-quay',
    bus: 'bus-1',
    joins: ['central-bus', 'tower-quay'],
    points: [ringPoint(0.05), { x: 200, z: 66 }, { x: 240, z: 80 }],
  },
  {
    id: 'avenue-quay-lampside',
    bus: 'bus-1',
    joins: ['tower-quay', 'lampside'],
    points: [
      { x: 240, z: 80 },
      { x: 233, z: 8 },
      { x: 254, z: -84 },
      { x: 302, z: -150 },
      { x: 380, z: -260 },
    ],
  },
  {
    id: 'avenue-lampside-hillcrest',
    bus: 'bus-1',
    joins: ['lampside', 'hillcrest'],
    points: [
      { x: 380, z: -260 },
      { x: 246, z: -352 },
      { x: 60, z: -440 },
    ],
  },
  {
    id: 'avenue-hillcrest-larkhill',
    bus: 'bus-1',
    joins: ['hillcrest', 'larkhill'],
    points: [
      { x: 60, z: -440 },
      { x: -150, z: -345 },
      { x: -360, z: -160 },
    ],
  },
  {
    id: 'avenue-larkhill-green',
    bus: 'bus-1',
    joins: ['larkhill', 'the-green'],
    points: [
      { x: -360, z: -160 },
      { x: -322, z: 0 },
      { x: -330, z: 150 },
      { x: -420, z: 300 },
    ],
  },
  {
    id: 'avenue-green-lanes',
    bus: 'bus-1',
    joins: ['the-green', 'old-lanes'],
    points: [
      { x: -420, z: 300 },
      { x: -250, z: 292 },
      { x: -60, z: 330 },
    ],
  },
  /* And back to the ring it is named for: Market Row to the Old Lanes was a walk through a field. */
  {
    id: 'avenue-ring-lanes',
    bus: 'bus-1',
    joins: ['central-bus', 'old-lanes'],
    points: [ringPoint(0.3), { x: -66, z: 240 }, { x: -60, z: 330 }],
  },
  {
    id: 'avenue-lanes-harbour',
    bus: 'bus-1',
    joins: ['old-lanes', 'harbour'],
    points: [
      { x: -60, z: 330 },
      { x: 90, z: 312 },
      { x: 210, z: 356 },
      { x: 318, z: 384 },
    ],
  },
  {
    id: 'avenue-harbour-hub',
    bus: 'bus-1',
    joins: ['harbour', 'central-bus'],
    points: [
      { x: 210, z: 356 },
      { x: 226, z: 210 },
      { x: 200, z: 66 },
    ],
  },
  {
    id: 'avenue-hub-hillcrest',
    bus: 'bus-4',
    joins: ['central-bus', 'hillcrest'],
    points: [ringPoint(0.86), { x: 134, z: -220 }, { x: 78, z: -330 }, { x: 60, z: -440 }],
  },
  {
    id: 'avenue-hillcrest-gate',
    bus: 'bus-4',
    joins: ['hillcrest', 'villa-gate'],
    points: [
      { x: 60, z: -440 },
      { x: 20, z: -575 },
      { x: -80, z: -720 },
    ],
  },
  {
    id: 'avenue-quay-airport',
    bus: 'bus-7',
    joins: ['tower-quay', 'airport-terminal'],
    points: [
      { x: 660, z: 80 },
      { x: 780, z: 96 },
      { x: 900, z: 190 },
      { x: 985, z: 220 },
    ],
  },
  {
    id: 'avenue-row-larkhill',
    bus: 'bus-n',
    joins: ['block-gate', 'larkhill'],
    points: [ringPoint(0.5), { x: -262, z: -50 }, { x: -360, z: -160 }],
  },
];

/** Where a straight run-out meets the ring: the map stops it there, not in a field. */
function toRing(from: CityPoint, to: CityPoint): CityPoint {
  const { centre, radiusX, radiusZ } = RING_ROAD;
  for (let k = 0; k <= 60; k += 1) {
    const t = k / 60;
    const x = from.x + (to.x - from.x) * t;
    const z = from.z + (to.z - from.z) * t;
    if (Math.hypot((x - centre.x) / radiusX, (z - centre.z) / radiusZ) >= 1) return { x, z };
  }
  return to;
}

/** A kit district's network, moved to city metres and joined end to end. */
function kitRoads(entry: KitDistrict): readonly DrawnRoad[] {
  const address = `${SEED_CITY}/${entry.id}`;
  const origin = REGISTRY.places.get(address)?.position ?? { x: 0, z: 0 };
  const network = entry.roads();
  const nodes = new Map(network.nodes.map((node) => [node.id, node]));
  return network.segments.flatMap((segment): DrawnRoad[] => {
    const from = nodes.get(segment.from);
    const to = nodes.get(segment.to);
    if (from === undefined || to === undefined) return [];
    const place = (p: CityPoint): CityPoint => ({ x: origin.x + p.x, z: origin.z + p.z });
    const start = place(from);
    const finish = place(to);
    const end = entry.id === 'market-row' && to.control === 'end' ? toRing(start, finish) : finish;
    const points = [start, ...segment.via.map(place), end];
    return [
      {
        id: `${entry.id}/${segment.id}`,
        name: streetName(address, segment.id),
        rank: RANK[segment.classId],
        points: points.length > 2 ? smoothLine(points, 6) : points,
        width: carriagewayWidth(segment.classId),
        pavement: ROAD_CLASSES[segment.classId].pavement,
        state: 'open',
        district: entry.id,
        drivable: true,
      },
    ];
  });
}

/** Every avenue and street, laid out. Called once, by `cityDrawing`. */
export const cityRoads = (): readonly DrawnRoad[] => [
  RING,
  ...AVENUES.map((avenue): DrawnRoad => ({
    id: avenue.id,
    name: null,
    rank: 'avenue',
    points: smoothLine(avenue.points, 14),
    width: AVENUE.width,
    pavement: AVENUE.pavement,
    state: 'planned',
    district: null,
    drivable: false,
  })),
  ...KIT_DISTRICTS.flatMap(kitRoads),
];
