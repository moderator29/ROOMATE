/**
 * Where each raccoon's face is, measured off his own model.
 *
 * The nineteen models are generated, one mesh and one painted texture each,
 * with the eyes, nose and mouth painted on. The face system draws its eyes,
 * brows and mouth over the painted ones in the model's own bind space (the
 * mesh's `position` attribute before skinning, x across, y up, the face
 * towards +z), so these numbers are read off the bind-pose mesh rendered
 * flat from the front with its texture (`tools/faces/measure.py`) and are
 * in the same units: the model's longest side is 2.
 *
 * Everything is symmetric: `x` is the distance of the right-hand feature
 * from the middle of the face. Colours are the texture's own, sampled
 * beside each feature, so a drawn lid is the fur it closes over and the
 * muzzle laid over a painted mouth is the muzzle round it.
 *
 * `style` says what the design shows of the eyes:
 * - `open`: eyes on the fur, or behind clear glasses; drawn in full.
 * - `tinted`: eyes behind dark lenses, as the approved T-poses draw them;
 *   drawn in full and seen through the lens tint.
 * - `hidden`: mirrored shades; the eyes are never seen, and the brows and
 *   mouth carry the face, as on the approved Boss.
 */

import type { CharacterId } from '../characters.js';
import type { Expression, FaceDials } from './expressions.js';

export type EyeStyle = 'open' | 'tinted' | 'hidden';

export interface FaceRig {
  readonly eye: {
    readonly x: number;
    readonly y: number;
    readonly rx: number;
    readonly ry: number;
    readonly style: EyeStyle;
    readonly iris: number;
    /** What a closing lid is drawn in: the mask fur, or the lens. */
    readonly lid: number;
  };
  /** The lens a tinted eye is seen through; null for none. */
  readonly lens: {
    readonly x: number;
    readonly y: number;
    readonly rx: number;
    readonly ry: number;
    readonly colour: number;
  } | null;
  readonly brow: { readonly x: number; readonly y: number; readonly colour: number };
  readonly nose: { readonly y: number; readonly rx: number; readonly ry: number };
  /** The painted mouth's middle and half its width, and the muzzle round it. */
  readonly mouth: {
    readonly y: number;
    readonly halfWidth: number;
    readonly muzzle: number;
    /**
     * The mouth is modelled, teeth and all, not painted: nothing covers it
     * and nothing is drawn over it, for its edges and shadows show through
     * any paint. His own mouth stays, and the brows carry the change.
     */
    readonly sculpted?: boolean;
  };
  /** The cloth of a hat that comes down to the brows, as his texture has it: no brow is drawn on it. */
  readonly hat?: number;
  /** The design's own face: the dials this raccoon has when he feels nothing. */
  readonly neutral: Partial<FaceDials>;
  /** Lashes flicked out from the upper lid: part of the Boss Lady's read. */
  readonly lashes?: boolean;
  /**
   * His own take on an expression, laid over the shared one: behind shades
   * the mouth carries the face, so each roommate's mouth is his own.
   */
  readonly expressions?: Readonly<Partial<Record<Expression, Partial<FaceDials>>>>;
  /**
   * A hood whose brim stands proud of the face: from a slight height its edge
   * cut across the shades and the brows (advisor's notes, 16 December). The
   * brim, the head's vertices above `above` and in front of `from`, is eased
   * back towards `from` (keeping `keep` of its overhang) and lifted `lift`.
   */
  readonly hood?: {
    readonly above: number;
    readonly from: number;
    readonly keep: number;
    readonly lift: number;
    readonly halfWidth: number;
  };
}

export const FACE_RIGS: Partial<Readonly<Record<CharacterId, FaceRig>>> = {
  banker: {
    eye: { x: 0.12, y: 0.655, rx: 0.05, ry: 0.04, style: 'tinted', iris: 0x3a2418, lid: 0x2b2724 },
    lens: { x: 0.145, y: 0.66, rx: 0.12, ry: 0.06, colour: 0x2b2724 },
    brow: { x: 0.135, y: 0.74, colour: 0x5d5a5a },
    nose: { y: 0.575, rx: 0.05, ry: 0.03 },
    mouth: { y: 0.512, halfWidth: 0.08, muzzle: 0xf2ece5 },
    neutral: { lid: 0.8, mouthCurve: -0.1 },
  },
  billpayer: {
    eye: {
      x: 0.12,
      y: 0.552,
      rx: 0.055,
      ry: 0.038,
      style: 'tinted',
      iris: 0x3a2418,
      lid: 0x191814,
    },
    lens: { x: 0.145, y: 0.53, rx: 0.125, ry: 0.07, colour: 0x191814 },
    brow: { x: 0.14, y: 0.63, colour: 0x4b4649 },
    nose: { y: 0.445, rx: 0.06, ry: 0.03 },
    mouth: { y: 0.38, halfWidth: 0.07, muzzle: 0xf3f3ea },
    neutral: { lid: 0.55, mouthCurve: -0.45, browTilt: 0.2 },
    /* The worried smile: glad, and already doing the sums. */
    expressions: {
      happy: { mouthCurve: 0.65, mouthOpen: 0.25, teeth: 0.4, browTilt: 0.85, mouthWobble: 0.35 },
      smug: { mouthCurve: 0.4, browTilt: 0.6, mouthWobble: 0.25 },
    },
  },
  boss: {
    eye: { x: 0.15, y: 0.54, rx: 0.05, ry: 0.045, style: 'hidden', iris: 0x3a2418, lid: 0x241711 },
    lens: { x: 0.16, y: 0.54, rx: 0.14, ry: 0.09, colour: 0x241711 },
    brow: { x: 0.16, y: 0.645, colour: 0x1f1411 },
    nose: { y: 0.44, rx: 0.068, ry: 0.025 },
    mouth: { y: 0.38, halfWidth: 0.12, muzzle: 0x8e6049 },
    neutral: { mouthCurve: 0.6, mouthSkew: 0.15 },
    /* Calm smirk-anger: he never shouts. The brows come down and the smirk stays. */
    expressions: {
      angry: { mouthCurve: 0.25, mouthSkew: 0.75, mouthOpen: 0, teeth: 0, browRaise: -0.8 },
      frustrated: { mouthCurve: 0.1, mouthSkew: 0.6, mouthWobble: 0.2, teeth: 0 },
    },
  },
  caretaker: {
    eye: { x: 0.14, y: 0.48, rx: 0.05, ry: 0.045, style: 'hidden', iris: 0x3a2418, lid: 0x020000 },
    lens: { x: 0.14, y: 0.48, rx: 0.12, ry: 0.08, colour: 0x020000 },
    brow: { x: 0.14, y: 0.575, colour: 0x331405 },
    nose: { y: 0.378, rx: 0.06, ry: 0.03 },
    mouth: { y: 0.315, halfWidth: 0.1, muzzle: 0xf1bc89 },
    hat: 0x562b66,
    neutral: { mouthCurve: 0.55 },
  },
  cook: {
    eye: { x: 0.15, y: 0.36, rx: 0.05, ry: 0.045, style: 'hidden', iris: 0x3a2418, lid: 0x020203 },
    lens: { x: 0.15, y: 0.36, rx: 0.13, ry: 0.07, colour: 0x020203 },
    brow: { x: 0.15, y: 0.45, colour: 0x171717 },
    nose: { y: 0.248, rx: 0.055, ry: 0.032 },
    mouth: { y: 0.193, halfWidth: 0.1, muzzle: 0xe7dbd3 },
    hat: 0xe67b0d,
    neutral: { mouthCurve: 0.3 },
  },
  cryptodegen: {
    eye: { x: 0.15, y: 0.635, rx: 0.05, ry: 0.045, style: 'hidden', iris: 0x3a2418, lid: 0x272224 },
    lens: { x: 0.16, y: 0.635, rx: 0.14, ry: 0.065, colour: 0x272224 },
    brow: { x: 0.15, y: 0.745, colour: 0x383539 },
    nose: { y: 0.576, rx: 0.048, ry: 0.026 },
    mouth: { y: 0.47, halfWidth: 0.11, muzzle: 0xd8cfd1, sculpted: true },
    neutral: { mouthCurve: 0.95, mouthOpen: 0.75, teeth: 1, mouthWidth: 1.05 },
  },
  freeloader: {
    eye: {
      x: 0.112,
      y: 0.607,
      rx: 0.05,
      ry: 0.032,
      style: 'tinted',
      iris: 0x3a2418,
      lid: 0x291e11,
    },
    lens: { x: 0.15, y: 0.61, rx: 0.13, ry: 0.055, colour: 0x291e11 },
    brow: { x: 0.14, y: 0.69, colour: 0x251a0f },
    nose: { y: 0.543, rx: 0.05, ry: 0.03 },
    mouth: { y: 0.465, halfWidth: 0.1, muzzle: 0xe6cca7 },
    neutral: { lid: 0.5, mouthCurve: 0.35, browTilt: 0.15 },
    /* The lazy half-smile: one corner up, no effort spent on the other. */
    expressions: {
      happy: { mouthCurve: 0.7, mouthSkew: 0.65, mouthOpen: 0.15, teeth: 0.2, mouthWidth: 1.05 },
      smug: { mouthCurve: 0.6, mouthSkew: 0.85, mouthOpen: 0 },
      guilty: { mouthCurve: 0.3, mouthSkew: 0.7 },
    },
  },
  gymbro: {
    eye: { x: 0.14, y: 0.6, rx: 0.045, ry: 0.04, style: 'hidden', iris: 0x3a2418, lid: 0x49261c },
    lens: { x: 0.15, y: 0.595, rx: 0.12, ry: 0.055, colour: 0x49261c },
    brow: { x: 0.15, y: 0.63, colour: 0x3d140c },
    nose: { y: 0.545, rx: 0.047, ry: 0.025 },
    mouth: { y: 0.488, halfWidth: 0.09, muzzle: 0xf6c2a9 },
    /* His headband. */
    hat: 0xc1000d,
    neutral: { mouthCurve: 0.4 },
    /* All teeth, all the time: a grin, a grimace and a war cry are the same mouth. */
    expressions: {
      happy: { teeth: 1, mouthOpen: 0.75, mouthWidth: 1.32, mouthCurve: 1 },
      angry: { teeth: 1, mouthOpen: 0.45, mouthWidth: 1.25 },
      smug: { teeth: 1, mouthOpen: 0.2, mouthWidth: 1.2, mouthCurve: 0.85 },
      surprised: { teeth: 0.8 },
    },
  },
  influencer: {
    eye: { x: 0.15, y: 0.535, rx: 0.05, ry: 0.045, style: 'hidden', iris: 0x3a2418, lid: 0x1c1c1c },
    lens: { x: 0.16, y: 0.535, rx: 0.14, ry: 0.085, colour: 0x1c1c1c },
    brow: { x: 0.16, y: 0.635, colour: 0x492e33 },
    nose: { y: 0.432, rx: 0.042, ry: 0.028 },
    mouth: { y: 0.385, halfWidth: 0.05, muzzle: 0xe8e0d2 },
    hat: 0xda3876,
    neutral: { mouthCurve: 0.15, mouthSkew: 0.2 },
  },
  landlord: {
    eye: { x: 0.09, y: 0.623, rx: 0.045, ry: 0.027, style: 'open', iris: 0x3a3a48, lid: 0x3d3332 },
    lens: null,
    brow: { x: 0.11, y: 0.695, colour: 0x2e2625 },
    nose: { y: 0.563, rx: 0.046, ry: 0.028 },
    mouth: { y: 0.48, halfWidth: 0.09, muzzle: 0xc4b1a3 },
    neutral: { lid: 0.55, mouthCurve: -0.6, browTilt: -0.2 },
  },
  meterreader: {
    eye: { x: 0.105, y: 0.657, rx: 0.05, ry: 0.04, style: 'open', iris: 0x2a1c16, lid: 0x3b3133 },
    lens: null,
    brow: { x: 0.12, y: 0.725, colour: 0x574544 },
    nose: { y: 0.593, rx: 0.045, ry: 0.022 },
    mouth: { y: 0.508, halfWidth: 0.08, muzzle: 0xe5d2cb },
    neutral: { lid: 1, mouthCurve: 0 },
  },
  musician: {
    eye: { x: 0.15, y: 0.565, rx: 0.05, ry: 0.045, style: 'hidden', iris: 0x3a2418, lid: 0x000000 },
    lens: { x: 0.16, y: 0.565, rx: 0.13, ry: 0.06, colour: 0x000000 },
    brow: { x: 0.16, y: 0.645, colour: 0x2b1614 },
    nose: { y: 0.469, rx: 0.055, ry: 0.033 },
    mouth: { y: 0.405, halfWidth: 0.1, muzzle: 0xc8957a },
    hat: 0xc80d1f,
    neutral: { mouthCurve: 0.4 },
  },
  nightowl: {
    eye: { x: 0.1, y: 0.565, rx: 0.055, ry: 0.03, style: 'tinted', iris: 0x3a2418, lid: 0x302620 },
    lens: { x: 0.15, y: 0.555, rx: 0.13, ry: 0.07, colour: 0x302620 },
    brow: { x: 0.14, y: 0.665, colour: 0x241d19 },
    nose: { y: 0.503, rx: 0.048, ry: 0.03 },
    mouth: { y: 0.443, halfWidth: 0.11, muzzle: 0xfbdccc },
    neutral: { lid: 0.45, mouthCurve: 0.3 },
    /* Measured off the bind mesh: the brim is navy above 0.7 and forward of 0.47. */
    hood: { above: 0.69, from: 0.47, keep: 0.3, lift: 0.035, halfWidth: 0.32 },
  },
  nurse: {
    eye: { x: 0.115, y: 0.612, rx: 0.058, ry: 0.042, style: 'open', iris: 0x5a4030, lid: 0x4a3a33 },
    lens: null,
    brow: { x: 0.12, y: 0.7, colour: 0x7c6255 },
    nose: { y: 0.541, rx: 0.046, ry: 0.028 },
    mouth: { y: 0.47, halfWidth: 0.07, muzzle: 0xefcbb8 },
    neutral: { lid: 0.9, mouthCurve: 0.1 },
  },
  rider: {
    eye: { x: 0.107, y: 0.614, rx: 0.05, ry: 0.037, style: 'open', iris: 0x2a1810, lid: 0x2b1d17 },
    lens: null,
    brow: { x: 0.12, y: 0.69, colour: 0x8d451f },
    nose: { y: 0.527, rx: 0.05, ry: 0.03 },
    mouth: { y: 0.46, halfWidth: 0.08, muzzle: 0xfad9c1 },
    neutral: { lid: 1, mouthCurve: 0.2 },
  },
  server: {
    eye: { x: 0.15, y: 0.56, rx: 0.05, ry: 0.045, style: 'hidden', iris: 0x3a2418, lid: 0x2e2720 },
    lens: { x: 0.16, y: 0.56, rx: 0.14, ry: 0.09, colour: 0x2e2720 },
    brow: { x: 0.16, y: 0.65, colour: 0x2b2625 },
    nose: { y: 0.425, rx: 0.055, ry: 0.035 },
    mouth: { y: 0.35, halfWidth: 0.11, muzzle: 0xefe7de },
    neutral: { mouthCurve: 0.45 },
  },
  shopkeeper: {
    eye: { x: 0.15, y: 0.545, rx: 0.05, ry: 0.045, style: 'hidden', iris: 0x3a2418, lid: 0x261e17 },
    lens: { x: 0.16, y: 0.545, rx: 0.14, ry: 0.095, colour: 0x261e17 },
    brow: { x: 0.16, y: 0.65, colour: 0x201b1a },
    nose: { y: 0.444, rx: 0.055, ry: 0.022 },
    mouth: { y: 0.378, halfWidth: 0.11, muzzle: 0xe7dedf },
    neutral: { mouthCurve: 0.45 },
  },
  student: {
    eye: { x: 0.125, y: 0.567, rx: 0.06, ry: 0.05, style: 'open', iris: 0x2c2a30, lid: 0x1e1a1b },
    lens: null,
    brow: { x: 0.13, y: 0.69, colour: 0x474042 },
    nose: { y: 0.485, rx: 0.045, ry: 0.022 },
    mouth: { y: 0.406, halfWidth: 0.07, muzzle: 0xcec5be },
    neutral: { lid: 1.05, mouthCurve: 0.05, browTilt: 0.3 },
  },
  /*
   * The Boss Lady wears the Student's body (`tools/characters/make-bosslady.ts`),
   * so her face sits where his does; lashes, a soft blush, a firmer set brow
   * and a pursed mouth make it hers.
   */
  bosslady: {
    eye: { x: 0.125, y: 0.567, rx: 0.06, ry: 0.05, style: 'open', iris: 0x3b2a33, lid: 0x1e1a1b },
    lens: null,
    brow: { x: 0.13, y: 0.69, colour: 0x2c2224 },
    nose: { y: 0.485, rx: 0.045, ry: 0.022 },
    mouth: { y: 0.406, halfWidth: 0.065, muzzle: 0xd8c9c1 },
    /* A soft colour in the cheeks at rest: her one touch of make-up. */
    neutral: { lid: 0.92, mouthCurve: 0.1, browTilt: -0.15, blush: 0.3 },
    lashes: true,
  },
  techbro: {
    eye: { x: 0.13, y: 0.63, rx: 0.045, ry: 0.035, style: 'hidden', iris: 0x3a2418, lid: 0x292321 },
    lens: { x: 0.15, y: 0.65, rx: 0.13, ry: 0.07, colour: 0x292321 },
    brow: { x: 0.15, y: 0.745, colour: 0x201c1c },
    nose: { y: 0.555, rx: 0.045, ry: 0.032 },
    mouth: { y: 0.493, halfWidth: 0.08, muzzle: 0xf3ede5 },
    neutral: { mouthCurve: 0.1 },
  },
};

/** Drawing sizes shared by every face, in the same bind units. */
export const FACE_DRAW = {
  /** Brow stroke length and thickness against the eye's width. */
  browLength: 2.4,
  browThickness: 1.3,
  /**
   * Behind glasses the brows sit this far above the top of the lens, in the
   * face's own units, so they show on fur instead of on the frame; and they
   * span this share of the lens.
   */
  browAboveFrame: 0.04,
  browLensSpan: 1.05,
  /**
   * The least a brow's value stands off the fur under it, 0 to 1 as the eye
   * sees it: darker, or a touch lighter where the fur is near black already.
   */
  browStep: 0.09,
  /** The soft edge round a brow: light on pale fur, dark on dark. Never the brow itself. */
  browLight: 0xe9dfd0,
  browDark: 0x1a1412,
  /**
   * How much lighter than the mask a closing lid is drawn, so the lid reads on a dark mask.
   * A blink's value: it goes as the lid closes, and a lid held shut is the mask's own colour.
   */
  lidLift: 0.16,
  /** The lash line along a lid is never lighter than this share of the lid's own colour. */
  lashUnderLid: 0.6,
  /** A lid darker than this (linear light) cannot carry a darker lash line: it is drawn lighter, by this much. */
  lashDarkBelow: 0.035,
  lashLiftOnDark: 0.07,
  /**
   * Behind dark lenses (`tinted` and `hidden`) the brows and mouth carry the
   * face, so they are drawn bigger and the brows move further, with a softer
   * edge so a bigger brow still reads as fur and not paint.
   */
  shaded: {
    /* Was 1.4: a talking Gym Bro opened right across his muzzle (16 December). */
    mouth: 1.1,
    browThickness: 1.4,
    browLength: 1.15,
    browMove: 1.4,
    /** Brow edge softness, as a share of the stroke's thickness. */
    browSoft: 0.28,
    /**
     * At the play camera a shaded face is a few dozen pixels tall, and the
     * Boss's feelings ran together (15 December). The brows and mouth are
     * pushed further from his neutral by up to `gain` as the head shrinks on
     * screen: none while it is `noneAbovePx` tall or more, all of it at
     * `fullBelowPx` or less. `headMetres` is the head's height for the sum.
     */
    far: { gain: 1.5, fullBelowPx: 45, noneAbovePx: 120, headMetres: 0.3 },
  },
  /** How far a full raise lifts the brows, and a full tilt turns them, in eye heights. */
  browLift: 1.35,
  browTilt: 1.15,
  /** How far a full lid slant drops a corner, and a full squint lifts the lower lid, in eye heights. */
  lidTilt: 0.85,
  squintLift: 1.6,
  /** Mouth line thickness and the depth of a full smile, in mouth half-widths. Pushed for a phone held sideways. */
  mouthLine: 0.12,
  /**
   * What the lips' line is drawn in, and how much of the muzzle it takes on.
   * The painted mouths are a thin near-black line; until 22 December this was
   * twice as thick in a colour that came out mid-grey, and a closed mouth
   * read as a bar across the muzzle.
   */
  mouthLineColour: 0x342421,
  mouthLineMuzzle: 0.03,
  /** How close a colour's red, green and blue shares are to the hat's to be hat (all), and to be fur (none). */
  hatNear: 0.1,
  hatFar: 0.2,
  mouthBend: 0.66,
  /**
   * The open mouth, against the half-width (16 December: it was a flat oval
   * 1.5 half-widths tall and the full width of the mouth line). A full jaw
   * drops `mouthDrop` and lifts the upper lip `mouthLift`; the opening spans
   * `mouthSpan` of the line, so its corners stay closed inside the muzzle.
   */
  mouthDrop: 0.82,
  mouthLift: 0.12,
  mouthSpan: 0.6,
  /** The deepest a jaw drops, against the opening's half-width. */
  mouthDeepest: 1.2,
  /** Teeth past this on a barely open mouth are a grimace, filling it; below it, a hint under the lip. */
  grittedTeeth: 0.55,
  /**
   * How much of the eye a dark lens lets through, 0 to 1. Was 0.5: the eyes
   * were lost behind the lens on several faces (advisor's notes, 16 December).
   */
  lensShow: 0.78,
  /** The patch of muzzle laid over the painted mouth, in half-widths. */
  eraseWide: 1.5,
  eraseTall: 0.75,
  /** Cheek colour at full blush. */
  blush: 0xff6f7d,
  /** The inside of the mouth: lit near the lips, deep at the back. */
  mouthInside: 0x4a1a1c,
  mouthDeep: 0x170708,
  tongue: 0xb85a5e,
  teeth: 0xf1ece2,
  sauce: 0xa8321c,
  sweat: 0xbfe6ff,
} as const;
