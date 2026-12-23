/**
 * A thing too big for one paw: against his chest, a paw round either side.
 *
 * Until 23 December it only hung in front of him with his arms at his sides,
 * and a box of cereal was a tin in one paw. Pure numbers, in the raccoon's
 * own space, so the thing and the paws are always asked about the same box.
 */

type Vec3 = readonly [number, number, number];

/** Across, up and front to back, metres. */
export type BoxSize = Vec3;

export interface Armful {
  /** Where the middle of the box's underside goes. */
  readonly base: Vec3;
  /** Where his wrists go: left (+x), then right. */
  readonly wrists: readonly [Vec3, Vec3];
}

/** Clear of his fur, metres: held against him, not in him. */
const CLEAR_M = 0.012;
/** How far down the box his paws take it, as a share of its height off the base. */
const TAKES_AT = 0.32;
/** A wrist stands this far off the side of the box, the thickness of a paw, metres. */
const PAW_M = 0.03;
/** And this far back from the box's middle, so the fingers lie along its side, metres. */
const WRIST_BACK_M = 0.05;
/** The top of the box comes no higher than this share of the way up his trunk: his chin is his own. */
const UNDER_CHIN = 0.95;

/** Where an armful sits on a trunk: `chest` the middle of its front, `tall` its height, metres. */
export function armfulOn(chest: Vec3, tall: number, box: BoxSize): Armful {
  const [x, y, z] = chest;
  const [wide, high, deep] = box;
  const top = Math.min(y + high / 2, y - tall / 2 + tall * UNDER_CHIN);
  const base: Vec3 = [x, top - high, z + CLEAR_M + deep / 2];
  const wrist = (side: 1 | -1): Vec3 => [
    x + side * (wide / 2 + PAW_M),
    base[1] + high * TAKES_AT,
    base[2] - WRIST_BACK_M,
  ];
  return { base, wrists: [wrist(1), wrist(-1)] };
}
