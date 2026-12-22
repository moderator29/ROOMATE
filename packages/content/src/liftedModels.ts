/**
 * Garments lifted off the cast's own approved models (`tools/garments`), by
 * item id: real fitted cloth, copied from one raccoon and worn by any other
 * it fits.
 *
 * Each row is shaped exactly as a row of commerce's `WORN_MODELS`
 * (`wornModels.ts` on `t22-commerce`: `model`, `liftedFrom`, `slots`,
 * `released`), so that moving a row into that registry is a rename. They are
 * kept here until that shape is on the base. `released` stays false until a
 * garment has been passed on the cast.
 */

import type { CharacterId } from './characters.js';
import { LIFTED_FITS } from './liftedFits.js';
import type { WearSlot } from './wearables.js';

/** One lifted garment, in the shape of a `WORN_MODELS` row. */
export interface LiftedModel {
  /** Path of the model under the client's public assets. */
  readonly model: string;
  /** The cast member whose approved model the cloth was lifted from. */
  readonly liftedFrom: CharacterId;
  /** Every slot the garment fills, the slot it is kept in first. A suit is a top and a bottom. */
  readonly slots: readonly WearSlot[];
  /** On sale. False: drawn on whoever has it on, and on no shelf. */
  readonly released: boolean;
}

/** The item id of bare feet: not cloth over a body, feet in place of a model's own shoes. */
export const BARE_FEET = 'bare-feet';

export const LIFTED_MODELS: Readonly<Record<string, LiftedModel>> = {
  /* The Banker's three-piece: jacket, waistcoat, shirt, tie and trousers. */
  'full-suit': {
    model: '/assets/garments/full-suit.glb',
    liftedFrom: 'banker',
    slots: ['body', 'legs'],
    released: false,
  },
  /* The Musician's denim jacket, worn open: the wearer's own top shows in the front. */
  'denim-jacket': {
    model: '/assets/garments/denim-jacket.glb',
    liftedFrom: 'musician',
    slots: ['body'],
    released: false,
  },
  /*
   * Bare feet, off the Shopkeeper. Worn in the feet slot by a raccoon whose
   * model has shoes on: his own shoes stop being drawn (`meshParts.ts`) and
   * these stand in their place, since there is no foot inside a modelled shoe.
   */
  [BARE_FEET]: {
    model: '/assets/garments/bare-feet.glb',
    liftedFrom: 'shopkeeper',
    slots: ['feet'],
    released: false,
  },
};

/** Whether a lifted garment may be shown, sold or worn on this raccoon. Not lifted: no say. */
export function liftedFits(itemId: string, characterId: CharacterId): boolean {
  const fits = LIFTED_FITS[itemId];
  return fits === undefined || fits.includes(characterId);
}
