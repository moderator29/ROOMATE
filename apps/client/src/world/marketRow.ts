/**
 * Market Row, generated once.
 *
 * The district is a seeded description, so generating it is cheap and
 * identical on every device — but it is still the same street for everybody
 * in the tab, and the player's building has to be found in the same place by
 * the scene, by the portal that leads back into it and by the test that walks
 * out of it. So it is generated here, once, and read from everywhere.
 */

import { DEEP_END_LOT, MARKET_ROW, REGION_CLIMATE, TRAFFIC, squareObjects } from '@roomate/content';
import {
  cameraBlockersOf,
  districtPlanting,
  districtTowers,
  facingRadians,
  generateDistrict,
  plantObstacles,
  skylineRing,
  streetRunOuts,
  streetWall,
  towerBoxes,
  towerObstacles,
  type BuildingRecord,
  type Bounds,
  type CameraBlocker,
  type CityTower,
  type TowerBox,
} from '@roomate/world';
import { crownSigns, shopSigns, type SignQuad } from './city/signPlan.ts';
import { diningFronts, facadeSigns, type FacadeSign } from './city/facadeSignPlan.ts';
import { terraceDiners } from './frontage/terraceDiners.ts';
import type { CrowdPerson } from '@roomate/sim';
import { planBanners, type BannerPlan } from './city/bannerPlan.ts';
import { districtDoors } from './road/doors.ts';
import { streetlightSpots } from './road/streetlights.ts';
import { planFrontage, type FrontagePlan } from './frontage/plan.ts';
import { districtRoadNetwork } from './road/districtNetwork.ts';
import { streetPieces } from './road/furnish.ts';
import { layoutRoads } from './road/layout.ts';

const GENERATED = generateDistrict(MARKET_ROW);

/**
 * Market Row as the game draws it. Its street furniture (lamps, trees,
 * benches, bins, planters) is the road kit's now, on the furniture line
 * (`world/road/furnish.ts`, ROADS.md §5b), so the generator's scattered
 * pieces are left out; its parked cars and market stalls stay.
 */
/*
 * The kerb at the Deep End's door is kept clear: no car is parked across
 * its rope, so a taxi can pull in (for the film, and for a night out).
 * Until the road kit's stop zone lands this is the parked cars left out
 * within `CLUB_KERB` metres of the club's entrance.
 */
const CLUB_LOT = GENERATED.buildings.find((building) => building.id === DEEP_END_LOT) ?? null;
const CLUB_KERB = { along: 12, across: 7 } as const;
const atClubKerb = (x: number, z: number): boolean =>
  CLUB_LOT !== null &&
  Math.abs(x - CLUB_LOT.entrance.x) < CLUB_KERB.along &&
  Math.abs(z - CLUB_LOT.entrance.z) < CLUB_KERB.across;

export const MARKET_ROW_LAYOUT = {
  ...GENERATED,
  dressing: GENERATED.dressing.filter(
    (item) => item.kind === 'stall' || (item.kind === 'car' && !atClubKerb(item.x, item.z)),
  ),
};

/**
 * What a raccoon walking the Row is stopped by.
 *
 * The generator's own boxes are the buildings. The square's furniture is
 * data rather than a building, so its solid pieces are added here: without
 * them a player walks through the fountain, and the one thing worse than a
 * square with nothing in it is a square you can walk through.
 *
 * A footprint is squared off rather than turned. Collision rounds a
 * rotation to a right angle everywhere else in this game, and the widest
 * the error can be on a bench is a few centimetres of elbow room.
 */
const SQUARE_BOXES: readonly Bounds[] =
  MARKET_ROW_LAYOUT.square === null
    ? []
    : squareObjects(MARKET_ROW_LAYOUT.square)
        /* Trees block at the trunk, through the planting's own obstacles. */
        .filter((object) => object.solid && object.kind !== 'park-tree')
        .map((object) => {
          const quarter = Math.round(object.rotation / 90) % 2 !== 0;
          const halfX = (quarter ? object.depth : object.width) / 2;
          const halfZ = (quarter ? object.width : object.depth) / 2;
          return {
            minX: object.x - halfX,
            maxX: object.x + halfX,
            minZ: object.z - halfZ,
            maxZ: object.z + halfZ,
          };
        });

/**
 * Market Row's planting (Lane 28): the layout's street trees and planters
 * grown as library species for Riverside's band, plus the courtyards'
 * hedges and beds. Worked out once, like the layout itself.
 */
export const MARKET_ROW_PLANTING = districtPlanting(
  MARKET_ROW_LAYOUT,
  REGION_CLIMATE['riverside'] ?? 'temperate',
);

/**
 * Downtown's towers, out of the cores of the blocks behind the shops, and
 * the ring of skyscrapers past the district's edge
 * (`docs/design/CITY-LEVEL.md`). Generated once, like the layout.
 */
export const MARKET_ROW_TOWERS: readonly CityTower[] = [
  ...districtTowers(MARKET_ROW_LAYOUT),
  ...skylineRing(
    MARKET_ROW_LAYOUT.bounds,
    undefined,
    streetRunOuts(MARKET_ROW_LAYOUT, TRAFFIC.runOutM),
  ),
];

/**
 * The street wall: the Row's ordinary buildings redrawn as lit shopfront
 * podiums with painted facades above (`world/district/frontage.ts`).
 */
export const MARKET_ROW_WALL = streetWall(MARKET_ROW_LAYOUT);

/** The layout the district's kit draws: everything the street wall did not redraw. */
export const MARKET_ROW_KIT_LAYOUT = {
  ...MARKET_ROW_LAYOUT,
  buildings: MARKET_ROW_LAYOUT.buildings.filter(
    (building) => !MARKET_ROW_WALL.redrawn.has(building.id),
  ),
};

/** Every box the city renderer draws: the street wall, the towers and the skyline. */
export const MARKET_ROW_CITY_BOXES: readonly TowerBox[] = [
  ...MARKET_ROW_WALL.boxes,
  ...MARKET_ROW_TOWERS.flatMap(towerBoxes),
];

/**
 * What the street camera must stay out of: every building of the layout,
 * and the towers and street wall the city kit draws over and beside them
 * (CITY-135: the camera knew only the low buildings, and slid inside a
 * tower the raccoon could not walk through). The skyline ring is left
 * out: the camera is never within a block of it.
 */
export const MARKET_ROW_CAMERA_BLOCKERS: readonly CameraBlocker[] = [
  ...cameraBlockersOf(MARKET_ROW_LAYOUT),
  ...[
    ...MARKET_ROW_WALL.boxes,
    ...MARKET_ROW_TOWERS.filter((tower) => tower.near).flatMap(towerBoxes),
  ].map((box) => ({
    minX: box.minX,
    maxX: box.maxX,
    minZ: box.minZ,
    maxZ: box.maxZ,
    top: box.top,
  })),
];

/**
 * The kit's own shop boards and the towers' crowns. The street wall's
 * fascias are the shops' own brands now (`FacadeSigns`, `SHOP_BRANDS`).
 */
export const MARKET_ROW_SIGNS: readonly SignQuad[] = [
  ...shopSigns(MARKET_ROW_LAYOUT.buildings, MARKET_ROW_WALL.redrawn),
  ...crownSigns(MARKET_ROW_TOWERS),
];

/** The blades and upstairs trades over the Row's shops (`facadeSignPlan.ts`). */
export const MARKET_ROW_FACADE_SIGNS: readonly FacadeSign[] = facadeSigns(MARKET_ROW_WALL.fascias);

/**
 * What the shops on the film streets put out on their own pavement: café
 * terraces, boards, crates, planters and lockers, and bikes on the road
 * kit's hoops (`frontage/plan.ts`). Worked out once, like the layout.
 */
/** The Row's banners, adverts and billboards (`STREET_BANNERS`). */
export const MARKET_ROW_BANNERS: BannerPlan = planBanners({
  lamps: streetlightSpots(
    layoutRoads(districtRoadNetwork(MARKET_ROW_LAYOUT)),
    districtDoors(MARKET_ROW_LAYOUT),
  ),
  fascias: MARKET_ROW_WALL.fascias,
  buildings: MARKET_ROW_LAYOUT.buildings,
  wall: MARKET_ROW_WALL.boxes,
});

export const MARKET_ROW_FRONTAGE: FrontagePlan = (() => {
  const roads = layoutRoads(districtRoadNetwork(MARKET_ROW_LAYOUT));
  const doors = MARKET_ROW_LAYOUT.buildings.map((b) => ({ x: b.entrance.x, z: b.entrance.z }));
  return planFrontage(
    MARKET_ROW_LAYOUT,
    streetPieces(roads, doors).filter((piece) => piece.kind === 'hoops'),
    undefined,
    new Set([DEEP_END_LOT]),
    diningFronts(MARKET_ROW_FACADE_SIGNS),
  );
})();

/** The raccoons at the restaurants' terrace tables on the Row. */
export const MARKET_ROW_TERRACE_DINERS: readonly CrowdPerson[] = terraceDiners(
  'market-row',
  MARKET_ROW_FRONTAGE.seats,
);

/** The district's obstacles, with the square's furniture and the trunks, hedges and planters in them. */
export const MARKET_ROW_OBSTACLES = {
  boxes: [
    ...MARKET_ROW_LAYOUT.obstacles.boxes,
    ...SQUARE_BOXES,
    ...plantObstacles(MARKET_ROW_PLANTING.plants),
    ...towerObstacles(MARKET_ROW_TOWERS),
    ...MARKET_ROW_FRONTAGE.blocks,
  ],
  arena: MARKET_ROW_LAYOUT.obstacles.arena,
};

/** The landmark id of the player's own building, written down once. */
export const HOME_LANDMARK = 'number-14';

/** The player's own building, as the generator placed it on the street. */
export const HOME_ON_STREET =
  MARKET_ROW_LAYOUT.buildings.find((building) => building.landmarkId === HOME_LANDMARK) ?? null;

/**
 * A building on the Row named by a street portal: by its landmark id, or by
 * the generator's own building id for a place that claims a plain lot (the
 * Deep End, `DEEP_END_LOT`) rather than spending district data on a landmark.
 */
export function buildingOnRow(id: string): BuildingRecord | null {
  return (
    MARKET_ROW_LAYOUT.buildings.find(
      (building) => building.landmarkId === id || building.id === id,
    ) ?? null
  );
}

/**
 * The doorstep of a building on the Row: a pace out from the entrance the
 * generator gave it, facing away from it. Number 14 unless another is named.
 *
 * It takes a landmark now because it has to. Every street portal in the game
 * landed on Number 14's doormat, so stepping out of the grocer — or out of
 * the venue on the square, sixty metres away — teleported the player home.
 * A door puts you outside the door you used.
 *
 * This is the arrival the street supplies for itself, and it beats any
 * coordinate typed into a place file — the building knows where its own door
 * is, and a hand-typed pavement position would drift the first time the seed
 * or the lot widths changed.
 */
export function streetDoorstep(landmarkId: string = HOME_LANDMARK): {
  x: number;
  z: number;
  facing: number;
} {
  const home =
    landmarkId === HOME_LANDMARK ? HOME_ON_STREET : (buildingOnRow(landmarkId) ?? HOME_ON_STREET);
  if (home === null) {
    const arena = MARKET_ROW_LAYOUT.obstacles.arena;
    return { x: (arena.minX + arena.maxX) / 2, z: (arena.minZ + arena.maxZ) / 2, facing: 0 };
  }
  /*
   * `entrance.facing` is the way somebody *at* the door looks — back at the
   * building — because that is what a door's interaction point means. So the
   * pavement is the other way, and the doorstep is a pace along the opposite
   * vector. Adding along `entrance.facing` itself put the raccoon a metre and
   * a half inside the wall of Number 14, where the mover had to shove it out
   * before it could walk anywhere, and where the first step onto the street
   * went the wrong way down the Row.
   */
  const inward = facingRadians(home.entrance.facing);
  const facing = inward + Math.PI;
  return {
    x: home.entrance.x - Math.sin(inward) * 1.4,
    z: home.entrance.z - Math.cos(inward) * 1.4,
    facing,
  };
}
