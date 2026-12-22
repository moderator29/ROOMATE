/**
 * The guide's view of each place that is walked in the open: Market Row,
 * Tower Quay and Gull Point.
 *
 * Only wiring. What is solid is the very set the raccoon bumps into, the road
 * is the one the road kit draws, and the crossings are the ones it paints
 * (`pedCrossings`). Each is worked out the first time it is asked for, and a
 * place nobody asks about costs nothing.
 */

import {
  COAST_BEACH,
  COAST_COPY,
  COAST_HALT_ID,
  COAST_LAYOUT,
  MOVEMENT,
  SEED_DISTRICT,
  TOWER_QUAY,
  TOWER_QUAY_ROADS,
  streetName,
  type RoadNetwork,
} from '@roomate/content';
import {
  ancestorOfKind,
  cityPointOf,
  driveNet,
  guideSolids,
  isWalkable,
  nearestOpen,
  squareAt,
  walkGuide,
  type DestinationRecord,
  type DriveNet,
  type Bounds,
  type GuideArea,
  type GuideCrossing,
  type GuideLandmark,
  type GuidePlan,
  type GuidePoint,
  type GuideSpot,
  type WalkGuide,
} from '@roomate/sim';
import { DOORS, REGISTRY } from '../map/registry.ts';
import { targetFor } from '../map/travelWorld.ts';
import { roomArea } from './indoors.ts';
import type { GuideDoor } from './guideStore.ts';
import { groundOf } from './groundY.ts';
import { coastObstacles } from '../world/coast/play/coastGround.ts';
import { MARKET_ROW_LAYOUT } from '../world/marketRowLayout.ts';
import { marketRowObstacles, marketRowRoads } from '../world/marketRowSolid.ts';
import { layoutRoads, type RoadLayout } from '../world/road/layout.ts';
import { pedCrossings } from '../world/road/pedCrossings.ts';
import { KIT_COUNTER } from '../world/kit/kitCounter.ts';
import { streetCounters } from '../world/venue/stands.ts';
import { quayKitPlan, quayDoors, quayObstacles } from '../world/towerQuay/quayPlan.ts';

function nameOver(record: DestinationRecord): string {
  const building = ancestorOfKind(record.place, 'building');
  return (building === null ? undefined : REGISTRY.places.get(building)?.name) ?? record.name;
}

/** The doors of a district by the name over them: a flat goes by its building. */
function namedDoors(district: string): readonly GuideLandmark[] {
  const origin = cityPointOf(REGISTRY.places, district);
  return REGISTRY.records.flatMap((record): readonly GuideLandmark[] =>
    record.source === 'place' && record.district === district && record.door !== null
      ? [{ name: nameOver(record), x: record.door.x - origin.x, z: record.door.z - origin.z }]
      : [],
  );
}

/** The painted crossings, each with the junction whose figure rules it. */
function crossingsOf(roads: RoadLayout): readonly GuideCrossing[] {
  return pedCrossings(roads).map(({ a, b, nodeId }) => ({ a, b, junction: nodeId }));
}

/** What each piece of a district's roads is called, for the pieces that have a name. */
function namesOf(district: string, roads: RoadNetwork): ReadonlyMap<string, string> {
  return new Map(
    roads.segments.flatMap(({ id }): readonly (readonly [string, string])[] => {
      const name = streetName(district, id);
      return name === null ? [] : [[id, name]];
    }),
  );
}

/**
 * The counters shops put out on the pavement, on the ground they are drawn
 * on, less a strip along the front where he leans over.
 */
export function counterFeet(leanM = 0): readonly Bounds[] {
  return streetCounters(MARKET_ROW_LAYOUT).map(({ venue, x, z, out }) => {
    const width = venue.kind === 'market' ? 4.4 : 2.8;
    const deep = KIT_COUNTER.depth - leanM;
    const at = { x: x - (out.x * leanM) / 2, z: z - (out.z * leanM) / 2 };
    const halfX = (width * Math.abs(out.z) + deep * Math.abs(out.x)) / 2;
    const halfZ = (width * Math.abs(out.x) + deep * Math.abs(out.z)) / 2;
    return { minX: at.x - halfX, maxX: at.x + halfX, minZ: at.z - halfZ, maxZ: at.z + halfZ };
  });
}

/**
 * A counter does not stop the raccoon, and there is not half a metre between
 * one and the kerb. So it is his feet that are kept off it and not his
 * elbows: he passes along the front of it, on the pavement, and never through.
 */
const COUNTER_LEAN_M = 0.37;

function marketRow(): GuideArea {
  const roads = marketRowRoads();
  return {
    id: SEED_DISTRICT,
    solid: marketRowObstacles(),
    noGo: counterFeet(COUNTER_LEAN_M).map((bounds) => ({ why: 'furniture', bounds })),
    roads: roads.network,
    crossings: crossingsOf(roads),
    parked: MARKET_ROW_LAYOUT.dressing.filter((item) => item.kind === 'car'),
    landmarks: namedDoors(SEED_DISTRICT),
    streetNames: namesOf(SEED_DISTRICT, roads.network),
  };
}

function towerQuay(): GuideArea {
  const { plots } = quayKitPlan();
  const doors = quayDoors(plots);
  return {
    id: TOWER_QUAY,
    solid: quayObstacles(),
    noGo: [],
    roads: TOWER_QUAY_ROADS,
    crossings: crossingsOf(layoutRoads(TOWER_QUAY_ROADS)),
    parked: [],
    landmarks: plots.flatMap((plot, k): readonly GuideLandmark[] => {
      const door = doors[k];
      return door === undefined || plot.shop === null
        ? []
        : [{ name: plot.shop.name, x: door.x, z: door.z }];
    }),
    streetNames: namesOf(TOWER_QUAY, TOWER_QUAY_ROADS),
  };
}

function gullPoint(): GuideArea {
  const { bar } = COAST_BEACH;
  const { platform } = COAST_LAYOUT;
  return {
    id: COAST_HALT_ID,
    solid: coastObstacles(),
    noGo: [],
    roads: null,
    crossings: [],
    parked: [],
    landmarks: [
      { name: COAST_BEACH.copy.bar, x: bar.x, z: bar.z - bar.depth },
      {
        name: COAST_COPY.haltName,
        x: (platform.fromX + platform.toX) / 2,
        z: (platform.edgeZ + platform.backZ) / 2,
      },
    ],
    streetNames: new Map(),
  };
}

const MAKERS: Readonly<Record<string, () => GuideArea>> = {
  [SEED_DISTRICT]: marketRow,
  [TOWER_QUAY]: towerQuay,
  [COAST_HALT_ID]: gullPoint,
};

export const GUIDED_AREAS: readonly string[] = Object.keys(MAKERS);

const areas = new Map<string, GuideArea>();
const plans = new Map<string, GuidePlan>();

/** What the guide knows of a street or a room, or null for a place that is neither. */
export function guideArea(id: string): GuideArea | null {
  const held = areas.get(id);
  if (held !== undefined) return held;
  const made = MAKERS[id]?.() ?? roomArea(id);
  if (made === null) return null;
  areas.set(id, made);
  return made;
}

/** The worked-out ways of a place, or null for a place it does not guide. */
export function guidePlan(id: string): GuidePlan | null {
  const held = plans.get(id);
  if (held !== undefined) return held;
  const area = guideArea(id);
  if (area === null) return null;
  let roads: DriveNet | null | undefined;
  const made: GuidePlan = {
    walk: walkGuide(area),
    /* The lanes and their bays take as long again, and only a driver asks. */
    get drive() {
      return (roads ??= driveNet(area));
    },
  };
  plans.set(id, made);
  return made;
}

/**
 * Where a place is on the ground: at its own street door when the world laid
 * one, else the open ground nearest its middle. A place whose district is not
 * walked in the open is a room of its own.
 */
export function spotOf(place: string): GuideSpot | null {
  const district = ancestorOfKind(place, 'district');
  if (district === null) return null;
  const record = REGISTRY.byId.get(place);
  const plan = GUIDED_AREAS.includes(district) ? guidePlan(district) : null;
  if (plan === null) {
    /* No street to stand on: it is the room a journey there ends in. */
    const room = targetFor(place);
    return room === null ? null : { area: room.place, at: room.landing };
  }
  const origin = cityPointOf(REGISTRY.places, district);
  const door = DOORS.get(place) ?? null;
  if (door !== null && district === SEED_DISTRICT) {
    /* A shop that serves from a counter is reached where its customers stand, wherever that is put. */
    const counter = streetCounters(MARKET_ROW_LAYOUT).find((one) => one.venue.place === place);
    if (counter !== undefined)
      return { area: district, at: customerSpot(plan.walk, counter) ?? door };
    return { area: district, at: doorOf(place) === null ? door : doorstepOf(district, door) };
  }
  const city = record?.door ?? cityPointOf(REGISTRY.places, place);
  const local: GuidePoint = { x: city.x - origin.x, z: city.z - origin.z };
  const at = nearestOpen(plan.walk, local);
  return at === null ? null : { area: district, at };
}

/** A doorstep is a pace out from the entrance, and the entrance stands out from the wall. */
const DOORSTEP_TO_DOOR_M = 2.35;
/** The nearest to a door he can stand, and how finely the way up to it is tried. */
const NEAREST_DOOR_M = 0.7;
const DOOR_STEP_M = 0.1;

/** The last clear ground on the way in: a way that stops a pace short of a door leads past it. */
function doorstepOf(
  district: string,
  entrance: GuidePoint & { readonly facing: number },
): GuidePoint {
  const area = guideArea(district);
  if (area === null) return entrance;
  const solids = guideSolids(area);
  const ahead = { x: Math.sin(entrance.facing), z: Math.cos(entrance.facing) };
  for (let on = DOORSTEP_TO_DOOR_M - NEAREST_DOOR_M; on > 0; on -= DOOR_STEP_M) {
    const at = { x: entrance.x + ahead.x * on, z: entrance.z + ahead.z * on };
    if (isWalkable(at.x, at.z, MOVEMENT.radius, solids)) return at;
  }
  return entrance;
}

/**
 * Where a customer stands, by the counter's own word for it. Where that is
 * out in the road, it is the nearest pavement on the way back to the counter.
 */
function customerSpot(
  walk: WalkGuide,
  counter: GuidePoint & { readonly stand: GuidePoint },
): GuidePoint | null {
  const { stand } = counter;
  /* The road is at nought, and even a dropped kerb is not. */
  const height = groundOf(SEED_DISTRICT);
  const metres = Math.hypot(counter.x - stand.x, counter.z - stand.z);
  for (let back = 0; back <= metres; back += DOOR_STEP_M) {
    const t = metres === 0 ? 0 : back / metres;
    const at = { x: stand.x + (counter.x - stand.x) * t, z: stand.z + (counter.z - stand.z) * t };
    const open = (walk.ground.cost[squareAt(walk.ground, at)] ?? 0) > 0;
    if (open && height(at.x, at.z) > 0) return at;
  }
  return nearestOpen(walk, stand);
}

/** A building's own street door, against its wall. Null for a square, which has none. */
export function doorOf(place: string): GuideDoor | null {
  const step = DOORS.get(place);
  if (step === undefined || place === MARKET_ROW_LAYOUT.square?.id) return null;
  return {
    x: step.x + Math.sin(step.facing) * DOORSTEP_TO_DOOR_M,
    z: step.z + Math.cos(step.facing) * DOORSTEP_TO_DOOR_M,
    facing: step.facing,
  };
}

/** The street a point of the city is on, in that street's own metres. Null between them. */
export function streetUnder(at: GuidePoint): GuideSpot | null {
  for (const id of GUIDED_AREAS) {
    const area = REGISTRY.places.has(id) ? guideArea(id) : null;
    if (area === null) continue;
    const origin = cityPointOf(REGISTRY.places, id);
    const local = { x: at.x - origin.x, z: at.z - origin.z };
    const { minX, maxX, minZ, maxZ } = area.solid.arena;
    if (local.x >= minX && local.x <= maxX && local.z >= minZ && local.z <= maxZ) {
      return { area: id, at: local };
    }
  }
  return null;
}
