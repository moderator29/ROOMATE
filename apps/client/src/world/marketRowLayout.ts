/**
 * Market Row's plan: where its buildings, streets and doors are, and nothing
 * about how it looks. The flat, the map and the way home all read it, so it
 * is the cheap part on its own (a hundredth of what the drawn street in
 * `marketRow.ts` takes to work out), and the flat never pays for the rest.
 */

import { DEEP_END_LOT, MARKET_ROW, ROW_ARRIVAL } from '@roomate/content';
import {
  facingRadians,
  generateDistrict,
  type BuildingRecord,
  type DressingRecord,
} from '@roomate/world';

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

/**
 * A neighbour's car at the kerb between the Late Shelf and Number 14: the
 * near thing on the road side of the first view down the Row. A car and not a
 * van, which stood as a white wall across half the street. Gives its place up
 * to a car of the player's own (`parkedClearOf`).
 */
const ROW_NEIGHBOUR: DressingRecord = {
  id: 'row-neighbour',
  kind: 'car',
  x: -23.8,
  z: 20.6,
  rotationY: Math.PI / 2,
  scale: 1,
  colour: GENERATED.def.palette.trim,
};

export const MARKET_ROW_LAYOUT = {
  ...GENERATED,
  dressing: [
    ...GENERATED.dressing.filter(
      (item) => item.kind === 'stall' || (item.kind === 'car' && !atClubKerb(item.x, item.z)),
    ),
    ROW_NEIGHBOUR,
  ],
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
 * generator gave it, looking along the front. Number 14 unless another is named.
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
  /* Number 14's own step is the district's arrival, chosen for the view down the Row. */
  if (landmarkId === HOME_LANDMARK) return { ...ROW_ARRIVAL };
  const home = buildingOnRow(landmarkId) ?? HOME_ON_STREET;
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
  return {
    x: home.entrance.x - Math.sin(inward) * DOORSTEP_OUT_M,
    z: home.entrance.z - Math.cos(inward) * DOORSTEP_OUT_M,
    facing: alongTheFront(home, inward),
  };
}

/** Out from the entrance point, which is itself a pace clear of the door (`ROW_ARRIVAL`). */
const DOORSTEP_OUT_M = 0.25;

/**
 * The way a raccoon looks as he steps out: along the shopfronts, whichever
 * way Fairlight Square lies. Facing straight out he looked across the road,
 * and the camera behind him was in the wall.
 */
function alongTheFront(home: BuildingRecord, inward: number): number {
  const { square } = MARKET_ROW_LAYOUT;
  const along = inward + Math.PI / 2;
  if (square === null) return along;
  const toSquare = (square.x - home.x) * Math.sin(along) + (square.z - home.z) * Math.cos(along);
  return toSquare >= 0 ? along : along + Math.PI;
}
