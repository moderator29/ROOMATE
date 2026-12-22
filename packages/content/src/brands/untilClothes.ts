/**
 * What the clothes shops sell while no garment is passed for sale.
 *
 * A garment waits until it sits right on a raccoon (`wornModels.ts`), and the
 * shops keep their clothing rails for that day. Until then these staples are
 * what is on their shelves: things that suit each shop and are fit to sell.
 * No shop is open with nothing in it (`shopsWithGoods.test.ts`).
 */

/** Laceway and Full Stretch: kit, for whoever sells the legs. */
export const SPORT_STAPLES = [
  'football-ball',
  'basketball',
  'tennis-racket',
  'skipping-rope',
  'resistance-bands',
  'yoga-mat',
  'dumbbell-pair',
  'swim-goggles',
  'skateboard',
] as const;

/** Off The Rail: whatever fits in a bag, and the bags. */
export const BAG_STAPLES = [
  'folding-bag',
  'duffel-bag',
  'wash-bag',
  'packing-cubes',
  'beach-towel',
  'travel-pillow',
  'hair-ties',
  'hand-mirror',
  'throw-blanket',
  'lip-balm',
] as const;

/** Mirror Test: everything a mirror is for. */
export const MIRROR_STAPLES = [
  'hand-mirror',
  'perfume-bottle',
  'make-up-kit',
  'hair-brush',
  'moisturiser-pot',
  'large-suitcase',
  'candle-set',
  'vase-tall',
  'photo-frames',
] as const;

/** Glint Case: small things that catch the light, none of them gold. */
export const GLINT_STAPLES = [
  'snow-globe',
  'disco-ball',
  'lucky-key-old',
  'stopped-clock-old',
  'coin-tray',
  'hand-mirror',
  'candle-set',
  'dice-set',
] as const;
