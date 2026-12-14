/**
 * A home's materials: the kit's colours, swapped for the home's own.
 *
 * Lane 7's kit paints every prop from one shared set of tokens (`PALETTE`,
 * `PROPS`, `FLOOR`), which is what keeps Flat 3B one flat: a red sofa, a
 * blue duvet, warm brown wood. The founder's brief is the opposite for the
 * homes: "different designs more modern and furnitures", and the showcase
 * must differ in materials. So a home names a swap, token by token, and the
 * scene paints its interior through it. Same props, same colliders, same
 * draw calls; another home's materials.
 *
 * Keys are the kit's own token values, so a swap follows the kit if a token
 * is retuned. Where two tokens share a value (the sofa fabric and its
 * cushions) they swap together, which is why the cushions are chosen to
 * suit the fabric rather than fight it.
 */

import { FLOOR, PALETTE, PROPS } from '../palette.js';

export type MaterialSwap = Readonly<Record<string, string>>;

/**
 * Studio 12A: `ref-interior-studio-balcony.jpg`. Pale oak floor and joinery,
 * a cream boucle sofa, terracotta and sage soft things, linen at the
 * windows, stone pots.
 */
const PALE_OAK_STUDIO: MaterialSwap = {
  [PALETTE.floorWood]: '#d2b48b',
  [FLOOR.boardJoint]: '#bf9c72',
  [PALETTE.woodWarm]: '#c7a275',
  [PROPS.woodPale]: '#dcc39e',
  [PALETTE.fabric]: '#e9e0d0',
  [PROPS.cushionShade]: '#c27a55',
  [PROPS.linenBlue]: '#ebe4d7',
  [PROPS.linenDeep]: '#a3ad8f',
  [PROPS.rug]: '#ece4d5',
  [PROPS.rugStripe]: '#d6c8ae',
  [PROPS.pot]: '#d8d0c2',
  [PROPS.potDark]: '#bdb3a2',
  [PROPS.tilePale]: '#e8e3da',
};

/** By `InteriorDef.id`. A home with no row is painted in the kit's own colours. */
export const HOME_STYLES: Readonly<Record<string, MaterialSwap>> = {
  'tern-house-12a': PALE_OAK_STUDIO,
};

export function materialSwap(interiorId: string): MaterialSwap | undefined {
  return HOME_STYLES[interiorId];
}
