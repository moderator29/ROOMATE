/**
 * The homes a flat's room can be.
 *
 * A home is served when it is on this list and content has it: its floor,
 * walls, spawn points, seats and beds are then all read from it. Getting on
 * the list is earned, not declared: `servedHomes.test.ts` walks a bot
 * through every home here, thing to thing, and lives a day of flatmates in
 * it. A home that is still being built is not on it, and a flat asked for
 * as that home opens as the present one.
 */

import { FLAT_3B, INTERIORS, type ApartmentDef, type InteriorDef } from '@roomate/content';

/** The home everybody has, and what any flat falls back to. */
export const PRESENT_HOME: ApartmentDef = FLAT_3B;

/** By interior id. To serve the loft: finish it, add `loft-3b`, and run the test. */
export const SERVED_HOMES: readonly string[] = [PRESENT_HOME.id];

/** A home people live in says how many it sleeps; any other interior does not. */
function isHome(interior: InteriorDef): interior is ApartmentDef {
  return 'sleeps' in interior && typeof interior.sleeps === 'number';
}

/** The home under this id if this server serves it, or null. */
export function servedHome(id: string): ApartmentDef | null {
  if (!SERVED_HOMES.includes(id)) return null;
  const found = Object.values(INTERIORS).find((interior) => interior.id === id);
  return found !== undefined && isHome(found) ? found : null;
}
