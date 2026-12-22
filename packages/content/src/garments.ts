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
import { workKitFor } from './work/kit.js';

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
  | 'brimHat'
  | 'softHat'
  | 'visor'
  | 'helmet'
  | 'crown'
  | 'scarf'
  /*
   * The accessory sheets of 10 December, which are not clothes and are not a
   * second catalogue either: a cut is a shape, so a bag and a pair of frames
   * are cuts like any other. `docs/refs/accessories/2026-12-10-bags.png` and
   * `2026-12-10-glasses-and-eyewear.png`.
   */
  | 'backpack'
  | 'crossbody'
  | 'tote'
  | 'glasses'
  | 'shades'
  | 'goggles'
  /*
   * Work kit, ruled on 14 December: the pieces a job issues for a shift.
   * They are worn over a character's own look, never instead of it, and
   * are listed in `work/kit.ts` rather than the catalogue because nothing
   * sells them.
   */
  | 'hardHat'
  | 'tabard'
  | 'whiteCoat'
  | 'lanyard'
  | 'toolBelt'
  | 'boots'
  | 'clogs'
  /* Lane 22: the court's long gown, closed at the front, knee length. */
  | 'gown'
  /* ROOMATE cabin crew's wings: a gold pin on the chest, the airline's own mark. */
  | 'wingPin';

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
    slot: 'outer',
    colour: PROPS.linenBlue,
    trim: PROPS.sky,
  },
  { itemId: 'rain-coat', cut: 'raincoat', slot: 'outer', colour: PROPS.gold, trim: PROPS.charcoal },
  // Row two: puffer, overalls, apron, hi-vis vest, shorts.
  {
    itemId: 'puffer-coat',
    cut: 'puffer',
    slot: 'outer',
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
    slot: 'outer',
    colour: PROPS.rail,
    trim: PALETTE.accent,
  },
  {
    itemId: 'leather-jacket',
    cut: 'jacket',
    slot: 'outer',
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
    slot: 'outer',
    colour: PALETTE.shadow,
    trim: PROPS.charcoal,
  },
  {
    itemId: 'dressing-gown',
    cut: 'raincoat',
    slot: 'outer',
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
    /* A brim right round and no bobble: the bucket hat was drawn with one. */
    itemId: 'bucket-hat',
    cut: 'brimHat',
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
    slot: 'outer',
    colour: PROPS.linenDeep,
    trim: PROPS.linen,
  },
  { itemId: 'waistcoat', cut: 'vest', slot: 'body', colour: PALETTE.shadow, trim: PROPS.linen },
  { itemId: 'linen-shirt', cut: 'jacket', slot: 'body', colour: PROPS.linen, trim: PROPS.linen },
  { itemId: 'poncho-wrap', cut: 'raincoat', slot: 'outer', colour: PROPS.cork, trim: PROPS.rug },
];

/**
 * The accessory sheets of 10 December, in cuts of their own.
 *
 * What is matched, in two lines, as `CLAUDE.md` §5 asks:
 *
 * 1. `2026-12-10-bags.png` — a soft chunky box with a flat front pocket, two
 *    fat shoulder straps and a grab loop on top, with the zip pulls and
 *    buckles picked out in a second colour. The sheet's black pack with gold
 *    hardware (row one) and its olive utility pack (row two) are the two it
 *    is built from.
 * 2. `2026-12-10-glasses-and-eyewear.png` — one soft rounded frame with a
 *    bridge and two arms, the lens tint doing the work between a reading
 *    pair, a dark pair and a mirrored pair.
 *
 * What is deliberately **not** taken from the bags sheet: the crown, star,
 * bunny face, paw print, heart and skull patches. Those are prints, and no
 * garment in ROOMATE carries one (`CLAUDE.md` §5, §6, and the rule at the
 * top of this file).
 */
export const ACCESSORY_PIECES: readonly GarmentDef[] = [
  /* Bags. The dark pack with gold hardware, the tan satchel, the canvas tote. */
  {
    itemId: 'backpack-day',
    cut: 'backpack',
    slot: 'back',
    colour: PROPS.charcoal,
    trim: PROPS.gold,
  },
  {
    itemId: 'shoulder-bag',
    cut: 'crossbody',
    slot: 'back',
    colour: PALETTE.woodWarm,
    trim: PROPS.gold,
  },
  { itemId: 'tote-bag', cut: 'tote', slot: 'back', colour: PROPS.linen, trim: PROPS.leafDeep },
  /* Eyewear: one frame, four tints. */
  {
    itemId: 'reading-glasses',
    cut: 'glasses',
    slot: 'face',
    colour: PROPS.charcoal,
    trim: PROPS.glass,
  },
  {
    itemId: 'round-glasses',
    cut: 'glasses',
    slot: 'face',
    colour: PALETTE.woodWarm,
    trim: PROPS.glass,
  },
  {
    itemId: 'square-glasses',
    cut: 'glasses',
    slot: 'face',
    colour: PROPS.rail,
    trim: PROPS.glass,
  },
  {
    itemId: 'dark-sunglasses',
    cut: 'shades',
    slot: 'face',
    colour: PROPS.charcoal,
    trim: PROPS.screen,
  },
  {
    itemId: 'mirror-shades',
    cut: 'shades',
    slot: 'face',
    colour: PROPS.steel,
    trim: PROPS.sky,
  },
  {
    itemId: 'sport-goggles',
    cut: 'goggles',
    slot: 'face',
    colour: PROPS.rail,
    trim: PROPS.water,
  },
  /*
   * The rest of `2026-12-10-hats-and-headwear.png`. Every one of these was
   * on the shelves and drawn on a raccoon's head as a plain wooden block,
   * because no cut on the clothing sheet could carry it: a brim right round
   * is not a peak over the brow, a visor has no crown at all, and a helmet
   * is not a bobble hat.
   */
  { itemId: 'straw-hat', cut: 'brimHat', slot: 'head', colour: PROPS.rug, trim: PALETTE.woodWarm },
  {
    itemId: 'wide-brim-hat',
    cut: 'brimHat',
    slot: 'head',
    colour: PALETTE.shadow,
    trim: PROPS.linen,
  },
  { itemId: 'head-wrap', cut: 'softHat', slot: 'head', colour: PROPS.cushion, trim: PROPS.rug },
  {
    itemId: 'bandana-tie',
    cut: 'softHat',
    slot: 'head',
    colour: PROPS.linenBlue,
    trim: PALETTE.trimWhite,
  },
  { itemId: 'visor-cap', cut: 'visor', slot: 'head', colour: PROPS.leaf, trim: PALETTE.trimWhite },
  {
    itemId: 'cycle-helmet',
    cut: 'helmet',
    slot: 'head',
    colour: PROPS.linenDeep,
    trim: PALETTE.trimWhite,
  },
  { itemId: 'party-crown', cut: 'crown', slot: 'head', colour: PROPS.gold, trim: PROPS.gold },
];

/** Everything with a shape, the sheet's fifteen first. */
export const ALL_GARMENTS: readonly GarmentDef[] = [
  ...GARMENTS,
  ...GARMENT_ALIKES,
  ...ACCESSORY_PIECES,
];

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
  /**
   * A bag, as `docs/refs/accessories/2026-12-10-bags.png` draws one.
   *
   * The sheet's packs are chunky and nearly as wide as the body that carries
   * them, with a soft front pocket, two fat straps and a grab loop on top.
   * Measured against the torso in `body` above: a pack about three fifths of
   * the chest's width, two thirds of its height, and shallow enough that a
   * raccoon seen from the side is still a raccoon.
   */
  bag: {
    halfWidth: 0.15,
    halfHeight: 0.17,
    depth: 0.16,
    /** The front pocket panel, as a share of the body it sits on. */
    pocket: 0.62,
    /** A shoulder strap, and the crossbody band round the chest. */
    strap: 0.05,
    /** How thick the grab loop and the buckles read at the game camera. */
    hardware: 0.016,
  },
  /**
   * Frames, from `docs/refs/accessories/2026-12-10-glasses-and-eyewear.png`.
   *
   * One shape carries every tint, which is what the sheet's own fifteen
   * pairs are: the same frame in another colour with another lens behind it.
   * Sized to the face the head measurement hands back, so a wide head gets
   * wide frames rather than a pair that stops at its cheeks.
   */
  glasses: {
    /** Half the width across both lenses: the frame's full reach. */
    halfWidth: 0.105,
    lens: 0.042,
    /** How far out from the face the lens sits, and how thick the rim is. */
    stand: 0.014,
    rim: 0.012,
    /** The arm down each side of the head. */
    arm: 0.1,
  },
  /**
   * Work kit (`work/kit.ts`), drawn against a measured body rather than a
   * fixed shell.
   *
   * A tabard, a coat or an apron is built round the trunk in `body` above
   * and then stretched to the trunk this raccoon actually has, measured off
   * the skin: the front of the belly, the back, the width across. That is
   * the difference from the clothing cuts, which are rigid shells and stay
   * off the body until they are made as skinned clothing.
   */
  kit: {
    /** How far a tabard or coat rises above the trunk's top and drops below its bottom. */
    rise: 0.035,
    drop: 0.09,
    /** A coat's skirt, below the tabard's hem. */
    coatSkirt: 0.08,
    /** A court gown falls to the knee: this far below the tabard's hem. */
    gownSkirt: 0.18,
    /** How much wider a gown is at the hem than at the chest. */
    gownFlare: 1.18,
    /**
     * How far a panel stands off the measured trunk, as a share of it. The
     * trunk is measured on the skin's 97th percentile, and an approved
     * model's own apron, overalls or chef's jacket stands proud of that:
     * without the clearance a coat was drawn inside them.
     */
    clearance: 1.12,
    /** How thick a panel is, and how proud a reflective band stands of it. */
    panel: 0.018,
    band: 0.032,
    /** The waist a belt is drawn round at scale 1: across and front to back. */
    waist: { width: 0.44, depth: 0.38, height: 0.05 },
    /** A foot a boot is drawn round at scale 1, and how thick its sole is. */
    foot: { width: 0.12, length: 0.22, height: 0.1, sole: 0.03 },
    /** A staff card on its cord: plain, no print. */
    card: { width: 0.07, height: 0.095, drop: 0.2 },
  },
} as const;

/**
 * What a garment looks like, or undefined when nothing has drawn it yet.
 *
 * Issued work kit answers here too, after everything a shop sells: a hard
 * hat is drawn by the same rule as a cap.
 */
export function garmentFor(itemId: string): GarmentDef | undefined {
  return ALL_GARMENTS.find((entry) => entry.itemId === itemId) ?? workKitFor(itemId);
}

/**
 * Tops cut from the raccoon's own skinned body (`scene/skinnedGarment.ts`),
 * so they bend with him on every model of the 28-joint rig. Ruled
 * 15 December: only what is drawn on the raccoon is sold, and a rigid shell
 * round a trunk is not drawn (it read as a pack on the back). A cut listed
 * here is drawn; any other body or legs cut is not, and its items stay off
 * the shelves (`MISSING_WEARABLES`).
 */
export interface SkinnedCutDef {
  /**
   * Seen on all nine rigs and passed: only then is it sold. Until it is,
   * the cut is drawn wherever it is worn (the wear grid) and its items stay
   * on `MISSING_WEARABLES`.
   */
  readonly released: boolean;
  /** Joints whose vertices the garment may cover, without the rig prefix. */
  readonly covers: readonly string[];
  /**
   * Where it ends: each a plane across the bone from one joint to the next,
   * `at` of the way along (past 1 is beyond the second), cutting away the
   * side toward `to`. Clean lines for a hem, cuffs and a collar.
   */
  readonly edges: readonly { readonly from: string; readonly to: string; readonly at: number }[];
  /** How far the cloth stands off the fur, as a share of the body's height. */
  readonly thickness: number;
  /** Relaxing passes that turn fur spikes into cloth. */
  readonly smooth: number;
  /** Width of the collar, cuffs and hem drawn in the trim colour, as a share of the body's height. */
  readonly trimWidth: number;
  /** The most the cloth swells to clear the fur under it, as a share of the body's height. */
  readonly furCover: number;
  /** Knit or cloth: how rough the surface reads. */
  readonly roughness: number;
}

const TRUNK = ['Spine', 'Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder'] as const;

export const SKINNED_CUTS: Partial<Readonly<Record<GarmentCut, SkinnedCutDef>>> = {
  /* The template: a heavy knit, long sleeves to the wrist, a hem over the hips. */
  jumper: {
    released: false,
    covers: [
      ...TRUNK,
      'Neck',
      'Hips',
      'LeftUpLeg',
      'RightUpLeg',
      'LeftArm',
      'RightArm',
      'LeftForeArm',
      'RightForeArm',
      'LeftHand',
      'RightHand',
    ],
    edges: [
      /* The hem, a little below the hip joint and above the crotch. */
      { from: 'Spine1', to: 'Hips', at: 1.25 },
      /* The collar, at the base of the neck. */
      { from: 'Spine1', to: 'Neck', at: 0.95 },
      /* The cuffs, at the wrist. */
      { from: 'LeftArm', to: 'LeftHand', at: 0.97 },
      { from: 'RightArm', to: 'RightHand', at: 0.97 },
    ],
    thickness: 0.014,
    smooth: 24,
    trimWidth: 0.022,
    furCover: 0.05,
    roughness: 0.95,
  },
};

/** Whether a garment is drawn on the raccoon as skinned cloth. */
export function isSkinnedGarment(itemId: string): boolean {
  const cut = garmentFor(itemId)?.cut;
  return cut !== undefined && SKINNED_CUTS[cut] !== undefined;
}

/** Whether a skinned garment has passed on every rig, and so may be sold. */
export function isReleasedSkinned(itemId: string): boolean {
  const cut = garmentFor(itemId)?.cut;
  return cut !== undefined && SKINNED_CUTS[cut]?.released === true;
}
