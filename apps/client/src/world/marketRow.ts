/**
 * Market Row, generated once.
 *
 * The district is a seeded description, so generating it is cheap and
 * identical on every device — but it is still the same street for everybody
 * in the tab, and the player's building has to be found in the same place by
 * the scene, by the portal that leads back into it and by the test that walks
 * out of it. So it is generated here, once, and read from everywhere.
 */

import { MARKET_ROW } from '@roomate/content';
import { facingRadians, generateDistrict } from '@roomate/world';

export const MARKET_ROW_LAYOUT = generateDistrict(MARKET_ROW);

/** The landmark id of the player's own building, written down once. */
export const HOME_LANDMARK = 'number-14';

/** The player's own building, as the generator placed it on the street. */
export const HOME_ON_STREET =
  MARKET_ROW_LAYOUT.buildings.find((building) => building.landmarkId === HOME_LANDMARK) ?? null;

/**
 * The doorstep of Number 14: a pace out from the entrance the generator gave
 * it, facing away from the building.
 *
 * This is the arrival the street supplies for itself, and it beats any
 * coordinate typed into a place file — the building knows where its own door
 * is, and a hand-typed pavement position would drift the first time the seed
 * or the lot widths changed.
 */
export function streetDoorstep(): { x: number; z: number; facing: number } {
  const home = HOME_ON_STREET;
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
