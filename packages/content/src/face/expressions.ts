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
  /* The punchline lands: eyes squeezed, jaw wide, the whole face in it (16 December). */
  'laughing',
  /*
   * The wider range (16 December, follow-up 16): the founder loved the sheets
   * and asked for faces that flow and live. Each has its own brow, lid, mouth
   * and head tilt (`EXPRESSION_POSTURE`), so it reads from across the flat.
   */
  'giggle',
  'cheeky',
  'gasp',
  'disgusted',
  'suspicious',
  'eye-roll',
  'pleading',
  'proud',
  'love-struck',
  'nervous',
  'yawn',
  'crying-laughing',
  'scheming',
  'sulking',
  'deadpan',
  'starstruck',
  /* Lips closed round a rim, cheeks drawn in a little: a bottle, a mug, a straw. */
  'drinking',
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
  /** Tears welling and running from the lower lids, 0 to 1: laughing till it hurts, or sulking. */
  readonly tears: number;
  /** Cheeks drawn in and lips pushed out round something, 0 to 1. */
  readonly cheeksIn: number;
  /** Sparkle in the eyes, 0 to 1: bigger catch-lights and a star glint (starstruck, love-struck). */
  readonly sparkle: number;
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
  tears: 0,
  cheeksIn: 0,
  sparkle: 0,
};

/**
 * What each expression sets. A dial left out keeps the raccoon's own
 * neutral value, which is how every face stays its own design.
 */
export const EXPRESSION_DIALS: Readonly<Record<Expression, Partial<FaceDials>>> = {
  neutral: {},
  happy: {
    lid: 0.85,
    squint: 0.65,
    browRaise: 0.5,
    browTilt: 0.2,
    mouthCurve: 1,
    mouthOpen: 0.7,
    mouthWidth: 1.22,
    teeth: 0.7,
    lidTilt: -0.1,
    blush: 0.25,
  },
  angry: {
    lid: 0.8,
    lidTilt: 0.75,
    squint: 0.25,
    pupil: 0.85,
    browRaise: -0.8,
    browTilt: -1,
    mouthCurve: -0.9,
    mouthOpen: 0.3,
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
    lid: 0.7,
    lidTilt: -0.9,
    squint: 0.12,
    pupil: 1.15,
    browRaise: 0.35,
    browTilt: 1,
    mouthCurve: -1,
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
    lid: 0.55,
    lidTilt: 0.2,
    squint: 0.3,
    browRaise: 0.3,
    browTilt: -0.5,
    mouthCurve: 0.8,
    mouthWidth: 1.1,
    mouthSkew: 1,
  },
  laughing: {
    lid: 0.3,
    lidTilt: -0.2,
    squint: 0.9,
    browRaise: 0.55,
    browTilt: 0.45,
    mouthCurve: 1,
    mouthOpen: 0.95,
    mouthWidth: 1.2,
    teeth: 0.8,
    blush: 0.4,
  },
  /* Trying not to: the mouth pressed into a wobbly grin, eyes creased, cheeks pink. */
  giggle: {
    lid: 0.55,
    lidTilt: -0.15,
    squint: 0.7,
    browRaise: 0.35,
    browTilt: 0.6,
    mouthCurve: 0.9,
    mouthOpen: 0.15,
    mouthWidth: 0.95,
    mouthSkew: 0.2,
    mouthWobble: 0.7,
    blush: 0.6,
  },
  /* Up to something and pleased about it: one brow up, a lopsided toothy grin. */
  cheeky: {
    lid: 0.8,
    lidTilt: 0.1,
    squint: 0.45,
    browRaise: 0.55,
    browTilt: -0.35,
    mouthCurve: 0.95,
    mouthOpen: 0.25,
    mouthWidth: 1.12,
    mouthSkew: 0.8,
    teeth: 0.75,
    tongue: 0.35,
  },
  /* The breath in: eyes as wide as they go, pupils tiny, a round "o" of a mouth. */
  gasp: {
    lid: 1.35,
    squint: 0,
    pupil: 0.6,
    browRaise: 1,
    browTilt: 0.6,
    mouthCurve: -0.15,
    mouthOpen: 0.85,
    mouthWidth: 0.62,
    teeth: 0,
  },
  /* The fridge smell: nose screwed up, upper lip curled, one side of the mouth dragged down. */
  disgusted: {
    lid: 0.5,
    lidTilt: 0.55,
    squint: 0.7,
    pupil: 0.85,
    browRaise: -0.5,
    browTilt: -0.75,
    mouthCurve: -0.85,
    mouthOpen: 0.22,
    mouthWidth: 1.08,
    mouthSkew: -0.7,
    teeth: 0.6,
    mouthWobble: 0.25,
  },
  /* Who ate my noodles: lids narrowed flat, one brow down, the mouth a tight line pulled aside. */
  suspicious: {
    lid: 0.42,
    lidTilt: 0.15,
    squint: 0.45,
    pupil: 0.85,
    browRaise: -0.35,
    browTilt: -0.3,
    mouthCurve: -0.25,
    mouthWidth: 0.8,
    mouthSkew: 0.5,
  },
  /* Heavens: the eyes go up and over, lids half down, the mouth flat and fed up. */
  'eye-roll': {
    lid: 0.62,
    lidTilt: -0.1,
    squint: 0.1,
    browRaise: 0.45,
    browTilt: 0.1,
    mouthCurve: -0.35,
    mouthWidth: 0.92,
    mouthSkew: -0.4,
  },
  /* Puppy eyes: big wet eyes, huge pupils, brows up in the middle, a small trembling pout. */
  pleading: {
    lid: 1.25,
    lidTilt: -0.5,
    pupil: 1.35,
    browRaise: 0.6,
    browTilt: 1,
    mouthCurve: -0.35,
    mouthOpen: 0.05,
    mouthWidth: 0.72,
    mouthWobble: 0.75,
    sparkle: 0.7,
    tears: 0.2,
  },
  /* Chin up, chest out: lids relaxed and lowered, a closed, satisfied smile. */
  proud: {
    lid: 0.62,
    lidTilt: -0.05,
    squint: 0.4,
    browRaise: 0.45,
    browTilt: -0.15,
    mouthCurve: 0.85,
    mouthWidth: 1.08,
    blush: 0.2,
  },
  /* Dinner, or the new neighbour: soft dreamy lids, sparkling eyes, a melted smile, pink cheeks. */
  'love-struck': {
    lid: 0.72,
    lidTilt: -0.45,
    squint: 0.35,
    pupil: 1.3,
    browRaise: 0.55,
    browTilt: 0.8,
    mouthCurve: 0.75,
    mouthOpen: 0.12,
    mouthWidth: 0.9,
    blush: 1,
    sparkle: 1,
  },
  /* Rent is due: brows knotted up, a wide gritted grimace, a bead of sweat. */
  nervous: {
    lid: 1.1,
    lidTilt: -0.2,
    pupil: 0.78,
    browRaise: 0.4,
    browTilt: 0.95,
    mouthCurve: -0.15,
    mouthOpen: 0.12,
    mouthWidth: 1.12,
    mouthSkew: 0.25,
    mouthWobble: 0.85,
    teeth: 1,
    sweat: 1,
  },
  /* The jaw all the way down, eyes squeezed nearly shut, a tear of effort. */
  yawn: {
    lid: 0.12,
    lidTilt: -0.3,
    squint: 0.6,
    browRaise: 0.55,
    browTilt: 0.55,
    mouthCurve: -0.1,
    mouthOpen: 1,
    mouthWidth: 0.7,
    teeth: 0.15,
    tears: 0.35,
  },
  /* Past laughing: eyes shut tight with tears running, the jaw wide, brows up in pain. */
  'crying-laughing': {
    lid: 0.08,
    lidTilt: -0.45,
    squint: 1,
    browRaise: 0.7,
    browTilt: 0.85,
    mouthCurve: 1,
    mouthOpen: 1,
    mouthWidth: 1.12,
    teeth: 0.9,
    blush: 0.6,
    tears: 1,
  },
  /* A plan forming: lids low, brows hard down in the middle, a slow thin smile at one corner. */
  scheming: {
    lid: 0.45,
    lidTilt: 0.6,
    squint: 0.35,
    pupil: 0.8,
    browRaise: -0.45,
    browTilt: -0.9,
    mouthCurve: 0.65,
    mouthWidth: 1.05,
    mouthSkew: 0.95,
    teeth: 0.3,
  },
  /* Hard done by: bottom lip out, brows up in the middle, eyes down and away, a little wet. */
  sulking: {
    lid: 0.62,
    lidTilt: -0.55,
    squint: 0.15,
    pupil: 1.1,
    browRaise: 0.15,
    browTilt: 0.85,
    mouthCurve: -0.9,
    mouthOpen: 0.06,
    mouthWidth: 0.7,
    mouthWobble: 0.3,
    tears: 0.25,
  },
  /* Not impressed: lids flat at half mast, brows level, mouth a dead straight line. */
  deadpan: {
    lid: 0.5,
    lidTilt: 0,
    squint: 0.12,
    pupil: 0.92,
    browRaise: -0.05,
    browTilt: 0,
    mouthCurve: 0,
    mouthWidth: 0.95,
    mouthSkew: 0,
  },
  /* Met a hero: eyes wide and glittering, brows up, a big open smile. */
  starstruck: {
    lid: 1.3,
    pupil: 1.3,
    browRaise: 0.9,
    browTilt: 0.45,
    mouthCurve: 0.85,
    mouthOpen: 0.75,
    mouthWidth: 0.95,
    teeth: 0.55,
    blush: 0.55,
    sparkle: 1,
  },
  /* Eyes half down the bottle, brows up a touch with it, the mouth small and shut round the rim. */
  drinking: {
    lid: 0.62,
    lidTilt: 0,
    squint: 0.2,
    browRaise: 0.35,
    browTilt: 0.1,
    mouthCurve: -0.05,
    mouthOpen: 0,
    mouthWidth: 0.5,
    mouthSkew: 0,
    teeth: 0,
    cheeksIn: 1,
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
  /**
   * Something at his lips: the mouth rounds to the rim whatever he feels,
   * and closes on it a little at each swallow.
   */
  sip: { open: 0.3, width: 0.6, gulp: 0.1 },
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
    /* The big ones overshoot: a gasp, a laugh, a win, a blow-up. */
    expressions: [
      'surprised',
      'gasp',
      'laughing',
      'crying-laughing',
      'starstruck',
      'angry',
      'disgusted',
      'proud',
    ] as readonly Expression[],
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
    suspicious: 0.35,
    scheming: 0.25,
    cheeky: 0.3,
    disgusted: 0.3,
    'eye-roll': 0.1,
    giggle: 0.12,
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
  /**
   * Where an expression holds the eyes, as fractions of the iris travel
   * (x across, towards whoever is given to look at; y up). An eye-roll goes up
   * and over, a sulk looks down and away. Darts still flick round the hold.
   */
  heldGaze: {
    'side-eye': { x: 0.85, y: 0 },
    'eye-roll': { x: 0.3, y: 0.95 },
    suspicious: { x: 0.6, y: -0.05 },
    scheming: { x: 0.45, y: -0.2 },
    sulking: { x: -0.55, y: -0.5 },
    deadpan: { x: 0, y: 0 },
    pleading: { x: 0, y: 0.35 },
    proud: { x: 0, y: 0.25 },
  } as Readonly<Partial<Record<Expression, { readonly x: number; readonly y: number }>>>,
  /** Eyes cast down on top of wherever they look, for the hangdog faces. */
  downcast: { sad: 0.4, guilty: 0.4, 'love-struck': 0.15 } as Readonly<
    Partial<Record<Expression, number>>
  >,
  /**
   * Breathing on the face: the mouth parts a touch and the brows lift a hair
   * on each in-breath, every `seconds`. Fractions of a dial.
   */
  breath: { seconds: 4.2, mouth: 0.03, brow: 0.025 },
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
    /**
     * A brow flick on the stressed syllables: one syllable in `browFlickEvery`
     * lifts the brows `browFlick` and lets them down over `browFlickSeconds`.
     */
    browFlick: 0.35,
    browFlickEvery: 3,
    browFlickSeconds: 0.28,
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
