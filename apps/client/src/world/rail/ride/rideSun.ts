/** The sun of the ride, in the station's frame: one place in the sky at every hour. */
export const SUN: readonly [number, number, number] = [-70, 95, 60];
/** Its shadow picture is a square this far either side of the train, metres. */
export const SUN_HALF_M = 70;
/**
 * How far along the line a tree or a mast can stand and still be in that
 * picture, metres. Further off nothing it shades is ever drawn with a shadow.
 */
export const SHADOW_REACH = 135;
