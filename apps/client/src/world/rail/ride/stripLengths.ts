/**
 * Where the long things beside the line (rails, wires, fences, the ground)
 * are cut into lengths.
 *
 * Each was one box 1,800 metres long, running past the lens from far behind
 * it to far ahead. The card works out how deep a thing lies from its own
 * corners, and with corners that far off it was a little wrong all along: a
 * rail outside drew itself in dashes over the seats inside, and over the face
 * of whoever sat there (23 December). Short lengths near the lens, longer
 * ones the further off they lie.
 */

import { TRAIN_RIDE } from '@roomate/content';

/** The station's own track runs this far either side of its middle. */
export const STATION_HALF_LENGTH = 142;
/** How far either side of the train the lineside is drawn. */
export const REACH = 900;

/** From his doorway outwards, metres: every lens of the ride is within a few of it. */
const OUTWARDS = [4, 8, 12, 18, 28, 45, 75, 130, 240, 450] as const;
const [NEAR_X] = TRAIN_RIDE.places.doorway;

export const STRIP_CUTS: readonly number[] = [
  -REACH,
  ...[...OUTWARDS].reverse().map((away) => NEAR_X - away),
  NEAR_X,
  ...OUTWARDS.map((away) => NEAR_X + away),
  REACH,
];

/** The lengths of a strip, from and to along the line, with the station's own track left out. */
export function stripLengths(stationX: number | null): [number, number][] {
  const whole = STRIP_CUTS.slice(1).map((to, i): [number, number] => [STRIP_CUTS[i] ?? to, to]);
  if (stationX === null) return whole;
  const [from, to] = [stationX - STATION_HALF_LENGTH, stationX + STATION_HALF_LENGTH];
  return whole
    .flatMap(([a, b]): [number, number][] => [
      [a, Math.min(b, from)],
      [Math.max(a, to), b],
    ])
    .filter(([a, b]) => b - a > 0.01);
}
