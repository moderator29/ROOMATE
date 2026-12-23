/**
 * Which interiors are somebody's home, by what the place is: it is let as
 * one (`venue.kind`), or it is the floor up its own stairs. Everything else,
 * and whatever is built next, is somewhere people go.
 */

import { SEED_PLACES } from '../city/places.js';
import { INTERIORS, PORTALS } from './index.js';
import { interiorSetting } from './surround.js';

const LET = SEED_PLACES.filter(({ venue }) => venue?.kind === 'home').map(({ id }) => id);

const HOMES: ReadonlySet<string> = new Set(
  [
    ...LET,
    ...PORTALS.flatMap(({ kind, from, to }) =>
      kind === 'stair' && to !== null && LET.includes(from) ? [to] : [],
    ),
  ].flatMap((place) => INTERIORS[place]?.id ?? []),
);

/**
 * A hall drawn whole by a scene of its own, walls and all: the club, the
 * terminal. Its walls do not fade for the lens as the interior kit's do.
 */
export function drawsItsOwnWalls(interiorId: string): boolean {
  const { ownGrounds, openAir } = interiorSetting(interiorId);
  return ownGrounds === true && openAir !== true && !isHomeInterior(interiorId);
}

export function isHomeInterior(interiorId: string): boolean {
  return HOMES.has(interiorId);
}
