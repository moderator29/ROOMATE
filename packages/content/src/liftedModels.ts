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

/**
 * The models each lifted garment fits.
 *
 * Not a range of girth: every raccoon is drawn as modelled now, and what
 * breaks a fit is the model itself (the Boss's long fur, the Server's wide
 * apron), which no one number says. Cloth is never made wider and a body is
 * never rescaled, so a garment is not shown, sold or worn on a model it is
 * not listed for. Judged by eye on the whole cast (`tools/garments/fit.ts`).
 * `WORN_MODELS.fits` has no field for this yet (asked of commerce).
 */
export const LIFTED_FITS: Readonly<Record<string, readonly CharacterId[]>> = {
  /*
   * Not the Boss (his fur stands through the back and chest), the Landlord
   * or the Server (their own wide waistcoat and apron do), nor the Caretaker
   * and the Influencer (a scrap of their own at the tail and the neck).
   */
  'full-suit': [
    'banker',
    'billpayer',
    'freeloader',
    'bosslady',
    'cryptodegen',
    'nightowl',
    'gymbro',
    'rider',
    'shopkeeper',
    'cook',
    'meterreader',
    'nurse',
    'student',
    'musician',
    'techbro',
  ],
  /* Whoever has a list of his own shoes' triangles to leave out (`MESH_PARTS`). */
  [BARE_FEET]: ['student'],
};

/** Whether a lifted garment may be shown, sold or worn on this raccoon. Not lifted: no say. */
export function liftedFits(itemId: string, characterId: CharacterId): boolean {
  const fits = LIFTED_FITS[itemId];
  return fits === undefined || fits.includes(characterId);
}
