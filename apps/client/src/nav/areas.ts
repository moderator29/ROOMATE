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
  SEED_DISTRICT,
  TOWER_QUAY,
  TOWER_QUAY_ROADS,
} from '@roomate/content';
import {
  ancestorOfKind,
  cityPointOf,
  driveNet,
  nearestOpen,
  walkGuide,
  type DestinationRecord,
  type GuideArea,
  type GuideLandmark,
  type GuidePlan,
  type GuidePoint,
  type GuideSpot,
} from '@roomate/sim';
import { DOORS, REGISTRY } from '../map/registry.ts';
import { roomArea } from './indoors.ts';
import { coastObstacles } from '../world/coast/play/coastGround.ts';
import { MARKET_ROW_LAYOUT } from '../world/marketRowLayout.ts';
import { marketRowObstacles, marketRowRoads } from '../world/marketRowSolid.ts';
import { layoutRoads } from '../world/road/layout.ts';
import { pedCrossings } from '../world/road/pedCrossings.ts';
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

function marketRow(): GuideArea {
  const roads = marketRowRoads();
  return {
    id: SEED_DISTRICT,
    solid: marketRowObstacles(),
    noGo: [],
    roads: roads.network,
    crossings: pedCrossings(roads),
    parked: MARKET_ROW_LAYOUT.dressing.filter((item) => item.kind === 'car'),
    landmarks: namedDoors(SEED_DISTRICT),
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
    crossings: pedCrossings(layoutRoads(TOWER_QUAY_ROADS)),
    parked: [],
    landmarks: plots.flatMap((plot, k): readonly GuideLandmark[] => {
      const door = doors[k];
      return door === undefined || plot.shop === null
        ? []
        : [{ name: plot.shop.name, x: door.x, z: door.z }];
    }),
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
  const made = { walk: walkGuide(area), drive: driveNet(area) };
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
  const plan = GUIDED_AREAS.includes(district) ? guidePlan(district) : null;
  const record = REGISTRY.byId.get(place);
  if (plan === null) return record === undefined ? null : { area: place, at: record.point };
  const origin = cityPointOf(REGISTRY.places, district);
  const door = DOORS.get(place) ?? null;
  if (door !== null && district === SEED_DISTRICT) return { area: district, at: door };
  const city = record?.door ?? cityPointOf(REGISTRY.places, place);
  const local: GuidePoint = { x: city.x - origin.x, z: city.z - origin.z };
  const at = nearestOpen(plan.walk, local);
  return at === null ? null : { area: district, at };
}
