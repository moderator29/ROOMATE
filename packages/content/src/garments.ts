/**
 * What a raccoon wears, as data.
 *
 * Matched to `docs/refs/props/sheet-11-wearables.png`: fifteen garments laid
 * flat — tee, hooded top, knitted jumper, denim jacket, raincoat, puffer,
 * work overalls, apron, high-visibility vest, shorts, jeans, tracksuit
 * bottoms, baseball cap, woolly hat, scarf. The sheet is chunky, soft-edged
 * and matte, with the detail level of a prop in the flat: a collar, a cuff,
 * a turn-up, a pocket, and nothing finer than that.
 *
 * Two rules the sheet keeps and this file keeps with it:
 *
 * - **No print.** Not a word, not a logo, not a graphic on any garment. The
 *   sheet has none and `tools/guards/naming.test.ts` would fail one anyway.
 *   A knitted band or a reflective stripe is a shape, not a print.
 * - **Nothing country-specific.** No flag, no national colours worn as one,
 *   no team strip. `packages/world/src/neutrality.test.ts` guards it.
 *
 * `CLAUDE.md` §5 is rule one: the **form** comes off the sheet and the
 * **colour** comes off `palette.ts`, so a garment stands beside the approved
 * raccoons rather than beside somebody else's game.
 *
 * Content holds no drawing, so a garment names a **cut** in plain language
 * and the scene owns the primitives that build it. That also keeps the draw
 * calls honest: a cut is a shape, a colour is a material, and two garments
 * that share both share a batch.
 */

import { PALETTE, PROPS } from './palette.js';
import type { WearSlot } from './wearables.js';

/**
 * The fifteen shapes on the sheet.
 *
 * A cut, not an item: a pair of jeans and a pair of smart trousers are the
 * same `trousers` cut in two colours, which is one shape and one extra
 * material rather than two of each.
 */
export type GarmentCut =
  | 'tee'
  | 'hooded'
  | 'jumper'
  | 'jacket'
  | 'raincoat'
  | 'puffer'
  | 'overalls'
  | 'apron'
  | 'vest'
  | 'shorts'
  | 'trousers'
  | 'joggers'
  | 'peakedCap'
  | 'bobbleHat'
  | 'scarf';

export interface GarmentDef {
  /** The catalogue item this is. Garments are not a second catalogue. */
  readonly itemId: string;
  readonly cut: GarmentCut;
  readonly slot: WearSlot;
  /** The main colour, from `palette.ts`. */
  readonly colour: string;
  /**
   * The second colour: a cuff, a collar, a turn-up, a drawstring, a stripe.
   *
   * The same hex as `colour` when the garment is one colour all through —
   * the woolly hat on the sheet is — and the scene then draws it as a single
   * mesh rather than two, which is a draw call saved.
   */
  readonly trim: string;
}

/**
 * High-visibility yellow.
 *
 * Not in `palette.ts` because nothing in the flat is this colour: it is the
 * same hex the city already puts on its workers in `city/crowd.ts`, so a
 * raccoon in a hi-vis vest and the road crew outside are wearing the same
 * yellow rather than two that nearly match.
 */
const HI_VIS = '#d8c23f';

/**
 * The fifteen garments on the sheet, in the sheet's own reading order.
 *
 * Every id is already in `catalogue/`: this says what a garment *looks* like,
 * never what it costs or which shelf sells it.
 */
export const GARMENTS: readonly GarmentDef[] = [
  // Row one: tee, hooded top, knitted jumper, denim jacket, raincoat.
  { itemId: 'plain-tee', cut: 'tee', slot: 'body', colour: PALETTE.trimWhite, trim: PROPS.linen },
  { itemId: 'hooded-top', cut: 'hooded', slot: 'body', colour: PROPS.leaf, trim: PROPS.linen },
  { itemId: 'wool-jumper', cut: 'jumper', slot: 'body', colour: PROPS.rug, trim: PALETTE.woodWarm },
  {
    itemId: 'denim-jacket',
    cut: 'jacket',
    slot: 'body',
    colour: PROPS.linenBlue,
    trim: PROPS.sky,
  },
  { itemId: 'rain-coat', cut: 'raincoat', slot: 'body', colour: PROPS.gold, trim: PROPS.charcoal },
  // Row two: puffer, overalls, apron, hi-vis vest, shorts.
  {
    itemId: 'puffer-coat',
    cut: 'puffer',
    slot: 'body',
    colour: PROPS.cushion,
    trim: PROPS.cushionShade,
  },
  {
    itemId: 'dungarees',
    cut: 'overalls',
    slot: 'body',
    colour: PROPS.linenDeep,
    trim: PALETTE.accent,
  },
  { itemId: 'rubber-apron', cut: 'apron', slot: 'body', colour: PROPS.rug, trim: PROPS.linen },
  { itemId: 'hi-vis-vest', cut: 'vest', slot: 'body', colour: HI_VIS, trim: PROPS.steel },
  { itemId: 'cotton-shorts', cut: 'shorts', slot: 'legs', colour: PROPS.rail, trim: PROPS.rail },
  // Row three: jeans, tracksuit bottoms, baseball cap, woolly hat, scarf.
  {
    itemId: 'jeans-blue',
    cut: 'trousers',
    slot: 'legs',
    colour: PROPS.linenBlue,
    trim: PROPS.sky,
  },
  {
    itemId: 'tracksuit-bottoms',
    cut: 'joggers',
    slot: 'legs',
    colour: PROPS.charcoal,
    trim: PROPS.linen,
  },
  {
    itemId: 'baseball-cap',
    cut: 'peakedCap',
    slot: 'head',
    colour: PALETTE.trimWhite,
    trim: PROPS.linenBlue,
  },
  {
    itemId: 'wool-beanie',
    cut: 'bobbleHat',
    slot: 'head',
    colour: PROPS.cushion,
    trim: PROPS.cushion,
  },
  { itemId: 'wool-scarf', cut: 'scarf', slot: 'neck', colour: PROPS.linen, trim: PROPS.linenBlue },
];

/**
 * The rest of the catalogue's clothing, dressed in a cut that already exists.
 *
 * Forty-odd garments are on the shelves and fifteen shapes are drawn, so
 * everything else borrows the nearest one and recolours it. That is the whole
 * reason a cut is not an item: a cardigan is a jumper in another wool, and
 * drawing it as one costs a material and no new shape.
 */
export const GARMENT_ALIKES: readonly GarmentDef[] = [
  { itemId: 'striped-tee', cut: 'tee', slot: 'body', colour: PROPS.linen, trim: PROPS.linenBlue },
  { itemId: 'faded-tee', cut: 'tee', slot: 'body', colour: PROPS.rug, trim: PROPS.rug },
  { itemId: 'gym-vest', cut: 'vest', slot: 'body', colour: PALETTE.trimWhite, trim: PROPS.linen },
  { itemId: 'zip-hoodie', cut: 'hooded', slot: 'body', colour: PROPS.charcoal, trim: PROPS.steel },
  {
    itemId: 'knit-cardigan',
    cut: 'jumper',
    slot: 'body',
    colour: PROPS.cork,
    trim: PALETTE.woodWarm,
  },
  { itemId: 'fleece-top', cut: 'jumper', slot: 'body', colour: PROPS.rail, trim: PROPS.rail },
  {
    itemId: 'track-top',
    cut: 'jacket',
    slot: 'body',
    colour: PROPS.charcoal,
    trim: PROPS.linen,
  },
  {
    itemId: 'bomber-jacket',
    cut: 'jacket',
    slot: 'body',
    colour: PROPS.rail,
    trim: PALETTE.accent,
  },
  {
    itemId: 'leather-jacket',
    cut: 'jacket',
    slot: 'body',
    colour: PALETTE.woodWarm,
    trim: PROPS.charcoal,
  },
  {
    itemId: 'denim-shirt',
    cut: 'jacket',
    slot: 'body',
    colour: PROPS.sky,
    trim: PROPS.linenBlue,
  },
  {
    itemId: 'work-shirt',
    cut: 'jacket',
    slot: 'body',
    colour: PROPS.linen,
    trim: PROPS.rug,
  },
  { itemId: 'boiler-suit', cut: 'overalls', slot: 'body', colour: PROPS.rail, trim: PROPS.steel },
  {
    itemId: 'wool-overcoat',
    cut: 'raincoat',
    slot: 'body',
    colour: PALETTE.shadow,
    trim: PROPS.charcoal,
  },
  {
    itemId: 'dressing-gown',
    cut: 'raincoat',
    slot: 'body',
    colour: PROPS.linenBlue,
    trim: PROPS.linen,
  },
  {
    itemId: 'jeans-black',
    cut: 'trousers',
    slot: 'legs',
    colour: PROPS.charcoal,
    trim: PROPS.charcoal,
  },
  {
    itemId: 'smart-trousers',
    cut: 'trousers',
    slot: 'legs',
    colour: PALETTE.shadow,
    trim: PALETTE.shadow,
  },
  {
    itemId: 'cargo-trousers',
    cut: 'joggers',
    slot: 'legs',
    colour: PROPS.rug,
    trim: PROPS.rail,
  },
  {
    itemId: 'swim-shorts',
    cut: 'shorts',
    slot: 'legs',
    colour: PROPS.linenBlue,
    trim: PROPS.linenBlue,
  },
  {
    itemId: 'flat-cap-hat',
    cut: 'peakedCap',
    slot: 'head',
    colour: PROPS.rail,
    trim: PROPS.rail,
  },
  {
    itemId: 'bucket-hat',
    cut: 'bobbleHat',
    slot: 'head',
    colour: PROPS.rug,
    trim: PROPS.rug,
  },
  {
    itemId: 'ear-warmers',
    cut: 'bobbleHat',
    slot: 'head',
    colour: PROPS.charcoal,
    trim: PROPS.charcoal,
  },
  { itemId: 'silk-scarf', cut: 'scarf', slot: 'neck', colour: PROPS.cushion, trim: PROPS.rug },
  /*
   * The worn sheet, `docs/refs/sheets/batch-2E-clothes-worn.png`: twenty
   * outfits on a mannequin, which is the first time the catalogue's smart
   * and sleeping clothes were drawn on a body. Each one here borrows the
   * nearest cut already on the wearables sheet, which is what a cut is for.
   * The dress and the chef's whites are not here: neither has a shape that
   * an existing cut can carry honestly, and a dress drawn as a coat would
   * be a worse answer than no dress at all.
   */
  {
    itemId: 'pyjama-set',
    cut: 'jumper',
    slot: 'body',
    colour: PROPS.linenBlue,
    trim: PROPS.linen,
  },
  { itemId: 'full-suit', cut: 'jacket', slot: 'body', colour: PROPS.charcoal, trim: PROPS.steel },
  {
    itemId: 'smart-blazer',
    cut: 'jacket',
    slot: 'body',
    colour: PROPS.linenDeep,
    trim: PROPS.linen,
  },
  { itemId: 'waistcoat', cut: 'vest', slot: 'body', colour: PALETTE.shadow, trim: PROPS.linen },
  { itemId: 'linen-shirt', cut: 'jacket', slot: 'body', colour: PROPS.linen, trim: PROPS.linen },
  { itemId: 'poncho-wrap', cut: 'raincoat', slot: 'body', colour: PROPS.cork, trim: PROPS.rug },
];

/** Everything with a shape, the sheet's fifteen first. */
export const ALL_GARMENTS: readonly GarmentDef[] = [...GARMENTS, ...GARMENT_ALIKES];

/**
 * How big a garment is on a raccoon, in metres.
 *
 * Tuning, so it lives here rather than in the scene. Measured against
 * `CHARACTER_HEIGHT_M`, the contract every character is seated to, and
 * then scaled by whatever that raccoon actually measures — so a player who
 * has made themselves tall gets a tee that still fits.
 *
 * The proportions are the sheet's: a body garment is a little wider than it
 * is deep, roughly as tall as it is wide, with sleeves about a third of the
 * body's width and a cuff or hem turned back at the end of everything.
 */
export const GARMENT_FIT = {
  /**
   * The torso shell: half-width, half-height, half-depth.
   *
   * Measured off a dressed raccoon in the wardrobe stage rather than guessed:
   * he is about half a metre across the chest with his fur on, so a garment
   * built to a human's proportions sat inside him and his belly came through
   * the front of it.
   */
  body: { halfWidth: 0.25, halfHeight: 0.15, halfDepth: 0.25 },
  /** A sleeve, as the sheet draws them: short on a tee, long on a coat. */
  sleeve: { radius: 0.082, short: 0.15, long: 0.3 },
  /** How thick a cuff, hem, collar or turn-up reads at the game camera. */
  trimDepth: 0.032,
  /** A leg: half-width and the length of a short and a long pair. */
  leg: { halfWidth: 0.088, spread: 0.088, short: 0.16, long: 0.33 },
  /** The crown of a hat, how deep it sits on the skull, and its peak. */
  hat: { radius: 0.2, sink: 0.075, peak: 0.17 },
  /** The ring of a scarf and the tails that hang off it. */
  scarf: { radius: 0.15, thickness: 0.078, tail: 0.16 },
} as const;

/** What a garment looks like, or undefined when nothing has drawn it yet. */
export function garmentFor(itemId: string): GarmentDef | undefined {
  return ALL_GARMENTS.find((entry) => entry.itemId === itemId);
}
