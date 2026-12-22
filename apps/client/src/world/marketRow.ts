/**
 * Market Row as the street draws it, generated once. Where things are is
 * `marketRowLayout.ts` and what stands in the way is `marketRowSolid.ts`:
 * the flat and the map read those, and only the street reads this.
 *
 * The district is a seeded description, so generating it is cheap and
 * identical on every device — but it is still the same street for everybody
 * in the tab, and the player's building has to be found in the same place by
 * the scene, by the portal that leads back into it and by the test that walks
 * out of it. So it is generated here, once, and read from everywhere.
 */

import type { FrontagePlan } from './frontage/plan.ts';
import { cartSigns, streetCarts } from './venue/streetCarts.ts';
import {
  cameraBlockersOf,
  streetWall,
  towerBoxes,
  type CameraBlocker,
  type TowerBox,
} from '@roomate/world';
import { MARKET_ROW_LAYOUT } from './marketRowLayout.ts';
import type { OutdoorWays } from '../scene/camera/streetHeading.ts';
import {
  marketRowFrontage,
  marketRowObstacles,
  marketRowPlanting,
  marketRowRoads,
  marketRowTowers,
} from './marketRowSolid.ts';
import { shopSigns, type SignQuad } from './city/signPlan.ts';
import { planTowerSignage } from './city/towerSignage.ts';
import { facadeSigns, type FacadeSign } from './city/facadeSignPlan.ts';
import { planBanners, type BannerPlan } from './city/bannerPlan.ts';
import { districtDoors } from './road/doors.ts';
import { streetlightSpots } from './road/streetlights.ts';
import { MARKET_ROW_REBUILT, marketRowKitPlan } from './kit/marketRowKit.ts';

export { MARKET_ROW_LAYOUT, HOME_LANDMARK } from './marketRowLayout.ts';

export const MARKET_ROW_PLANTING = marketRowPlanting();
export const MARKET_ROW_TOWERS = marketRowTowers();
export const MARKET_ROW_FRONTAGE: FrontagePlan = {
  ...marketRowFrontage(),
  built: [...marketRowFrontage().built, ...streetCarts(MARKET_ROW_LAYOUT)],
};
export const MARKET_ROW_OBSTACLES = marketRowObstacles();

/**
 * The Row without the buildings the district kit has rebuilt, for everything
 * that dresses a box building by hand (the hero corner's windows, washing
 * lines, chimney smoke): the kit's buildings carry their own.
 */
export const MARKET_ROW_BOX_LAYOUT = {
  ...MARKET_ROW_LAYOUT,
  buildings: MARKET_ROW_LAYOUT.buildings.filter((building) => !MARKET_ROW_REBUILT.has(building.id)),
};

/**
 * The street wall: the Row's ordinary buildings redrawn as lit shopfront
 * podiums with painted facades above (`world/district/frontage.ts`).
 */
export const MARKET_ROW_WALL = streetWall(MARKET_ROW_BOX_LAYOUT);

/** The layout the district's kit draws: everything the street wall did not redraw. */
export const MARKET_ROW_KIT_LAYOUT = {
  ...MARKET_ROW_LAYOUT,
  buildings: MARKET_ROW_LAYOUT.buildings.filter(
    (building) => !MARKET_ROW_WALL.redrawn.has(building.id) && !MARKET_ROW_REBUILT.has(building.id),
  ),
};

/**
 * The buildings the district kit draws in place of boxes (`kit/marketRowKit.ts`):
 * their plots, the names on their boards and their pavement counters.
 */
export const MARKET_ROW_KIT_PLAN = marketRowKitPlan(MARKET_ROW_LAYOUT);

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
 * The kit's own shop boards. The street wall's
 * fascias are the shops' own brands now (`FacadeSigns`, `SHOP_BRANDS`).
 */
export const MARKET_ROW_SIGNS: readonly SignQuad[] = [
  ...shopSigns(
    MARKET_ROW_LAYOUT.buildings,
    new Set([...MARKET_ROW_WALL.redrawn, ...MARKET_ROW_REBUILT]),
  ),
  ...cartSigns(MARKET_ROW_LAYOUT),
];

/** The towers' tenants: crown names, tall banners, roof signs and plates (`towerSignage.ts`). */
export const MARKET_ROW_TOWER_SIGNS: BannerPlan = planTowerSignage(
  MARKET_ROW_TOWERS,
  MARKET_ROW_LAYOUT.bounds,
);

/** The blades and upstairs trades over the Row's shops (`facadeSignPlan.ts`). */
export const MARKET_ROW_FACADE_SIGNS: readonly FacadeSign[] = facadeSigns(MARKET_ROW_WALL.fascias);

/** The Row's banners, adverts and billboards (`STREET_BANNERS`). */
export const MARKET_ROW_BANNERS: BannerPlan = planBanners({
  lamps: streetlightSpots(marketRowRoads(), districtDoors(MARKET_ROW_LAYOUT)),
  fascias: MARKET_ROW_WALL.fascias,
  buildings: MARKET_ROW_LAYOUT.buildings,
  wall: MARKET_ROW_WALL.boxes,
});

/** The Row's streets and its square, for the camera to look along (`scene/camera/streetHeading.ts`). */
export const MARKET_ROW_WAYS: OutdoorWays = {
  streets: MARKET_ROW_LAYOUT.streets,
  squares: MARKET_ROW_LAYOUT.square === null ? [] : [MARKET_ROW_LAYOUT.square],
};
