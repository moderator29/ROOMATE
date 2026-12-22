/**
 * Whether a thing on sale has a model, answered without the models' tables.
 *
 * The till and every shop list ask this from the first screen on, so it reads
 * a bare list of ids (`goodsIds.ts`). The rows, sizes and solids beside them
 * (`goods.ts`) come with the shop.
 */

import { GOODS_MODELLED } from './goodsIds.js';

/**
 * Things the corner shop sells under an id of its own that are the same
 * object as one in the catalogue.
 */
const SAME_AS: Readonly<Record<string, string>> = {
  'fast-kettle': 'kettle-fast',
  'bluetooth-speaker': 'bluetooth-speaker-small',
  'desk-radio': 'desk-radio-fm',
  'tool-box': 'tool-box-basic',
  'wall-poster': 'wall-poster-art',
  'warm-bulb': 'warm-bulb-pack',
  'old-camera': 'old-camera-film',
  'hand-torch': 'hand-torch-led',
  'mop-bucket': 'mop-and-bucket',
  'floor-cushion': 'floor-cushion-big',
  'traffic-cone': 'traffic-cone-orange',
  'lucky-key': 'lucky-key-old',
  'old-ticket': 'old-ticket-stub',
  'stopped-clock': 'stopped-clock-old',
  'pair-of-dice': 'dice-set',
  'bottle-cap': 'bottle-cap-jar',
};

/** The id the model is filed under. */
export const sameGood = (itemId: string): string => SAME_AS[itemId] ?? itemId;

/**
 * Made, and not good enough to charge for: neither sold nor shelved until it
 * is right. The code stays; each says what is wrong with it.
 */
export const GOODS_HELD_BACK: Readonly<Record<string, string>> = {
  'fishing-rod': 'The boot on its line reads as a brown lump stuck to the rod.',
  'nail-clippers': 'Too small and plain to tell what they are, even close to.',
  'telescope-small': 'Shown end on, it is a ball on three legs.',
};

/** Whether the shop has a model of this thing that is fit to sell. */
export function hasGoodsModel(itemId: string): boolean {
  const id = sameGood(itemId);
  return GOODS_MODELLED.has(id) && !Object.hasOwn(GOODS_HELD_BACK, id);
}
