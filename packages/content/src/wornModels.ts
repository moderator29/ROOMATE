/**
 * Fitted models for things that are worn, by item id.
 *
 * A row here is a real model file: cloth that sits right on a raccoon and
 * moves with the body. A row is drawn on whoever owns the thing; it is sold
 * only once its `released` is true, and only to the characters it fits. This is the
 * one gate for clothes: a lifted or generated garment arrives as a row here
 * and nowhere else. Every other worn thing in the game is a few
 * boxes and spheres built in code, and none passed that look; they stay in
 * the data, stay owned and stay worn where a player already has them, and
 * are not sold. `docs/team/garment-inventory.md` lists each one and the
 * files that would fill this registry.
 */

import type { CharacterId } from './characters.js';
import type { WearSlot } from './wearables.js';

/** One fitted model of a worn thing: the file, the slots it fills, who it fits, and whether it is sold. */
export interface WornModel {
  /** Path of the model under the client's public assets. */
  readonly model: string;
  /** The cast member whose approved model the cloth was lifted from, if it was. */
  readonly liftedFrom?: string;
  /**
   * Every slot this one garment fills, the slot it is kept in first. A full
   * suit is `['body', 'legs']`: a top and a bottom at once, so nothing else
   * can be worn on either with it (`equip` in `wearables.ts`). Shoes are
   * always their own item. Left out, it fills only its catalogue slot.
   */
  readonly slots?: readonly WearSlot[];
  /**
   * The characters it fits, by id. Not a range of size: every raccoon is
   * drawn as modelled, and what breaks a fit is the model itself (long fur,
   * a wide apron of its own), which no one number says. Left out, it fits
   * everyone. A raccoon not listed is never shown it, sold it or dressed
   * in it; judged by eye on the whole cast (`tools/garments/fit.ts`).
   */
  readonly fits?: { readonly models: readonly CharacterId[] };
  /**
   * On sale. A row with this false is real cloth that is drawn on whoever
   * owns it, and is not on any shelf: it has a model, and has not yet been
   * passed on the cast. Setting it true is the whole act of releasing it.
   */
  readonly released: boolean;
}

export type WornModels = Readonly<Record<string, WornModel>>;

export const WORN_MODELS: WornModels = {
  /*
   * The Banker's three-piece: jacket, waistcoat, shirt, tie and trousers.
   * On the four it was judged clean on, standing and walking, 22 December;
   * everybody else is off it by measure or by eye. The Nurse stands with her
   * paws together in front of her, and they go in through the waistcoat. Not
   * released: the coordinator passes it.
   */
  'full-suit': {
    model: '/assets/garments/full-suit.glb',
    liftedFrom: 'banker',
    slots: ['body', 'legs'],
    fits: { models: ['freeloader', 'cryptodegen', 'rider', 'banker'] },
    released: false,
  },
};

/** Whether this worn thing has a fitted model at all, released or not. */
export function hasWornModel(itemId: string, models: WornModels = WORN_MODELS): boolean {
  return itemId in models;
}

/** Whether this worn thing has a fitted model that has been passed for sale. */
export function isReleased(itemId: string, models: WornModels = WORN_MODELS): boolean {
  return models[itemId]?.released === true;
}

/**
 * Whether a worn thing fits this character. True for anything with no
 * stated list, and for a caller that does not say who is asking.
 */
export function fitsWearer(
  itemId: string,
  characterId?: string,
  models: WornModels = WORN_MODELS,
): boolean {
  const fits = models[itemId]?.fits;
  if (fits === undefined || characterId === undefined) return true;
  return fits.models.some((id) => id === characterId);
}
