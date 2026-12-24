/**
 * Conversations on the pavement (the founder, 16 December: "other
 * characters talking to others conversation like irl"). Two or three
 * people stop, stand in a small ring facing each other, take turns to
 * talk, turn to whoever is speaking, nod, laugh together, then part and
 * walk on. The sim forms the group and keeps the turns
 * (`packages/sim/src/ai/crowd/conversation.ts`); the client draws the
 * gestures and the bubbles. These are the dials and the words.
 *
 * Every line is short, plain and global: no slang, no place, no money.
 */

export const CONVERSATION = {
  /** The most people in one conversation. */
  groupMax: 3,
  /** How likely a third passer-by within reach is drawn in. */
  thirdChance: 0.45,
  /** How far apart they stand: the ring's radius by group size, metres. */
  ringM: { pair: 0.52, three: 0.66 },
  /** How much more a near-tier person wants a chat than the need alone says. */
  pull: 1.6,
  /** Seconds one speaker holds the floor, shortest and longest. */
  turnS: [1.8, 4.2] as const,
  /** The share of turns that end with the whole group laughing, and how long a laugh lasts. */
  laughChance: 0.32,
  laughS: 1.3,
  /** A listener nods this often, seconds, for a quarter of each beat. */
  nodEveryS: 1.7,
  /** The share of turns that show a bubble over the speaker; the rest are murmurs. */
  lineChance: 0.6,
  /** Bubbles only over talkers this near the player, metres, and never more than this many at once. */
  bubbleNearM: 8,
  bubbleMax: 2,

  /** What the street says to itself. */
  lines: [
    'Did you hear about number fourteen?',
    'He did what?',
    'No. No way.',
    'Every single time.',
    'Same again tomorrow?',
    'I told him. I told him.',
    'It was right there!',
    'Honestly, the stairs.',
    'She took the last one.',
    'Classic.',
    'You have to try the bakery.',
    'Who even does that?',
    'Is it snowing again?',
    'The tram was late. Again.',
    'Wait, say that again.',
    'Stop. You did not.',
    'I need a holiday.',
    'Look at the time!',
    'Bring a coat next time.',
    'We should do this more.',
  ],
  /** Heard, not read: the bubble that is only the sound of talking. */
  murmurs: ['Mm-hm.', 'Right?', 'Ha!', 'Oh no.', 'Yes!', 'Mm.'],
} as const;

/**
 * How a conversation moves a body (`CrowdNear.tsx`): radians and hertz. A
 * nod is a dip of the head; a laugh rocks it back, shakes it, and bounces
 * the shoulders.
 */
export const TALK_FEEL = {
  nod: 0.2,
  nodHz: 2.2,
  laughBack: 0.14,
  laughShake: 0.05,
  laughHz: 7,
  laughBounceM: 0.012,
} as const;

/**
 * What background people are doing with their hands (the founder, 16
 * December: "never idle statues"). Shares of each kind of person who has
 * one; the sim picks by the person's own id (`pastimeOf`), so the same
 * person always carries the same bag, and the client draws the props in
 * one instanced call each.
 */
export const PASTIMES = {
  /** Somebody stopped to check something reads their phone, or holds a coffee. */
  checking: { phone: 0.75, coffee: 0.15 },
  /** Waiting about: the phone, a coffee, or nothing but a look round. */
  waiting: { phone: 0.5, coffee: 0.25 },
  /** Standing at a post with nothing named: the same, a little less. */
  standing: { phone: 0.35, coffee: 0.2 },
  /** A keeper on duty outside their own door sweeps the step. */
  keeperSweeps: 0.55,
  /** On the move: shopping in one hand, or a coffee. */
  walking: { shopping: 0.3, coffee: 0.1 },
  /** On a bench: the phone. */
  sitting: { phone: 0.35 },
  /** A phone held up to read bows the head this far, radians. */
  phoneBow: 0.32,
  /** And raises the right forearm to hold it there, radians. */
  phoneHold: 1.25,
  /** A broom's sweep, radians either side, and sweeps a second. */
  sweepSwing: 0.5,
  sweepHz: 0.9,
} as const;

/**
 * A raccoon's tail and ears (`scene/furLife.ts`): where on the model they
 * are found, as shares of its height, and how they move, in radians and
 * seconds. The rigs carry no tail or ear bones, so this is drawn in the
 * vertex shader.
 */
export const FUR_LIFE = {
  /** How bright the inside of his skin and sleeves is against the outside. */
  insideShade: 0.55,
  /** The tail is looked for in this band round the hips: below, above. */
  tailBand: [0.32, 0.1] as const,
  /** It counts as a tail when it reaches this far past the small of the back. */
  tailMinReach: 0.08,
  /** Its hinge sits this share of its reach inside the back. */
  tailRootShare: 0.15,
  /** The ears are the top of the head down this far. */
  earDepth: 0.08,
  /** A slow sway, radians either side, over this many seconds. */
  sway: 0.14,
  swaySeconds: 3.4,
  /** Now and then a flick: how far, how quick, and how often (seconds). */
  flick: 0.5,
  flickSeconds: 0.55,
  flickEvery: [3, 8] as const,
  /** The tail's lift, at rest and on the move. */
  lift: 0.06,
  walkLift: 0.1,
  /**
   * Sat down it curls round beside him (`scene/tailBend.ts`), to the side it
   * leans to already, from the rim where it leaves him. Which way it ends up
   * going (out, up, ahead) and how much of its length the turn is spread
   * over; in shares of his height the longest it is, how thick, how far
   * behind its rim it may stand, for the back of a chair is there, and how
   * far over it, for his shirt is. A short tail may be drawn this much
   * `longer`; it is down to its thickness by `thinBy` of the corner's radius;
   * and one that grows up his back goes this much further out before it turns.
   */
  sat: {
    aim: [1, 0.35, -0.3] as readonly [number, number, number],
    turnOver: 0.1,
    longest: 0.39,
    longer: 1.1,
    thick: 0.054,
    press: 0.08,
    rise: 0.07,
    rootOut: 0.5,
    thinBy: 0.9,
    /**
     * The top of the seat is this far under his hip bone, and the tail's
     * middle lies this far over it, in shares of his height. It climbs
     * there between these shares of its own length, once it is clear of him.
     */
    seatUnder: 0.09,
    liesOver: 0.05,
    climb: [0.3, 0.75] as readonly [number, number],
    /** Round his hip and behind his paw: this much further out, and further back, for each metre up. */
    wider: 0.8,
    further: 0.3,
  },
  /**
   * Between two armrests there is only the cushion behind him: a shorter tail,
   * lying back over it.
   */
  byArms: {
    aim: [0.7, 0.8, -0.9] as readonly [number, number, number],
    press: 0.16,
    longest: 0.26,
    climb: [0, 0.35] as readonly [number, number],
  },
  /**
   * In a car the door is where the tail would lie: there it goes further back
   * and up behind his hip, slimmer, and does not reach out.
   */
  byDoor: {
    aim: [1, 0.7, -0.9] as readonly [number, number, number],
    press: 0.08,
    turnOver: 0.15,
    longest: 0.415,
    longer: 1.15,
    thick: 0.036,
  },
  /**
   * Lying down with nothing over him it goes down along his legs instead,
   * close beside them, and no deeper than this into what he lies on. Out to
   * his side it went through the sofa's back.
   */
  laid: { aim: [0.05, -1, 0.12] as readonly [number, number, number], press: 0.03 },
  /**
   * The tail on the move, on a spring: radians it is left behind per radian a
   * second of turn, its swing and its bob with each step, and how far a push
   * (metres a second a second) drops or throws it. The tip is on a softer
   * spring of its own and goes `tipReach` as far.
   */
  trail: {
    perTurn: 0.09,
    stepSway: 0.3,
    stepLift: 0.2,
    perPush: 0.014,
    most: 0.8,
    rate: 13,
    damping: 0.35,
    tipReach: 1.5,
    tipRate: 9,
    tipDamping: 0.3,
    /** Metres a second from which each step swings it in full. */
    fullFrom: 0.5,
    /** Seconds: a frame longer than this moves the tail no further than this one would. */
    longestFrame: 0.1,
  },
  /**
   * How far a tail may swing before it caves in, measured on each model
   * (`tailRoom`): never past `most` radians, looked for in steps this big,
   * and only while it keeps this share of its volume. The first `free` of
   * that is untouched; the rest eases off.
   */
  room: { most: 1.2, step: 0.05, keeps: 0.88, free: 0.5 },
  /**
   * A big belly (`GaitManner.belly`), hung on a spring of its own: where its
   * middle is off the hips (up, forward) and how far round it reaches (across,
   * up, deep), then how far it goes to either side, up and down with a step
   * and forward with a stop. All shares of his height.
   */
  belly: {
    at: [0.04, 0.1] as const,
    reach: [0.21, 0.2, 0.18] as const,
    across: 0.034,
    drop: 0.036,
    /** Carried this far out ahead of him while he walks. */
    ahead: 0.03,
    /** Share of his height per metre a second a second of push. */
    perPush: 0.0035,
    most: 0.05,
    /** How long after his hips the side to side goes, as a share of a stride. */
    late: 0.12,
    rate: 13,
    damping: 0.28,
  },
  /** An ear's twitch: how far, how quick, and how often each ear goes. */
  twitch: 0.45,
  twitchSeconds: 0.22,
  twitchEvery: [2.5, 7] as const,
} as const;
