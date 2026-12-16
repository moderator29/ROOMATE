/**
 * What a raccoon's face can say, as numbers.
 *
 * The founder's benchmark asks for characters who are visibly happy, angry,
 * embarrassed, hungry, frustrated and surprised (`docs/ART-DIRECTION.md`).
 * A face here is a handful of dials — how open the lids are, where the brows
 * sit, how the mouth bends — and an expression is one setting of them. The
 * client eases from one setting to the next, so changing mood is a movement
 * and never a cut (`apps/client/src/scene/face/`).
 *
 * Each raccoon keeps his own design: the dials an expression does not name
 * fall back to that raccoon's neutral face in `FACE_RIGS`, so the Bill-Payer
 * is still heavy-lidded when he laughs.
 */

export const EXPRESSIONS = [
  'neutral',
  'happy',
  'angry',
  'embarrassed',
  'hungry',
  'frustrated',
  'surprised',
  'sleepy',
  'sad',
  /* For the comedy library: caught with the food, and the excuse that follows. */
  'guilty',
  'smug',
  /* Eyes shut, jaw slack: for a raccoon asleep in bed or on the sofa. */
  'asleep',
  /* For the line-up and the punchlines: one eye shut, and a look sideways at somebody. */
  'wink',
  'side-eye',
] as const;

export type Expression = (typeof EXPRESSIONS)[number];

/**
 * One setting of every dial on a face.
 *
 * Lids and mouth are fractions of the raccoon's own painted features, so one
 * expression fits a round-eyed rider and a squinting landlord alike.
 */
export interface FaceDials {
  /** Upper lid: 0 shut, 1 the design's own opening, up to 1.35 wide. */
  readonly lid: number;
  /** Lid slant: positive drops the inner corner (cross), negative the outer (sad). */
  readonly lidTilt: number;
  /** Lower lid rising, 0 to 1: a smile pushes the cheeks up into the eyes. */
  readonly squint: number;
  /** Pupil size: 1 the design's own, 0.7 a startled pinprick. */
  readonly pupil: number;
  /** Brows up (positive) or down, in brow heights. */
  readonly browRaise: number;
  /** Inner ends up (positive: worried, pleading) or down (negative: cross). */
  readonly browTilt: number;
  /** Mouth bend: 1 a full smile, -1 a full frown. */
  readonly mouthCurve: number;
  /** Jaw: 0 closed, 1 wide open. */
  readonly mouthOpen: number;
  /** Mouth width against the design's own: 0.5 an "o", 1.2 a grin. */
  readonly mouthWidth: number;
  /** One corner higher than the other: a smirk, a wince. -1 to 1. */
  readonly mouthSkew: number;
  /** A wavering line: the mouth of somebody holding something in. */
  readonly mouthWobble: number;
  /** Teeth showing, 0 to 1: a grin, or gritted. */
  readonly teeth: number;
  /** Tongue out at the corner, 0 to 1: licking the lips. */
  readonly tongue: number;
  /** Colour in the cheeks, 0 to 1. */
  readonly blush: number;
  /** A bead of sweat at the temple, 0 to 1. */
  readonly sweat: number;
  /** Sauce round the mouth, 0 to 1: the evidence in comedy beat #4. */
  readonly sauce: number;
}

export type FaceDialKey = keyof FaceDials;

/** The neutral face of a raccoon with no design of his own. */
export const NEUTRAL_DIALS: FaceDials = {
  lid: 1,
  lidTilt: 0,
  squint: 0,
  pupil: 1,
  browRaise: 0,
  browTilt: 0,
  mouthCurve: 0.15,
  mouthOpen: 0,
  mouthWidth: 1,
  mouthSkew: 0,
  mouthWobble: 0,
  teeth: 0,
  tongue: 0,
  blush: 0,
  sweat: 0,
  sauce: 0,
};

/**
 * What each expression sets. A dial left out keeps the raccoon's own
 * neutral value, which is how every face stays its own design.
 */
export const EXPRESSION_DIALS: Readonly<Record<Expression, Partial<FaceDials>>> = {
  neutral: {},
  happy: {
    lid: 0.85,
    squint: 0.55,
    browRaise: 0.35,
    browTilt: 0.15,
    mouthCurve: 1,
    mouthOpen: 0.6,
    mouthWidth: 1.18,
    teeth: 0.7,
    lidTilt: -0.1,
    blush: 0.25,
  },
  angry: {
    lid: 0.8,
    lidTilt: 0.75,
    squint: 0.25,
    pupil: 0.85,
    browRaise: -0.55,
    browTilt: -1,
    mouthCurve: -0.75,
    mouthOpen: 0.22,
    mouthWidth: 1.05,
    teeth: 1,
  },
  embarrassed: {
    lid: 0.7,
    lidTilt: -0.35,
    squint: 0.3,
    browRaise: 0.25,
    browTilt: 0.7,
    mouthCurve: 0.25,
    mouthWidth: 0.85,
    mouthSkew: 0.45,
    mouthWobble: 0.6,
    blush: 1,
    sweat: 0.7,
  },
  hungry: {
    lid: 1.12,
    pupil: 1.2,
    browRaise: 0.45,
    browTilt: 0.85,
    mouthCurve: 0.35,
    mouthOpen: 0.3,
    mouthWidth: 0.9,
    mouthSkew: -0.3,
    tongue: 1,
  },
  frustrated: {
    lid: 0.62,
    lidTilt: 0.45,
    squint: 0.35,
    browRaise: -0.3,
    browTilt: -0.55,
    mouthCurve: -0.55,
    mouthOpen: 0.08,
    mouthWidth: 1.12,
    mouthSkew: 0.35,
    mouthWobble: 1,
    teeth: 0.6,
    sweat: 1,
  },
  surprised: {
    lid: 1.35,
    lidTilt: 0,
    squint: 0,
    pupil: 0.68,
    browRaise: 1,
    browTilt: 0.35,
    mouthCurve: 0,
    mouthOpen: 1,
    mouthWidth: 0.8,
    mouthSkew: 0,
    teeth: 0,
  },
  sleepy: {
    lid: 0.28,
    lidTilt: -0.25,
    squint: 0.1,
    pupil: 1.05,
    browRaise: -0.15,
    browTilt: 0.35,
    mouthCurve: 0.05,
    mouthOpen: 0.12,
    mouthWidth: 0.8,
    mouthWobble: 0,
  },
  sad: {
    lid: 0.78,
    lidTilt: -0.7,
    squint: 0.12,
    pupil: 1.15,
    browRaise: 0.2,
    browTilt: 1,
    mouthCurve: -0.9,
    mouthOpen: 0.04,
    mouthWidth: 0.9,
    mouthWobble: 0.45,
  },
  guilty: {
    lid: 1.05,
    lidTilt: -0.3,
    pupil: 0.8,
    browRaise: 0.4,
    browTilt: 0.9,
    mouthCurve: -0.2,
    mouthWidth: 1.15,
    mouthSkew: -0.5,
    teeth: 0.85,
    mouthOpen: 0.12,
    sweat: 0.8,
    blush: 0.35,
  },
  asleep: {
    lid: 0,
    lidTilt: -0.2,
    squint: 0.15,
    browRaise: -0.1,
    browTilt: 0.2,
    mouthCurve: 0.1,
    mouthOpen: 0.22,
    mouthWidth: 0.6,
  },
  wink: {
    lid: 1,
    lidTilt: 0.05,
    squint: 0.45,
    browRaise: 0.25,
    browTilt: -0.25,
    mouthCurve: 0.85,
    mouthWidth: 1.1,
    mouthSkew: 0.9,
    teeth: 0.35,
  },
  'side-eye': {
    lid: 0.55,
    lidTilt: 0.3,
    squint: 0.2,
    pupil: 0.9,
    browRaise: -0.15,
    browTilt: -0.45,
    mouthCurve: -0.2,
    mouthWidth: 0.92,
    mouthSkew: -0.55,
  },
  smug: {
    lid: 0.6,
    lidTilt: 0.15,
    squint: 0.2,
    browRaise: 0.15,
    browTilt: -0.35,
    mouthCurve: 0.7,
    mouthWidth: 1.05,
    mouthSkew: 0.8,
  },
};

/**
 * How a face moves between settings and while it is held.
 *
 * Seconds and fractions. The blink is the one thing a face does that the
 * brain notices missing, so it is timed like a person's: every three to six
 * seconds, a tenth of a second shut, now and then twice.
 */
export const FACE_FEEL = {
  /** Time constant of the ease between expressions, seconds (about 0.35 s there). */
  blendSeconds: 0.12,
  /** Brows and mouth lead the eyes a touch, which reads as a reaction rather than a morph. */
  mouthLeadSeconds: 0.08,
  blink: {
    minGapSeconds: 2.6,
    maxGapSeconds: 5.8,
    closeSeconds: 0.07,
    holdSeconds: 0.04,
    openSeconds: 0.12,
    /** One blink in this many comes as a pair. */
    doubleEvery: 5,
  },
  glance: {
    minGapSeconds: 1.4,
    maxGapSeconds: 4.2,
    /** Fraction of the iris travel a glance reaches. */
    reach: 0.55,
    seconds: 0.09,
  },
  /** Small living motion on the brows and mouth, as fractions of a dial. */
  micro: {
    brow: 0.06,
    mouth: 0.05,
    seconds: 3.7,
  },
  /**
   * A take: a surprised face pops past its pose and settles back. The pop
   * peaks `peakSeconds` after the change and is gone by `settleSeconds`;
   * `overshoot` is the fraction of the change it travels beyond.
   */
  take: {
    expressions: ['surprised'] as readonly Expression[],
    overshoot: 0.35,
    peakSeconds: 0.09,
    settleSeconds: 0.45,
  },
  /** One lid lower than the other, as a fraction of the lid: a mirrored face reads as a mask. */
  asymmetry: {
    /* The second eye shut all the way: a wink. */
    wink: 1,
    'side-eye': 0.15,
    smug: 0.3,
    frustrated: 0.18,
    angry: 0.1,
    guilty: 0.12,
    hungry: 0.08,
  } as Readonly<Partial<Record<Expression, number>>>,
  /**
   * The reaction burst on a punchline (`Motion.burst`): whatever the face
   * was saying, the eyes go wide, the brows shoot up and the jaw drops, then
   * it all settles back over `settleSeconds`. Laid over the expression, so a
   * guilty face bursts guilty and an angry one bursts angry.
   */
  burst: {
    dials: { lid: 1.35, pupil: 0.66, browRaise: 1, mouthOpen: 0.85, mouthWidth: 0.82 } as Readonly<
      Partial<FaceDials>
    >,
    peakSeconds: 0.07,
    holdSeconds: 0.22,
    settleSeconds: 0.75,
  },
  /**
   * Eye darts: small, instant jumps of the eyes round where they look, the
   * flick of a mind working. Every `minGap` to `maxGap` seconds, `reach` of
   * the iris travel, landing in `seconds`.
   */
  dart: { minGapSeconds: 0.45, maxGapSeconds: 1.6, reach: 0.16, seconds: 0.025 },
  /** Where the eyes sit in a side-eye when nobody is given to look at: well over to one side. */
  sideEyeGaze: 0.85,
  /**
   * The mouth flapping to a voice (`Motion.talk`, 0 to 1 of loudness).
   *
   * 16 December: the founder found the talking mouths "too big and too wide",
   * a flat pink oval pasted over the muzzle. Now each syllable takes one of
   * the `LIP_SHAPES` below, a small opening in the middle of the mouth line,
   * and the jaw opens at most `open` on top of the expression's own. The
   * loudness rises in `attackSeconds` and falls in `releaseSeconds`; a new
   * syllable starts when the voice climbs past `syllableOn` after dropping
   * under `syllableOff`, and the mouth eases into that syllable's shape over
   * `shapeSeconds`, so it never snaps from one shape to the next.
   */
  lip: {
    open: 0.8,
    attackSeconds: 0.045,
    releaseSeconds: 0.085,
    syllableOn: 0.4,
    syllableOff: 0.25,
    shapeSeconds: 0.06,
  },
  /** A change of thought blinks, unless the face stares (surprise). Seconds since the last blink to allow it. */
  blinkOnChangeAfterSeconds: 0.5,
  /**
   * Peering over the shades, for a raccoon whose lenses hide his eyes: on a
   * punchline the chin dips, the brows go up and the eyes show over the top
   * of the frame for half a second. In and out are `rise` and `fall`, the
   * rest is held.
   */
  peer: {
    seconds: 0.5,
    riseSeconds: 0.1,
    fallSeconds: 0.16,
    headDegrees: 9,
    browRaise: 0.7,
  },
  /** Below this distance in metres from the camera a face is drawn at all. */
  drawWithinM: 22,
} as const;

/**
 * The shapes a talking mouth takes, one per syllable, in turn from a seeded
 * roll so the same line always moves the same way. `open` scales the jaw,
 * `width` the mouth line, and `teeth` is the hint of upper teeth that shows
 * on an open vowel (never on a rounded one), kept under
 * `FACE_DRAW.grittedTeeth` so it is a hint and never a grimace.
 */
export const LIP_SHAPES = [
  /* "ah": the open vowel, a touch of upper teeth. */
  { open: 1, width: 0.96, teeth: 0.45 },
  /* "eh": half open, a little wide. */
  { open: 0.68, width: 1.02, teeth: 0.32 },
  /* "ee": barely open and wide, the teeth just showing. */
  { open: 0.4, width: 1.06, teeth: 0.5 },
  /* "oh": rounded, the corners drawn in. */
  { open: 0.82, width: 0.74, teeth: 0 },
  /* "oo": small and round. */
  { open: 0.48, width: 0.64, teeth: 0 },
  /* "m", "b", "p": nearly shut. */
  { open: 0.16, width: 0.94, teeth: 0 },
] as const satisfies readonly { open: number; width: number; teeth: number }[];

/**
 * Limits on the mouth as it is drawn, whatever the expression, the punchline
 * burst and the voice add up to. `width` bounds the mouth line against the
 * design's own, so its corners stay inside the muzzle on a grin; `open` is
 * the most the jaw opens.
 */
export const MOUTH_LIMITS = { minWidth: 0.6, maxWidth: 1.12, maxOpen: 1 } as const;

/**
 * The dials an expression leaves for the raccoon's own design, with his own
 * take on it where he has one (`FaceRig.expressions`).
 */
export function dialsFor(
  expression: Expression,
  neutral: FaceDials,
  own?: Readonly<Partial<Record<Expression, Partial<FaceDials>>>>,
): FaceDials {
  return { ...neutral, ...EXPRESSION_DIALS[expression], ...own?.[expression] };
}
