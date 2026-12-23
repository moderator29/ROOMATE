/**
 * How a raccoon's legs are tied to the floor: tuning for `scene/walk`.
 *
 * The measured half is `strides.ts`. This is the designed half: which clip
 * a speed wears, how quick the steps are, how far a stride may be stretched
 * before the legs run out, and how a foot is held where it was put.
 */

export const GAIT_FEEL = {
  /**
   * Below `strollBelow` he strolls (the walk clip alone); by `runAbove` he
   * runs (the run clip alone); between, the two are blended in step, and that
   * blend is the trot. The stroll's top is metres a second per metre of leg,
   * because a walk is tied to the leg: the shortest legs in the cast (0.28 m)
   * leave it near 0.7 m/s, the longest (0.43 m) near 1.1. The run's start is
   * plain metres a second, so the sim's full-stick walk of 2.2 is about half
   * and half on every body: a light trot, not a slow sprint (ruled 22
   * December: full stick is honestly a trot and should look like one).
   */
  strollBelow: 2.5,
  runAbove: 3.4,
  /**
   * The steps he is aiming for, as speed in metres a second against cycles a
   * second (one cycle is a left and a right step). The stride is stretched or
   * shortened to keep this, inside `strideScale`, and the pace gives way
   * where the stride cannot. Quick on purpose: these are short legs, and slow
   * long steps at these speeds are a string of lunges.
   */
  cadence: [
    [0.25, 0.8],
    [1.0, 1.5],
    [1.9, 1.8],
    [2.2, 1.95],
    [3.6, 2.45],
  ],
  /** How far a clip's stride may be scaled: least, most at a stroll, most at a run. */
  strideScale: { min: 0.6, stroll: 1.45, run: 1.3 },
  /** The most floor a planted foot may pass under the body in one step, per metre of leg. */
  stanceReach: 0.8,
  /** How fast the speed the gait reads follows the ground really covered, reciprocal seconds. */
  speedFollow: 14,
  /**
   * Further in one frame than this speed would take him, metres a second,
   * and this much over, metres: he was put there and did not walk. A little
   * over the run, and wider than a small correction from the server.
   */
  placed: { fastest: 5, slackM: 0.15 },
  /** Ground speed that counts as on the move, starting and stopping, metres a second. */
  moveAbove: 0.12,
  moveBelow: 0.05,
  /** Seconds without covering floor before he counts as stopped: three frames, so one dropped frame is not a stop. */
  restAfter: 0.04,
  /** Seconds of meaning to walk and covering no floor before he stands instead of treading air. */
  stallAfter: 0.15,
  /**
   * Weight (`bodyWeight.ts`): every change of velocity leans him the way of
   * the push, on a spring, and bends his knees.
   */
  weight: {
    /** Radians of lean per metre a second gained or lost, before the spring takes its share back. */
    leanPerSpeed: 0.17,
    /** How fast the lean swings, radians a second, and how soon it dies: 1 has no swing back at all. */
    leanRate: 14,
    leanDamping: 0.42,
    /** The most he leans over, radians. */
    mostLean: 0.26,
    /** How far he sits down over his feet per metre a second, as a share of the leg. */
    crouchPerSpeed: 0.14,
    /** A push softer than this, metres a second a second, does not bend his knees. */
    crouchFrom: 2,
    crouchRate: 15,
    crouchDamping: 0.6,
    mostCrouch: 0.24,
  },
  /**
   * Radians the elbows come up at the trot, over the clips. The walk clip's
   * arms hang and the run clip's are folded to a right angle, so half and
   * half reached out in front of him with open hands.
   */
  trotElbow: 0.5,
  /** The head dips with each step, radians, this share of a stride after the foot lands. */
  headBob: 0.055,
  headLate: 0.09,
  /** How far into a step a heavy landing is deepest, as a share of the step (`GaitManner.thud`). */
  thudPeak: 0.16,
  /**
   * Up and down a kerb. The body starts to rise `leadSeconds` before he is
   * over it and gets there on a spring of `rate`; each foot stands on its own
   * ground, looking `footAheadM` past itself so it clears the edge first.
   */
  kerb: {
    leadSeconds: 0.1,
    rate: 15,
    footAheadM: 0.12,
    /** The fastest a foot changes level, metres a second. */
    footSpeed: 1.8,
    /** A change of level under him bigger than this is a step and not a slope, metres. */
    stepM: 0.05,
    /** At this pace and over he hops it: this high, for this long. */
    hopFrom: 2.9,
    hopM: 0.06,
    hopSeconds: 0.36,
  },
  /**
   * His manner is his from this speed up, metres a second: a stroll is where
   * a swagger is seen, so it does not wait for the trot.
   */
  mannerFrom: 0.5,
  /** How far behind each landing his weight sinks, share of a stride. */
  heftLate: 0.06,
  /**
   * Passing somebody close: with a body inside `reachMetres`, to one side of
   * the way he is going, he turns the near shoulder back by up to `most`
   * radians to slip by, eyes still ahead.
   */
  pass: { reachMetres: 1, most: 0.6, rate: 9 },
  /**
   * The head leads a turn: it looks where he will be facing this many
   * seconds on, by at most `headLeadMost` radians, following at `headLeadRate`.
   */
  headLead: 0.16,
  headLeadMost: 0.5,
  headLeadRate: 9,
  lock: {
    /**
     * A frame longer than this, seconds, takes the floor from under a planted
     * foot faster than a leg can follow: on the move his feet then go by the
     * clip, which always has one of them down.
     */
    slowFrame: 0.05,
    /** How far through its swing a lifted foot has given up where it was planted for the clip's path. */
    carry: 0.35,
    /** And how fast one lifted early, because the leg ran out, gets there: reciprocal seconds. */
    earlyOut: 14,
    /** How high a lifted foot is carried over the clip's own height, share of the leg, strolling and running. */
    strollLift: 0.17,
    runLift: 0.03,
    /**
     * A foot coming down is planted as soon as the clip has its ball this near
     * the floor (metres per metre of height scale), once it is this far through
     * its swing: the last of a landing is not travelled across the floor.
     */
    landWithin: 0.012,
    /** Or while it is still travelling faster than this over the floor, metres a second. */
    landSpeed: 2,
    /** A foot is never put down from higher than this share of his height: it comes down first. */
    plantBelow: 0.07,
    /** The fastest a foot in the air is moved to a new place, over the floor he covers: body heights a second. */
    shiftSpeed: 3,
    /** The fastest it is drawn swinging at all: metres a second, and so many times the floor he covers. */
    swingSpeed: 2.5,
    swingOfPace: 2.4,
    /** Seconds a foot leaving the floor takes to gather that speed. */
    gatherSeconds: 0.1,
    /** And the fastest its carry rises or falls. */
    liftSpeed: 1.2,
    landAfter: 0.6,
    /**
     * And a foot going up stays planted until the clip has lifted its ball
     * this far, or it is this far through its swing whatever the clip says.
     */
    liftBeyond: 0.012,
    liftBy: 0.22,
    /** A planted foot this far behind the hip, per metre of leg, is lifted whatever the stride says. */
    behind: 0.55,
    /** And so is one this far from under the hip any way at all. */
    beyond: 0.62,
    /** A foot travelling this fast over the floor, metres a second, is at least this far off it, metres. */
    skimSpeed: 0.8,
    skimM: 0.03,
    /**
     * How far his toes reach past the ball of the foot, as a share of ankle to
     * ball: at the push-off they bend up as far as it takes to stay out of the floor.
     */
    toes: 1.3,
    /** How far past straight a planted foot may pull the leg, as a share of its length. */
    reach: 0.985,
    /** Tries at bending a leg to its foot's place, and how near is there: metres per metre of height scale. */
    passes: 6,
    lands: 0.0003,
    /**
     * The most the hips come down to let a planted foot stay put, as a share of
     * the leg. Small: at 0.3 the feet held and he ran in a deep squat.
     */
    hipDrop: 0.08,
    /** How fast the hips follow that, reciprocal seconds. */
    hipFollow: 26,
    /** How fast the whole layer eases in and out round a seat or an acted clip, reciprocal seconds. */
    ease: 14,
  },
  standing: {
    /** A planted foot this far from where the stance wants it takes a step, metres per metre of leg. */
    stepBeyond: 0.2,
    /** Or turned this far from where the body faces, radians. */
    stepBeyondTurn: 0.6,
    /** Seconds a step on the spot takes, and how high the foot comes, share of the leg. */
    stepSeconds: 0.2,
    stepLift: 0.14,
    /** Seconds on the spot before the settling step, so a stop reads as a stop first. */
    settleAfter: 0.1,
  },
} as const;
