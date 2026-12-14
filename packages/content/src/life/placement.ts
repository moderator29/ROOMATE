/**
 * Where people sit and stand, as one table for the whole game.
 *
 * The founder, 14 December: "characters jam-packed in one place" and "make it
 * organized neat street". Two lanes had answered that twice with different
 * numbers: the people in a place (Lane 1's `CROWD_SPACING`) and the street
 * crowd (Lane 17's posts). A pavement terrace is both a street and a place,
 * so it is one rule (`packages/sim/src/ai/place/placement.ts`) read from one
 * table with a row per kind of ground. Decided by the main coordinator,
 * 14 December (`docs/design/CITY-LIFE.md` §12).
 */

export interface PlacementRule {
  /** Never closer than this to anybody else standing, centre to centre, in metres. */
  readonly minGap: number;
  /** A spot is crowded if `maxNear` people already stand within this many metres of it. */
  readonly radius: number;
  readonly maxNear: number;
  /** Two seats closer than this are neighbours; strangers leave one free between them while they can. */
  readonly seatNeighbour: number;
}

export type PlacementGround = 'indoor' | 'outdoor';

export const PEOPLE_PLACEMENT: Readonly<Record<PlacementGround, PlacementRule>> = {
  /*
   * A waiting room, a terminal, a ward: tighter than a pavement, and the
   * numbers Lane 1 tuned against the Mend and the airport.
   */
  indoor: { minGap: 0.62, radius: 1.2, maxNear: 2, seatNeighbour: 0.75 },
  /*
   * A pavement: a post keeps nearly a frontage step (`CROWD.posts`) from
   * anybody else's, and no more than two others within three metres, the
   * distance a clump is measured over on Market Row.
   */
  outdoor: { minGap: 2.66, radius: 3, maxNear: 2, seatNeighbour: 0.75 },
};
