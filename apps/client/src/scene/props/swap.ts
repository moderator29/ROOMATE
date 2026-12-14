/**
 * The seam where an interior's own look meets the shared prop builders.
 *
 * Every builder paints in one house palette. An interior on the kit is
 * recoloured by swapping that palette: first by its kit style (window
 * frames, curtains, metal), then by the interior's own swap, which wins.
 *
 * `interiorSwap` is the one place an interior's swap is looked up. Lane 26's
 * `materialSwap(interiorId)` (`packages/content/src/homes/styles.ts`) drops
 * in here as the body of `ownSwap`, and every home is recoloured with no
 * other change.
 */

import {
  INTERIOR_STYLES,
  styleSwap,
  type InteriorStyleId,
  type MaterialSwap,
} from '@roomate/content';

const NO_SWAP: MaterialSwap = {};

/** Interiors with a look of their own, by id. Empty until the homes land. */
const OWN_SWAPS: Readonly<Record<string, MaterialSwap>> = {};

/** The interior's own swap, beyond its style. */
function ownSwap(interiorId: string): MaterialSwap {
  return OWN_SWAPS[interiorId] ?? NO_SWAP;
}

/** Everything an interior recolours, its own swap over its style's. */
export function interiorSwap(interiorId: string, style: InteriorStyleId | undefined): MaterialSwap {
  const base = style === undefined ? NO_SWAP : styleSwap(INTERIOR_STYLES[style]);
  return { ...base, ...ownSwap(interiorId) };
}
