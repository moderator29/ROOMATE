/**
 * What there is to do in Flat 3B, as data.
 *
 * Every entry is keyed by the object kinds it applies to, so the resolver in
 * `packages/sim/src/interact` never names a piece of furniture. Durations are
 * sim minutes; need deltas are points on the 0 to 100 meters; `cleanliness`
 * is the flat's own meter, which falls as the flat is used.
 *
 * Labels are what the player reads on the action button and in the verb
 * sheet. Twelve words or fewer, and they have to earn a smile.
 */

import { coins } from './money.js';
import { PROPS } from './palette.js';
import { clipMinutes } from './handheld/flows.js';
import type { ObjectKind } from './apartment/types.js';
import type { NeedKey } from './needs.js';
import type { PoseBone } from './stage.js';
import type { Footwear } from './footwear.js';

/** What an interaction can be aimed at. The apartment's own object kinds. */
export type InteractionTargetKind = ObjectKind;

export type InteractionVerb =
  | 'open'
  | 'watch'
  | 'play'
  | 'sit'
  | 'nap'
  | 'cook'
  | 'eat'
  | 'raid'
  /** A drink in the paw: the bottle out of the fridge (`handheld/flows.ts`). */
  | 'drink'
  | 'wash'
  | 'brew'
  | 'sleep'
  | 'change'
  | 'shower'
  | 'toilet'
  | 'brush'
  | 'chill'
  | 'lean'
  | 'dry'
  | 'fold'
  | 'check'
  | 'tidy'
  | 'read'
  | 'work'
  | 'water'
  /** The broom and the dustpan: the floor's own dirt (`FLOOR_DIRT`). */
  | 'sweep'
  /** A device on or off by hand: a plug pushed home, a remote pressed. */
  | 'switch-on'
  | 'switch-off'
  /** Open the kitchen at an appliance you are standing at. */
  | 'prepare';

/** The clip the rig should blend to. The scene maps these to real clips. */
export const ANIM_HINTS = ['stand-use', 'reach', 'sit', 'lie', 'scrub', 'lean', 'eat'] as const;
export type AnimHint = (typeof ANIM_HINTS)[number];

/**
 * Settling onto furniture, in metres and seconds.
 *
 * An object says where its cushions are (`RestAnchor`); this says what a
 * raccoon does with one. Tuning only: the geometry is worked out in
 * `packages/sim/src/interact/rest.ts`.
 */
export const REST = {
  /** Seconds to ease onto a seat his legs lie out on, and back up off it (`seat.sitDown` for the rest). */
  settleSeconds: 0.6,
  riseSeconds: 0.45,
  /**
   * How far the raccoon's own origin drops below the surface he sits on.
   *
   * Measured off the rig in a browser on 8 December, sitting on a dining
   * chair in the flat: through the whole `sit` clip his hip bone is held
   * 0.227 m above his own origin, and his lowest toe within four
   * centimetres of it. So the origin that puts his backside **on** a seat
   * is that same 0.227 m below the seat's surface, less a couple of
   * centimetres of contact so there is no daylight under him.
   *
   * It was 0.05, reasoned rather than measured, and the founder
   * photographed what 0.05 looks like: his hips 0.18 m above the surface
   * they are meant to be resting on and his feet level with the seat, which
   * in his own words was *"is leg is on top the chair not sitting down"*.
   * Before that it was 0.34, also reasoned, and that buried him to the
   * chest. The number is now a reading rather than an argument.
   */
  sitSink: 0.2,
  /**
   * Where the hip bone is held through the `sit` clip, as a share of the
   * body's height, soles to crown. Read off the rig in a browser on
   * 14 December (`laneW-sitting.spec.ts`, The Boss at 1.478 m on the sofa:
   * hips 0.286 m over his origin). `sitSink` is one number for one body;
   * once people come in several sizes the drop under a seat has to follow
   * the body, so the client works it out from this (`restFit.ts`).
   */
  sitHipShare: 0.1935,
  /**
   * How far the hip bone stays above a firm seat: the backside under it, read
   * off all twenty on 23 December (0.14 until they were made slimmer, and
   * everybody was four centimetres off his chair).
   */
  sitHipOverSeatM: 0.1,
  /** A resting wrist over the thigh bone: the thigh's own thickness, and the paw's. */
  sitPawOverThighM: 0.12,
  /**
   * How far the origin floats over a mattress while lying on it. The `lie`
   * clip lays the body out from the root, so this only lifts him clear of
   * the sheet. Not measured the way `sitSink` now is: nobody has yet read
   * the `lie` clip off the rig.
   */
  lieLift: 0.04,
  /**
   * Feet to the middle of the head, as a share of height: how far from
   * the pillow the feet go, so a smaller body still has its head on it.
   */
  lieHeadShare: 0.86,
  /**
   * Asleep: one slow breath, how far it lifts his side and how deep it goes
   * front to back, as shares of his size, and the cover that comes up over
   * him once he is flat. The cover's sizes are shares of his height, so a
   * young raccoon gets a smaller one.
   */
  breathSeconds: 4.2,
  breathRise: 0.07,
  breathDepth: 0.035,
  /**
   * The duvet, draped over the body he actually is in bed: a heightfield
   * read off his lying pose, so no paw or foot comes through it. Metres
   * unless it says share; shares are of his height.
   */
  cover: {
    /** How flat he has to be before the cover starts to come up, 0 to 1. */
    from: 0.9,
    /** Fabric over the highest point of him: a breath's rise and a little air. */
    clearance: 0.03,
    /** Its own thickness where it lies flat on the made bed, over that bed's folds. */
    thick: 0.04,
    /** Beyond his sides, before it tucks into the mattress. */
    sideMargin: 0.22,
    /** Past his toes, before it tucks in at the foot. */
    footMargin: 0.26,
    /** Feet to where it stops below his chin. */
    reachShare: 0.54,
    /** One cell of the drape. */
    cell: 0.035,
    /** Softening passes over the drape: more is a heavier, smoother duvet. */
    smoothing: 6,
    /**
     * How far the cloth drops per softening pass where nothing holds it up,
     * metres: its weight, so it sags between shoulder, hip and feet and lies
     * almost flat past his toes instead of standing over him like a loaf.
     */
    sag: 0.02,
    /** How fast the cloth falls away from the nearest part of him, metres per metre. */
    fall: 3,
    /**
     * The share of his depth the cloth follows below the turned-back edge.
     * What it no longer clears is not drawn (`bedClip.ts`), so a round
     * raccoon lies under low hills rather than a block his own depth.
     */
    squash: 0.85,
    /** Passes that smooth it into one form where he is not drawn under it. */
    settle: 1,
    /** Metres below the turned edge over which the cloth comes down to that share. */
    edgeBlend: 0.3,
    /** Seconds he is read for after lying down, so a moving clip is all under it. */
    readSeconds: 3,
    /** The sheet turned back over the top edge: how deep, and how far it rolls up. */
    /** `slope`: how far the turned edge runs out as it comes down, per metre of height. */
    fold: { depth: 0.08, roll: 0.018, slope: 0.45 },
    /**
     * Its own shading, so white cloth on a white sheet still has a form: how
     * much darker a steep side is, how much darker per metre down in a
     * hollow, and the most either may take away.
     */
    shade: { slope: 0.3, valley: 2, most: 0.34 },
    /**
     * The part turned back towards the foot, lying doubled on the rest: no
     * fold under `fromM` of turned cloth, `depthM` deep and `layers` of the
     * duvet thick at its most, creased by `creaseM` so it is cloth, not a plank.
     */
    turned: { fromM: 0.05, depthM: 0.3, layers: 2.6, creaseM: 0.012 },
    /**
     * Getting up he pushes it right back to where it is turned back to get
     * in, clear of his legs, and it is left there: a bed that was slept in.
     * What is left lies this share of the height it had over him.
     */
    left: { rumple: 0.5 },
    /**
     * Its top edge is not a ruler: beside him, where nothing holds it up, it
     * falls away this much more gently than the rest (`edgeFall`, metres per
     * metre) and hangs this far back towards the foot (`edgeSagM`) over the
     * last `edgeBandM` of it.
     */
    edgeFall: 2.4,
    edgeSagM: 0.06,
    edgeBandM: 0.2,
    /**
     * The duvet's colour, a prop colour from the room's palette: its muted
     * bedding blue on top and its linen underneath, which is what shows
     * where it is turned back. Sheet and pillow stay off-white. A made
     * duvet is given the same tone when its bed is mounted (`sleptIn.ts`).
     */
    colour: PROPS.linenBlue,
    sheetColour: PROPS.linen,
    /** How much darker the stitched seam is where the turned sheet meets the duvet. */
    seam: 0.8,
  },
  /**
   * In bed, 22 December: where the body goes on each beat of `bed-in`
   * (`BED_BEATS`), solved from the drawn bones (`scene/bedStage.ts`). Metres
   * unless it says share; shares are of his height.
   */
  bed: {
    /** Stood with his back to the bed: his hip bone this far outside its edge. */
    standOffM: 0.26,
    /** Sat on the edge: his hip bone this far in from it. */
    edgeInM: -0.03,
    /** Sat on the edge, how far his backside sinks into the mattress. */
    seatSinkM: 0.04,
    /** How far over he is when he rests on his elbow, nought upright to one lying. */
    elbowLean: 0.56,
    /** The kinds of thing with bedding to get under. On anything else he lies on top, uncovered. */
    coveredKinds: ['bed', 'hotel-bed', 'hospital-bed'] as readonly string[],
    /**
     * His tail as the model holds it is no part of the form a cover lies
     * over: what of him is further behind his hips than this is left out of
     * the read the cover is draped on.
     */
    tailCutM: 0.11,
    /**
     * Lying down his tail is laid down too: turned about its root to run
     * back and down along his legs on the mattress, by this much (metres down
     * per metre out from its root). Sat or stood it stands up behind him.
     */
    tailLaid: -1.5,
    /**
     * Whose glasses come off in bed. A list of his glasses' triangles
     * (`meshParts.ts`) is not enough: under some there is a whole face with
     * eyes, and under others (the Boss, the Gym Bro) blank dark sockets.
     * Only these have eyes underneath.
     */
    eyesUnderGlasses: [
      'student',
      'bosslady',
      'billpayer',
      'freeloader',
      'landlord',
    ] as readonly string[],
    /**
     * His head goes to the pillow as it is drawn, not to where the footprint
     * says a pillow would be: the middle of his head this far down the bed
     * from the pillow's middle, so it is his cheek that is in the middle of
     * it. A pillow further than `pillowWithinM` from the frame's is another bed's.
     */
    cheekDownM: 0.1,
    pillowWithinM: 1.2,
    /**
     * Where the mattress of a bed drawn in one piece ends inside its
     * footprint: its share of the width, and how much of the length is frame
     * past it at the foot (`bedCover.test.ts`). The cover is cut to that. A bed
     * with a duvet of its own has the cover cut to that duvet instead.
     */
    mattressOf: { bed: { across: 0.8, footShare: 0.07 } } as Readonly<
      Record<string, { readonly across: number; readonly footShare: number }>
    >,
    /** Half a bed's width where the frame does not say: a single. */
    halfAcrossM: 0.5,
    /** Where his hips lie, from the pillow down the bed: where he sits on the edge. */
    hipFromHeadShare: 0.4,
    /** How far onto his side he lies, degrees: under 90 keeps his face a little up. */
    rollDegrees: 62,
    /** The pillow's top over the mattress, squashed under a head. */
    pillowM: 0.07,
    /** How much of a pillow's height is left under a head: the rest is squashed. */
    pillowSquash: 0.4,
    /** Turned back, the duvet's edge is this far past where his feet will lie, towards the foot. */
    turnBackM: 0.06,
    /** How far a body sinks into bedding. */
    sinkM: 0.02,
    /** What is under each bone when he lies on his side, as shares of `SeatBody`. */
    hipSideShare: 0.46,
    chestSideShare: 0.5,
    /** His cheek and its fur sink into the pillow, so less than his hips' share. */
    headSideShare: 0.44,
    /** Under a knee and under a foot, lying. */
    kneeM: 0.06,
    footM: 0.045,
    /**
     * The same with nothing drawn over him, on a sofa: each limb has its own
     * thickness to clear the cushion by, which a duvet hides in a bed.
     */
    bare: { kneeM: 0.1, footM: 0.115, elbowM: 0.03, wristM: 0.05 },
    /**
     * Lying, his body slopes from his propped head down to his hips: where
     * the rig starts from, radians, how fast it closes on what it measures
     * each pass, and the most it may be.
     */
    slopeGuess: 0.3,
    slopeGain: 0.6,
    slopeMost: 0.6,
    /** Stepping round to the bedside: how high a foot lifts, and how far his hips drop so his legs can reach. */
    stepLiftM: 0.045,
    stepDipM: 0.05,
    /** How far along the bed from where his hips will lie he may sit down, to save steps. */
    sitSlackM: 0.2,
    /** How high the hop over the edge of the mattress goes. */
    hopM: 0.07,
    /** Lying, the middle of his head is this far from the pillow's point towards the side he faces. */
    faceShiftM: 0,
    /** The most he may be turned, seen from above, to lie straight down the bed. */
    skewMost: 0.5,
    /** The cover is pulled up over this share of getting in, ending at the end. */
    coverShare: 0.17,
    /** Of that pull, the share spent bringing it up to his hips, where his paw takes it. */
    pull: { reachShare: 0.38 },
  },
  /** Nose to tail while lying down, in metres. */
  lieLength: 0.95,
  /**
   * Where a seat's surface is, by the kind of thing it is.
   *
   * One share of the object's own height cannot answer this, and 0.78 of it
   * answered it wrongly in both directions: a dining chair is 0.9 m tall
   * because it has a **back**, and the slab you sit on is at 0.445 m, so
   * the anchor was placed a quarter of a metre above the seat and the
   * raccoon hovered over the chair. A stool has no back, and its whole
   * height *is* its seat, so the same share buried him in it.
   *
   * `chairSurfaceY` is the top of the slab `props/kinds/living.ts` draws,
   * and that file now reads this number rather than keeping its own copy,
   * so the thing you see and the thing you are seated on cannot drift
   * apart again. `stoolFraction` is a share of the stool's own height,
   * which is where its top is.
   */
  seat: {
    chairSurfaceY: 0.49,
    chairSlab: 0.05,
    stoolFraction: 1,
    /** Anchor to front edge where nobody says: a dining chair's. */
    frontM: 0.23,
    /** Kinds whose box says nothing about where the seat ends. */
    frontOf: {
      'deck-steps': 0.635,
      wheelchair: 0.22,
      beanbag: 0.25,
      lounger: 'along',
    } as Readonly<Record<string, number | 'along'>>,
    /** How far his knee joint passes the front edge: the calf and its fur behind it. */
    kneeClearM: 0.045,
    /**
     * How much of a seat's depth is behind his back: the backrest, and on
     * the boucle sofa the scatter cushions he leans on. Asked by the piece of
     * the kit that draws it, then its kind and look, then its kind; one not
     * named has nothing to lean on. Read off the drawn furniture (`seatMeasure.test.ts`).
     */
    backShareOf: {
      sofa: 0.595,
      'sofa/open': 0.31,
      'sofa/loft': 0.54,
      'armchair/loft': 0.49,
      'kit/luxe/rattan-sofa': 0.3,
      'kit/luxe/lounge-chair-velvet': 0.3,
      'kit/luxe/rattan-armchair': 0.36,
      armchair: 0.175,
      chair: 0.235,
      'office-chair': 0.155,
      'waiting-bench': 0.145,
      banquette: 0.29,
      'gate-seats': 0.16,
      'park-bench': 0.26,
      wheelchair: 0.28,
      beanbag: 0.335,
    } as Readonly<Record<string, number>>,
    /** How far over the cushion `backShareOf` is read, metres. */
    backReadAtM: 0.12,
    /** How far a backrest slopes away, run over rise, where it is not `SEAT_BACK_LEAN`. */
    backSlopeOf: {
      'sofa/open': 0.55,
      'sofa/loft': 0.2,
      'armchair/loft': 0.4,
      beanbag: 0.5,
    } as Readonly<Record<string, number>>,
    /** How far a back stands over the cushion where the piece's height does not say, metres. */
    backTopOf: { beanbag: 0.24 } as Readonly<Record<string, number>>,
    /**
     * Leaning back on it (`scene/seatedSpine.ts`): his pelvis rolls back until
     * his back is on the backrest, between `softLeast` and `softMost` degrees in
     * upholstery and up to `hardMost` on anything firm. His chest gives back this share of the lean
     * (`curl`) and his neck and head this one (`level`), so he looks at the room.
     */
    recline: {
      softLeast: 20,
      softMost: 60,
      hardMost: 14,
      /** How far his back presses into upholstery before it holds him. */
      pressM: 0.03,
      curl: 0.75,
      level: 0.25,
      /** Of the lean left while a clip has him doing something, and how fast he leans. */
      busyShare: 0.4,
      rate: 5,
    },
    /**
     * The way down onto it (`scene/seatStage.ts`, beats in `clips/sit.ts`):
     * its lengths are `ACTION_SECONDS.sit`. Where his hips are stood in front of it, past
     * its front edge; how far they are back and down when he is bent; how far
     * the cushion gives as he lands; and how much too far he leans back
     * before he settles.
     */
    sitDown: {
      standOffM: 0.08,
      /** How far his hips drop while he steps round, so a planted leg reaches. */
      stepDipM: 0.025,
      crouchShare: { back: 0.18, down: 0.42 },
      giveSoftM: 0.035,
      giveHardM: 0.006,
      springGain: 1.7,
      overLean: 0.16,
    },
    /**
     * His paws with nothing in them (`scene/seatedPaws.ts`): how far down the
     * thigh each lies (the one that would be on the seat, when his arm is too
     * short for it, nearer his hip), or on the seat beside him, clear of his
     * hip and ahead of it. `bend` is how far the wrist lies along what it is on.
     */
    paws: {
      farThigh: 0.66,
      nearThigh: 0.4,
      clearM: 0.03,
      aheadM: -0.05,
      /** With that arm out he sits a little over to it, degrees. */
      overDegrees: 6,
      overSeatM: 0.045,
      /** Whose arms do not reach the seat beside them, leant back (`sofaSit.test.ts`). */
      shortArms: ['boss', 'landlord', 'shopkeeper'],
      bend: 0.75,
    },
    /**
     * A table he is sat up to (`atTable` in the sim), metres: what counts as
     * one, how far ahead of the seat it may begin, and how far over the seat
     * its top may be. Then where a wrist lies on it: past the edge and out
     * from his middle, left then right, and over the top. He sits up to it by
     * `upright` of his lean back.
     */
    table: {
      kinds: ['table', 'counter', 'desk'] as readonly string[],
      nearMostM: 0.7,
      overLeastM: 0.1,
      overMostM: 0.42,
      wrists: [
        { inM: 0.11, outM: 0.06 },
        { inM: 0.045, outM: 0.075 },
      ],
      overM: 0.035,
      upright: 0.35,
      /** Off until it has been looked at in the game: till then his paws lie on his thighs there too. */
      armsOn: false as boolean,
      /** Where he stands to get in: this far to the side of the seat. */
      besideM: 0.4,
    },
    /**
     * What gives under him (`scene/seatDent.ts`), metres: how deep his hips,
     * a thigh, his back and a paw go in, how wide each is felt, and how much
     * light each takes. `puff` is how much of the depth stands up round it.
     */
    dent: {
      hips: { depth: 0.045, radius: 0.2, shade: 0.62 },
      thigh: { depth: 0.025, radius: 0.13, shade: 0.55 },
      back: { depth: 0.04, radius: 0.2, shade: 0.58 },
      paw: { depth: 0.014, radius: 0.07, shade: 0.5 },
      backUpM: 0.13,
      puff: 0.3,
      shadeMost: 0.62,
    },
    /**
     * Seats too high for the floor have a step for his feet: how far under the
     * top it is, and where its tread lies ahead of the middle and how deep it
     * is. Measured on all twenty: a rail flush with the legs, a chair's height
     * down, had the shortest legs hanging in front of it. `roomM` is from the
     * middle to whatever he faces: the longest feet come to 0.44.
     */
    step: {
      on: ['bar-stool'] as readonly string[],
      underM: 0.19,
      aheadM: 0.3,
      deepM: 0.09,
      roomM: 0.45,
    },
    /**
     * The rung across a dining chair's front legs, for the five whose shins
     * are too short for the floor: its top over the floor, and as thick
     * as the legs it is let into, metres. Taken by whoever would have to slope his thighs past
     * `slopeMost` (a sine) to stand on the floor; everybody else's feet are
     * down in front of it.
     */
    rung: { kind: 'chair', topM: 0.11, radiusM: 0.007, slopeMost: 0.6 },
    /** How much of its sway his tail keeps while it is folded up beside him. */
    tailStirs: 0.08,
    /**
     * His feet (`scene/seatedFeet.ts`). Toes point this share of the way out
     * they were built, and no further than `toesOutMost` degrees. Short legs
     * hang: all the way with `fullM` of air under toes pointed down (`toeM` ahead of the ankle). Short legs
     * have a round belly over them, so the knees part (`apart`) to either side
     * of it and the thighs are seen. Left then right, in degrees: how much higher that knee is, how far out its shin, its toes down, its sole
     * rolled in; and whether that heel goes back to the front of the seat.
     */
    feet: {
      toesOutShare: 0.55,
      toesOutMost: 14,
      /**
       * Legs a little short for the seat come down to the floor: the thighs
       * slope to it, in radians, no further than `most`, then the toes, in
       * degrees. Past both he hangs, eased back over `letGoM` of height. A
       * passer-by perched on a bench's edge slopes them as far as `perched`.
       */
      reach: { most: 0.7, perched: 1, letGoM: 0.05, tipToes: 44 },
      /**
       * A thigh that slopes goes over the front edge, not through it: his hip
       * joint is `jointUnderM` below his hip bone, and at the edge the thigh's
       * middle is this far over the cushion, a firm one and one that gives.
       */
      overEdgeM: { firm: 0.03, soft: -0.03 },
      jointUnderM: 0.038,
      hang: {
        fullM: 0.04,
        toeM: 0.13,
        legs: [
          { knee: 8, apart: 26, shin: 9, toes: 34, roll: 7, heel: true },
          { knee: 14, apart: 22, shin: 22, toes: 26, roll: 4, heel: false },
        ],
        /** Of the way a knee is turned out, how much the shin and foot under it are. */
        shinFollows: 0.6,
        /** Modelled with their heels joined: their ankles stay together under open knees. */
        heelsJoined: ['boss'] as readonly string[],
        joinedFollows: -0.55,
        /** From the ankle to the back of the heel, fur and all. */
        heelM: 0.05,
        /** Knees part only as far as they stay this much past the front edge: a firm one, and upholstery that gives. */
        kneePastM: { firm: 0.075, soft: 0 },
        swings: 1,
        trail: 0.6,
      },
      /** The soft shadow on the floor under feet that hang, metres. */
      shadow: { acrossM: 0.52, longM: 0.4, aheadM: 0.05, overM: 0.028, opacity: 0.4 },
      swing: { everySeconds: 11, forSeconds: 3.6, beats: 2, degrees: 11 },
    },
    /** In upholstery his calf dents the front edge: how far past it his knee joint stops. */
    kneeClearSoftM: 0.008,
    /** Upholstery he sinks into: his hip bone over the cushion, denting it. */
    hipOverSoftM: 0.09,
    soft: ['sofa', 'armchair', 'beanbag'] as readonly string[],
    /**
     * A seat cut for a raccoon, metres. Measured on all twenty on 23 December,
     * after they were made smaller: at 0.24 fifteen have both soles flat with
     * their thighs sloping under 30 degrees, and the five with the shortest
     * shins (the Boss, the shopkeeper, the cook, the server, the caretaker)
     * are on their toes. `cushionM` and `depthM` (backrest to lip) are what to
     * build to; nothing may pass the `most` values except the kinds meant to
     * be high or long.
     */
    cut: {
      cushionM: 0.24,
      depthM: 0.35,
      /** Hips to the backs of his knees: how far in from a seat's front edge he is put down. */
      kneeM: 0.14,
      /** Of a seat's width for each sitter: never scaled down, for their heads are up to 0.84 across. */
      widthM: 0.75,
      armrestM: 0.42,
      mostCushionM: 0.28,
      mostDepthM: 0.4,
      /** Of a firm chair's back, how much is left over the lower seat: a chair and not a footstool. */
      backKeeps: 0.85,
      except: [
        'stool',
        'bar-stool',
        'lounger',
        'exam-bed',
        'deck-steps',
        'wheelchair',
      ] as readonly string[],
    },
  },
  /**
   * Everything else a body touches, cut for a raccoon like `seat.cut`:
   * heights over the floor, metres. What is sat up to was measured with the
   * seat on 23 December: elbows are 0.46 to 0.55 up, sat on a firm 0.24, and
   * the highest knee 0.41. What is stood at (worktop, handle, bar) is as it
   * was cut on 22 December.
   */
  cutFor: {
    bedTopM: 0.34,
    tableM: 0.48,
    tableKneeRoomM: 0.42,
    worktopM: 0.6,
    /** How far in from the front edge a paw comes down: taps, hob and board belong within it. */
    worktopReachM: 0.15,
    stoolM: 0.45,
    /** A stool's footrest: a chair's cushion under its top, so the legs on it are a chair's. */
    footrestM: 0.21,
    doorHandleM: 0.62,
    /** A bar drunk at from a `stoolM` stool. */
    barM: 0.7,
    coffeeTableM: 0.23,
    sideTableM: 0.33,
  },
  /** The least gap between two raccoons sharing one piece of furniture. */
  seatGap: 0.8,
  /**
   * The part of the generated `sit` clip that is a raccoon sitting, in
   * seconds from the start of the clip and how long it runs.
   *
   * The clip is 10.67 s long and is not a seated idle: it is the whole
   * action, a raccoon lowering himself, folding most of the way to the
   * floor, shifting about down there and coming back up. When this window
   * was chosen, the angle between his hips and his head was measured off
   * the rig swinging between 7 and 40 degrees off vertical across those ten
   * seconds, and from the flat's camera — which looks down over the back of
   * the sofa — the deep end of that swing read as a raccoon lying across
   * the cushions rather than sitting on them. Which of the two a player saw
   * was decided by when they happened to look. So the rig loops this span
   * instead of the whole clip.
   *
   * **That is no longer why it earns its place.** Swept again on 8 December,
   * after the spine stabiliser was kept on through an action clip, the tilt
   * never leaves 8.2 to 13.1 degrees anywhere in the clip: holding the spine
   * flattened the deep fold this window was picked to avoid, so the window
   * is now harmless rather than load-bearing. It is kept because a short
   * seated span still breathes and shifts a little, which a frozen frame
   * does not — and it is recorded here so nobody reads the paragraph above
   * and believes the clip still folds him to the floor.
   */
  sitHold: { from: 7.95, seconds: 1.1 },
  /**
   * What being off your feet does to the energy drain while it lasts.
   *
   * A raccoon used to burn energy at the full rate through an eight-hour
   * night and be handed it all back on waking, so every roommate spent the
   * day pinned at zero energy, every decision was a critical-energy
   * decision, and the flat slept its way through the afternoon. Lying down
   * stops the drain.
   *
   * Sitting changes nothing on purpose. `sofa-sit` already gives back
   * barely more energy than its own fifteen minutes cost, and that balance
   * is what sends a roommate to bed instead of sitting up all night — put a
   * discount on top of it and the Boss spent nine hours on the sofa and
   * never went to bed at all.
   */
  drain: { sit: 1, lie: 0 },
} as const;

/** One of the small motions that keep a standing raccoon from being a statue. */
export type GestureKind = 'look' | 'scratch' | 'shift' | 'tail' | 'yawn' | 'notice';

export const GESTURE_KINDS: readonly GestureKind[] = [
  'look',
  'scratch',
  'shift',
  'tail',
  'yawn',
  'notice',
];

/**
 * Idle life: how often a raccoon does something small, how long each one
 * takes, and what makes one more likely than another.
 *
 * The choice is made in the simulation off the seeded RNG and the sim clock,
 * so every machine sees the same raccoon scratch at the same minute. The
 * drawing of it costs bone rotations and no draw call at all.
 */
export const GESTURES = {
  /** A raccoon considers doing something small this often, in sim minutes. */
  everyMinutes: 7,
  /** Weight of doing nothing at all, against the weights below. */
  stillWeight: 2.4,
  /** How long each one runs, in seconds. */
  seconds: { look: 2.2, scratch: 1.8, shift: 1.6, tail: 1.2, yawn: 2.4, notice: 1 },
  /** Base weight of each, before personality and needs. */
  weight: { look: 1, scratch: 0.5, shift: 0.9, tail: 0.7, yawn: 0.2, notice: 0 },
  /**
   * What a personality does to those weights. A night owl looks about, a
   * messy raccoon scratches, a hustler cannot stand still.
   */
  byPersonality: {
    chill: { shift: 1.4, yawn: 1.4 },
    messy: { scratch: 2.2, tail: 1.3 },
    hustler: { shift: 1.8, look: 1.4, yawn: 0.5 },
    nightowl: { look: 1.8, yawn: 1.6 },
    bossy: { look: 1.6, shift: 1.3, scratch: 0.5 },
  },
  /**
   * Need pressure that reads on the body. Below `whenBelow` the gesture is
   * multiplied by `times`, so a tired raccoon yawns and a grubby one
   * scratches without a line of dialogue saying so.
   */
  byNeed: [
    { need: 'energy', whenBelow: 40, gesture: 'yawn', times: 6 },
    { need: 'hygiene', whenBelow: 40, gesture: 'scratch', times: 3.5 },
    { need: 'hunger', whenBelow: 35, gesture: 'look', times: 1.8 },
    { need: 'social', whenBelow: 30, gesture: 'tail', times: 2 },
  ],
  /** How close something has to happen for a raccoon to look round, in metres. */
  noticeMetres: 4.5,
} as const;

/**
 * What each small motion does to the body, in radians off whatever clip is
 * playing underneath.
 *
 * The three rigs carry idle, walk, run and the action poses and nothing
 * else, so a scratch is not an animation: it is a handful of bones bent off
 * the clip and eased back again, the same trick `STAGE_POSES` uses on the
 * picker. That is why idle life costs no draw calls and no animation data —
 * only a few quaternion multiplies a frame.
 *
 * `notice` turns the other way from `look` on purpose: a raccoon who hears
 * something behind him should not look exactly where he was already looking.
 */
export const GESTURE_POSES: Readonly<Record<GestureKind, readonly PoseBone[]>> = {
  look: [
    { bone: 'mixamorig:Spine2', y: 0.12 },
    { bone: 'mixamorig:Neck', y: 0.45 },
    { bone: 'mixamorig:Head', y: 0.4 },
  ],
  scratch: [
    { bone: 'mixamorig:RightArm', z: 0.75 },
    { bone: 'mixamorig:RightForeArm', z: 0.95 },
    { bone: 'mixamorig:Neck', z: 0.12 },
    { bone: 'mixamorig:Head', x: 0.12 },
  ],
  shift: [
    { bone: 'mixamorig:Hips', z: 0.1 },
    { bone: 'mixamorig:Spine', z: -0.06 },
    { bone: 'mixamorig:Head', z: -0.05 },
  ],
  tail: [
    { bone: 'mixamorig:Hips', y: 0.16 },
    { bone: 'mixamorig:Spine', y: -0.1 },
  ],
  yawn: [
    { bone: 'mixamorig:Spine2', x: -0.08 },
    { bone: 'mixamorig:Neck', x: -0.2 },
    { bone: 'mixamorig:Head', x: -0.3 },
    { bone: 'mixamorig:LeftArm', z: -0.45 },
    { bone: 'mixamorig:RightArm', z: 0.45 },
  ],
  notice: [
    { bone: 'mixamorig:Spine2', y: -0.1 },
    { bone: 'mixamorig:Neck', y: -0.5 },
    { bone: 'mixamorig:Head', y: -0.45 },
  ],
} as const;

/**
 * How long an action reads as taking, and when that wait is worth drawing.
 *
 * The founder circled the progress ring on a half-second action and said
 * the game felt like it was buffering. He is right: opening a door, taking
 * something off a shelf or flicking a switch is one beat, and a ring filling
 * over it turns a beat into a wait. Below the threshold the card shows what
 * is happening and no ring at all; above it — cooking, cleaning, a shift —
 * the wait is the point and the ring is what makes it one.
 *
 * Sim minutes. A sim minute is 1.5 real seconds at `CLOCK.secondsPerSimHour`.
 */
export const GO_TO = {
  /**
   * How far a thing can be and still be worth offering as somewhere to
   * walk, in metres. Past this the flat is quiet and the player steers.
   *
   * A few steps, not a room: at seven metres sixty-one things answered
   * from the spawn point and the sheet was a scrolling catalogue of the
   * whole flat. Three and a bit metres is the sofa from the hall.
   */
  offerMetres: 3.2,
  /**
   * The most of them to offer at once. Fourteen answer within reach of the
   * hall, which is a list nobody reads on a phone; the nearest handful is
   * an offer. They are sorted nearest first with the incidental ones —
   * rugs, pictures, clocks — behind, so the cut falls on the scenery.
   */
  offerMax: 6,
  /** The stand-here mark on the floor: radius, lift off the floor, opacity. */
  markRadius: 0.42,
  markHeight: 0.014,
  markOpacity: 0.62,
  /** Its breath, in seconds, and how deep the breath goes. */
  pulseSeconds: 1.6,
  pulseDepth: 0.26,
} as const;

/**
 * The verbs whose wait is the point.
 *
 * Length alone decides this badly. `Sit Down` runs for fifteen sim minutes,
 * so a rule that looked only at the clock drew a filling ring over a raccoon
 * sitting on a sofa — which is the founder's "it feels like it is buffering"
 * exactly, on the one action in the flat where nothing is being waited for.
 *
 * The line that does hold: **a ring is for a task whose result arrives at
 * the end; a dwell you are simply in gets none.** Cooking, cleaning, a wash
 * load, a shift and a night's sleep all finish with something the player
 * wanted and could not see coming. Sitting, leaning, reading, watching
 * television, eating and opening a door are not waits — they are the thing
 * itself, and they can be walked away from at any moment. The card still
 * names what is happening either way.
 */
const RINGED_VERBS: readonly InteractionVerb[] = [
  'prepare',
  'cook',
  'brew',
  'wash',
  'fold',
  'dry',
  'tidy',
  'sweep',
  'work',
  'shower',
  'sleep',
  'nap',
];

/** Whether this action is one the player is waiting on, and so worth a ring. */
export function showsRing(verb: InteractionVerb, durationMinutes: number): boolean {
  return durationMinutes > INTERACTION_TIMING.ringAboveMinutes && RINGED_VERBS.includes(verb);
}

export const INTERACTION_TIMING = {
  /** Longer than this and a task is worth a ring. See `showsRing`. */
  ringAboveMinutes: 1.5,
  /**
   * What a door, a drawer, a switch or a thing off a shelf costs. Two
   * thirds of a real second: long enough to see the hand move, short
   * enough that nothing is ever waiting on it.
   */
  quickMinutes: 0.45,
  /**
   * A switch worked with the whole body: down to the socket or the fan's
   * foot switch and back up (2.6 s of clip), or the remote held up at the
   * wall (1.8 s). Long enough for the clip to land, never a wait.
   */
  bendMinutes: 1.8,
  remoteMinutes: 1.3,
} as const;

/**
 * A need the raccoon must have room for, or enough of, before the verb is
 * offered. `refusal` is the line the player sees when it is not allowed.
 */
export interface NeedGate {
  readonly need: NeedKey;
  /** The need must be at least this high. */
  readonly min?: number;
  /** The need must be no higher than this: you cannot nap when wide awake. */
  readonly max?: number;
  readonly refusal: string;
}

export interface InteractionDef {
  readonly id: string;
  /**
   * The short written copy on the floating tag over the object and on the
   * action button: `Take Food`, `Watch TV`, `Wash Dishes`, as the HUD board
   * draws them. Two or three words, title case, and never built from an id.
   */
  readonly tag: string;
  readonly verb: InteractionVerb;
  /** Player-facing, twelve words or fewer. */
  readonly label: string;
  readonly kinds: readonly InteractionTargetKind[];
  /** Sim minutes the action takes. */
  readonly durationMinutes: number;
  readonly needDeltas: Partial<Record<NeedKey, number>>;
  /** Household Coins, in minor units. Negative spends. */
  readonly moneyDelta: number;
  /** Flat cleanliness, 0 to 100. Negative makes a mess. */
  readonly cleanlinessDelta: number;
  readonly requires?: readonly NeedGate[];
  readonly anim: AnimHint;
  /** True when finishing it counts as a chore on the rota. */
  readonly chore?: boolean;
  /** Not for visitors: a guest does not sleep in your bed or raid the jar. */
  readonly residentsOnly?: boolean;
  /**
   * The roommates' own version of something the player does another way.
   * Never offered to the player, so the cooker shows one Cook, not two
   * (ACT-095): his is `prepare`, which opens the cupboards.
   */
  readonly roommatesOnly?: boolean;
  /**
   * For a verb about what is on the raccoon's feet. Unlike a need gate, which
   * is drawn with its reason, a verb that contradicts what he is wearing is
   * not offered at all: nobody is told they cannot put slippers on because
   * they already have slippers on.
   */
  readonly feet?: FeetRule;
  /**
   * Sweeps the floor: the dirt on the patch nearest the object is pushed
   * into a pile and binned, and the flat's cleanliness rises by what was
   * swept (`FLOOR_DIRT.cleanlinessPerDirt`), on top of `cleanlinessDelta`.
   */
  readonly sweeps?: true;
  /**
   * Sets the object's device (`homes/devices.ts`) to this setting when the
   * action starts. Offered only while the device is not already there, so a
   * fan that is on offers Fan Off and never Fan On.
   */
  readonly setsDevice?: number;
}

export interface FeetRule {
  /** Offered only while his feet are one of these. */
  readonly offerWhen: readonly Footwear[];
  /** A better tag for some of them: from shoes it is a swap, not just on. */
  readonly tagWhen?: Partial<Record<Footwear, string>>;
}

export const INTERACTIONS: readonly InteractionDef[] = [
  // --- Living room ---
  {
    id: 'tv-watch',
    tag: 'Watch TV',
    verb: 'watch',
    label: 'Watch three hours of property shows.',
    kinds: ['tv'],
    durationMinutes: 45,
    needDeltas: { sanity: 10, social: 6, energy: 2, hunger: -3 },
    moneyDelta: 0,
    cleanlinessDelta: -1,
    anim: 'sit',
  },
  {
    id: 'console-play',
    tag: 'Play games',
    verb: 'play',
    label: 'Lose badly to a stranger online.',
    kinds: ['laptop', 'tv'],
    durationMinutes: 30,
    needDeltas: { sanity: 14, social: 8, energy: -6, hunger: -2 },
    moneyDelta: 0,
    cleanlinessDelta: -1,
    requires: [{ need: 'energy', min: 15, refusal: 'Too tired to lift a controller.' }],
    anim: 'sit',
  },
  {
    id: 'sofa-sit',
    tag: 'Sit down',
    verb: 'sit',
    label: 'Sink into the sofa. Earn nothing.',
    kinds: ['sofa', 'chair', 'stool'],
    durationMinutes: 15,
    // A chair is a rest, not a night's sleep: it gives back barely more
    // energy than fifteen minutes takes, or a roommate left to its own
    // devices would sit up all night instead of going to bed.
    needDeltas: { energy: 1, sanity: 4 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'sit',
  },
  {
    id: 'sofa-nap',
    tag: 'Nap',
    verb: 'nap',
    label: 'Nap on the sofa like a professional.',
    kinds: ['sofa'],
    durationMinutes: 90,
    needDeltas: { energy: 30, sanity: 3, hygiene: -2, hunger: -6 },
    moneyDelta: 0,
    cleanlinessDelta: -1,
    requires: [{ need: 'energy', max: 70, refusal: 'Far too awake for a sofa nap.' }],
    anim: 'lie',
  },

  // --- Kitchen ---
  {
    /*
     * The kitchen, reached by walking to the cooker instead of through a
     * menu. It runs no timer and changes no meter of its own: the raccoon
     * arrives at the appliance and the cupboards open, and what comes out of
     * them is the larder's business. `cook-meal` below is the roommates'
     * own version, which they do on their own time.
     */
    id: 'cooker-kitchen',
    tag: 'Cook',
    verb: 'prepare',
    label: 'See what the cupboards will make.',
    kinds: ['cooker'],
    /*
     * A minute, because every interaction takes time and the catalogue's
     * own test holds that line. It is never actually spent: arriving at the
     * cooker opens the cupboards instead of starting a timer, and the time
     * a meal takes is the recipe's.
     */
    durationMinutes: 1,
    needDeltas: {},
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'stand-use',
  },
  {
    id: 'cook-meal',
    tag: 'Cook',
    verb: 'cook',
    roommatesOnly: true,
    label: 'Cook something with real vegetables in it.',
    kinds: ['cooker'],
    durationMinutes: 40,
    needDeltas: { hunger: 45, sanity: 6, social: 4 },
    moneyDelta: -coins(30),
    cleanlinessDelta: -8,
    requires: [{ need: 'hunger', max: 90, refusal: 'Nobody here is hungry enough to cook.' }],
    anim: 'stand-use',
  },
  {
    id: 'fridge-raid',
    residentsOnly: true,
    tag: 'Take food',
    verb: 'raid',
    label: "Eat a roommate's leftovers. Deny everything.",
    kinds: ['fridge'],
    // Reaching in and taking it out. The eating is elsewhere. See INTERACTION_TIMING.
    durationMinutes: INTERACTION_TIMING.quickMinutes,
    needDeltas: { hunger: 18, sanity: 2, social: -4 },
    moneyDelta: 0,
    cleanlinessDelta: -3,
    anim: 'reach',
  },
  /*
   * A bottle of water, drunk properly: taken, opened, tipped, swallowed,
   * capped, put back (`drink-bottle`). Its length is its clip's; the sim
   * may make it the one that goes down the wrong way (`HANDHELD_FLOWS`).
   */
  {
    id: 'fridge-water',
    tag: 'Drink Water',
    verb: 'drink',
    label: 'Cold water, straight from the bottle.',
    kinds: ['fridge'],
    durationMinutes: clipMinutes('drink-bottle'),
    needDeltas: { hunger: 3, energy: 4, sanity: 3 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'eat',
  },
  {
    id: 'fridge-open',
    tag: 'Open fridge',
    verb: 'open',
    label: 'Open the fridge. Stare. Close it.',
    kinds: ['fridge'],
    // Opening a door is one beat. See INTERACTION_TIMING.
    durationMinutes: INTERACTION_TIMING.quickMinutes,
    needDeltas: { sanity: 1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'reach',
  },
  {
    id: 'table-eat',
    tag: 'Eat',
    verb: 'eat',
    label: 'Eat at the table like a civilised raccoon.',
    kinds: ['table'],
    durationMinutes: 25,
    needDeltas: { hunger: 30, social: 8, sanity: 4 },
    moneyDelta: -coins(15),
    cleanlinessDelta: -2,
    requires: [{ need: 'hunger', max: 92, refusal: 'You could not eat another crumb.' }],
    anim: 'eat',
  },
  {
    id: 'sink-wash-up',
    tag: 'Wash dishes',
    verb: 'wash',
    label: 'Face the washing up. It will not face itself.',
    kinds: ['sink'],
    durationMinutes: 20,
    needDeltas: { sanity: -2, hygiene: -2 },
    moneyDelta: 0,
    cleanlinessDelta: 14,
    anim: 'scrub',
    chore: true,
  },
  /* A mug of tea drunk standing at the kettle, blown on first or regretted (`HANDHELD_FLOWS`). */
  {
    id: 'kettle-tea',
    tag: 'Drink Tea',
    verb: 'drink',
    label: 'A mug of tea. Blow on it first.',
    kinds: ['kettle'],
    durationMinutes: clipMinutes('sip-mug'),
    needDeltas: { energy: 6, sanity: 5, hunger: 1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'eat',
  },
  {
    id: 'make-coffee',
    tag: 'Make coffee',
    verb: 'brew',
    label: 'Coffee: the one roommate that never lets you down.',
    kinds: ['kettle', 'counter'],
    durationMinutes: 8,
    needDeltas: { energy: 12, sanity: 4, hunger: 3 },
    moneyDelta: -coins(5),
    cleanlinessDelta: -1,
    anim: 'stand-use',
  },

  // --- Bedroom ---
  {
    id: 'bed-sleep',
    residentsOnly: true,
    tag: 'Sleep',
    verb: 'sleep',
    label: 'Sleep properly. Eight hours, no excuses.',
    kinds: ['bed'],
    durationMinutes: 420,
    /* Hunger and hygiene fall by the hour while he sleeps; not again on waking. */
    needDeltas: { energy: 100, sanity: 20 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    requires: [{ need: 'energy', max: 85, refusal: 'Wide awake. Try again tonight.' }],
    anim: 'lie',
  },
  {
    id: 'wardrobe-change',
    residentsOnly: true,
    tag: 'Get changed',
    verb: 'change',
    label: 'Change into something that smells clean.',
    kinds: ['wardrobe'],
    durationMinutes: 10,
    needDeltas: { hygiene: 12, sanity: 6, social: 3 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'stand-use',
  },
  {
    id: 'wardrobe-open',
    residentsOnly: true,
    tag: 'Open wardrobe',
    verb: 'open',
    label: 'Stare into the wardrobe. Decide nothing.',
    kinds: ['wardrobe'],
    // Opening a door is one beat. See INTERACTION_TIMING.
    durationMinutes: INTERACTION_TIMING.quickMinutes,
    needDeltas: { sanity: 1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'reach',
  },

  // --- Bathroom ---
  {
    id: 'shower-long',
    tag: 'Shower',
    verb: 'shower',
    label: "A long shower. The flat's one real luxury.",
    kinds: ['shower'],
    durationMinutes: 25,
    needDeltas: { hygiene: 55, sanity: 10, energy: 5 },
    moneyDelta: -coins(10),
    cleanlinessDelta: -1,
    anim: 'stand-use',
  },
  {
    id: 'toilet-use',
    tag: 'Bathroom',
    verb: 'toilet',
    label: 'Nature calls. Answer it.',
    kinds: ['toilet'],
    durationMinutes: 8,
    needDeltas: { sanity: 8, hygiene: -3 },
    moneyDelta: 0,
    cleanlinessDelta: -2,
    anim: 'sit',
  },
  {
    id: 'brush-teeth',
    tag: 'Brush teeth',
    verb: 'brush',
    label: 'Brush your teeth. Two honest minutes.',
    kinds: ['basin', 'mirror'],
    durationMinutes: 5,
    needDeltas: { hygiene: 10, sanity: 2 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'stand-use',
  },

  // --- Balcony ---
  {
    id: 'balcony-chill',
    tag: 'Chill out',
    verb: 'chill',
    label: 'Watch the street. Judge everyone on it.',
    kinds: ['rail'],
    durationMinutes: 30,
    needDeltas: { sanity: 16, social: 6, energy: 1, hygiene: -1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'lean',
  },
  {
    id: 'balcony-lean',
    tag: 'Lean on rail',
    verb: 'lean',
    label: 'Lean on the rail and sigh at the skyline.',
    kinds: ['rail'],
    durationMinutes: 10,
    needDeltas: { sanity: 6, social: 2 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'lean',
  },

  // --- Laundry ---
  {
    id: 'laundry-wash',
    tag: 'Do laundry',
    verb: 'wash',
    label: 'Wash the pile before it becomes a pet.',
    kinds: ['washer'],
    durationMinutes: 60,
    needDeltas: { hygiene: 6, sanity: -1 },
    moneyDelta: 0,
    cleanlinessDelta: 10,
    anim: 'stand-use',
    chore: true,
  },
  {
    id: 'laundry-dry',
    tag: 'Dry washing',
    verb: 'dry',
    label: 'Dry the washing. Mostly dry will do.',
    kinds: ['drying-rack'],
    durationMinutes: 50,
    needDeltas: { hygiene: 4 },
    moneyDelta: 0,
    cleanlinessDelta: 8,
    anim: 'stand-use',
    chore: true,
  },
  {
    id: 'laundry-fold',
    tag: 'Fold washing',
    verb: 'fold',
    label: 'Fold it all. Nobody will ever notice.',
    kinds: ['basket'],
    durationMinutes: 20,
    needDeltas: { sanity: -3, social: -1 },
    moneyDelta: 0,
    cleanlinessDelta: 6,
    anim: 'scrub',
    chore: true,
  },

  // --- Hall and the rest of the flat ---
  {
    id: 'check-post',
    tag: 'Check post',
    verb: 'check',
    label: 'Check the post. Bills, bills, a flyer.',
    kinds: ['door', 'sideboard'],
    // Picking it up off the mat. See INTERACTION_TIMING.
    durationMinutes: INTERACTION_TIMING.quickMinutes,
    needDeltas: { sanity: -2, social: 1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'reach',
  },
  {
    id: 'bins-out',
    tag: 'Take bins out',
    verb: 'tidy',
    label: 'Take the bins down. Hold your breath.',
    kinds: ['bin-bag'],
    durationMinutes: 15,
    needDeltas: { hygiene: -5, sanity: -2, energy: -4 },
    moneyDelta: 0,
    cleanlinessDelta: 16,
    anim: 'stand-use',
    chore: true,
  },
  {
    id: 'tidy-surfaces',
    tag: 'Tidy up',
    verb: 'tidy',
    label: 'Clear the surfaces. Find three mugs and a sock.',
    kinds: ['coffee-table', 'counter', 'sideboard', 'cupboard'],
    durationMinutes: 25,
    needDeltas: { sanity: -1, energy: -3 },
    moneyDelta: 0,
    cleanlinessDelta: 12,
    anim: 'scrub',
    chore: true,
  },
  {
    id: 'laptop-freelance',
    tag: 'Freelance',
    verb: 'work',
    label: 'Take a freelance gig. Dull, but it pays.',
    kinds: ['laptop', 'desk'],
    durationMinutes: 120,
    needDeltas: { energy: -18, sanity: -8, social: -6, hunger: -10 },
    /**
     * The flat's only income, and the reason rent is survivable. Two sim
     * hours for 260 Coins: a gig a day comfortably clears the 1,200 rent,
     * chores alone never do. `household.test.ts` pins both ends of that.
     */
    moneyDelta: coins(130),
    cleanlinessDelta: -1,
    requires: [{ need: 'energy', min: 20, refusal: 'Too tired to bill anyone honestly.' }],
    anim: 'sit',
  },
  {
    id: 'read-books',
    tag: 'Read',
    verb: 'read',
    label: 'Read a chapter. Fall asleep on it.',
    kinds: ['books', 'shelf'],
    durationMinutes: 25,
    needDeltas: { sanity: 12, energy: -4, social: -1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'sit',
  },
  {
    id: 'water-plant',
    tag: 'Water plant',
    verb: 'water',
    label: 'Water the plant. Still alive, just.',
    kinds: ['plant'],
    durationMinutes: 6,
    needDeltas: { sanity: 5, social: 2 },
    moneyDelta: 0,
    cleanlinessDelta: 2,
    anim: 'reach',
  },
  /*
   * The real physical chores and the real-life things (16 December). Each
   * one has a body (`BODY_WORK`): the broom on the boards, the bend to the
   * socket, the remote held up at the wall.
   */
  {
    id: 'sweep-floor',
    tag: 'Sweep floor',
    verb: 'sweep',
    label: 'Sweep the crumbs into a pile. Bin the pile.',
    kinds: ['rug', 'counter'],
    durationMinutes: 15,
    needDeltas: { energy: -4, sanity: 3 },
    moneyDelta: 0,
    cleanlinessDelta: 1,
    anim: 'scrub',
    chore: true,
    sweeps: true,
  },
  {
    id: 'tv-plug-in',
    tag: 'Plug in TV',
    verb: 'switch-on',
    label: 'Push the plug home. Civilisation returns.',
    kinds: ['socket'],
    durationMinutes: INTERACTION_TIMING.bendMinutes,
    needDeltas: { sanity: 2 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'reach',
    setsDevice: 1,
  },
  {
    id: 'tv-unplug',
    tag: 'Unplug TV',
    verb: 'switch-off',
    label: 'Pull the plug. Somebody has to.',
    kinds: ['socket'],
    durationMinutes: INTERACTION_TIMING.bendMinutes,
    needDeltas: { sanity: 1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'reach',
    setsDevice: 0,
  },
  {
    id: 'fan-on',
    tag: 'Fan on',
    verb: 'switch-on',
    label: 'Turn the fan on. Watch the paperwork leave.',
    kinds: ['standing-fan'],
    durationMinutes: INTERACTION_TIMING.bendMinutes,
    needDeltas: { sanity: 3 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'reach',
    setsDevice: 2,
  },
  {
    id: 'fan-off',
    tag: 'Fan off',
    verb: 'switch-off',
    label: 'Turn the fan off. The papers settle.',
    kinds: ['standing-fan'],
    durationMinutes: INTERACTION_TIMING.bendMinutes,
    needDeltas: { sanity: 1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'reach',
    setsDevice: 0,
  },
  {
    id: 'ac-on',
    tag: 'AC on',
    verb: 'switch-on',
    label: 'Point the remote. Press. Press harder.',
    kinds: ['air-con', 'ac-split'],
    durationMinutes: INTERACTION_TIMING.remoteMinutes,
    needDeltas: { sanity: 4 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'stand-use',
    setsDevice: 1,
  },
  {
    id: 'ac-off',
    tag: 'AC off',
    verb: 'switch-off',
    label: 'Off. Someone checked the bill.',
    kinds: ['air-con', 'ac-split'],
    durationMinutes: INTERACTION_TIMING.remoteMinutes,
    needDeltas: { sanity: 1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'stand-use',
    setsDevice: 0,
  },
  /*
   * Everything below is the depth pass: a second, third and fourth thing to
   * do with objects that previously offered one, and a first thing to do
   * with the fifteen kinds that offered nothing at all. Standing in the
   * kitchen used to mean one button that said Open Fridge.
   *
   * One rule holds the catalogue together: a kind may carry each verb only
   * once, because `findInteraction` resolves a (kind, verb) pair. That is
   * why the fridge reads open / raid / eat / check / tidy rather than five
   * shades of eat, and it is a feature — each verb is a different intent,
   * so the action list never shows the player the same idea twice.
   */
  {
    id: 'fridge-snack',
    tag: 'Own snack',
    verb: 'eat',
    label: 'Eat your own food. Revolutionary.',
    kinds: ['fridge'],
    durationMinutes: 8,
    needDeltas: { hunger: 14, sanity: 1 },
    moneyDelta: 0,
    cleanlinessDelta: -1,
    anim: 'eat',
  },
  {
    id: 'fridge-stock',
    tag: 'Check stock',
    verb: 'check',
    label: 'Count what is left. Make a face.',
    kinds: ['fridge'],
    // A door and a look inside. See INTERACTION_TIMING.
    durationMinutes: INTERACTION_TIMING.quickMinutes,
    needDeltas: { sanity: 2 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'reach',
  },
  {
    id: 'fridge-purge',
    tag: 'Bin the ancient',
    verb: 'tidy',
    label: 'Something in here has a birthday.',
    kinds: ['fridge'],
    durationMinutes: 12,
    needDeltas: { hygiene: -4, sanity: 4 },
    moneyDelta: 0,
    cleanlinessDelta: 11,
    anim: 'reach',
    chore: true,
  },
  {
    id: 'hob-scrub',
    tag: 'Scrub the hob',
    verb: 'wash',
    label: 'Scrub last night off the hob.',
    kinds: ['cooker'],
    durationMinutes: 14,
    needDeltas: { hygiene: -3, energy: -5, sanity: 3 },
    moneyDelta: 0,
    cleanlinessDelta: 13,
    anim: 'scrub',
    chore: true,
  },
  {
    id: 'hob-check',
    tag: 'Check the hob',
    verb: 'check',
    label: 'Did you leave it on? You did not.',
    kinds: ['cooker'],
    // A glance and a knob. See INTERACTION_TIMING.
    durationMinutes: INTERACTION_TIMING.quickMinutes,
    needDeltas: { sanity: 4 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'reach',
  },
  {
    id: 'drainer-clear',
    tag: 'Clear drainer',
    verb: 'tidy',
    label: 'Put the dry things away. Finally.',
    kinds: ['sink'],
    durationMinutes: 9,
    needDeltas: { energy: -3, sanity: 3 },
    moneyDelta: 0,
    cleanlinessDelta: 8,
    anim: 'stand-use',
    chore: true,
  },
  {
    id: 'counter-standing-work',
    tag: 'Work standing',
    verb: 'work',
    label: 'Answer one email. Standing up. Briefly.',
    kinds: ['counter'],
    durationMinutes: 35,
    needDeltas: { energy: -9, sanity: -3, social: -2 },
    moneyDelta: coins(40),
    cleanlinessDelta: 0,
    requires: [{ need: 'energy', min: 15, refusal: 'Standing up is already the hard part.' }],
    anim: 'stand-use',
  },
  {
    id: 'cupboard-survey',
    tag: 'Survey tins',
    verb: 'open',
    label: 'Four tins of beans. A plan forms.',
    kinds: ['cupboard'],
    // A door and a look inside. See INTERACTION_TIMING.
    durationMinutes: INTERACTION_TIMING.quickMinutes,
    needDeltas: { sanity: 2 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'reach',
  },
  {
    id: 'cupboard-raid',
    tag: 'Raid cupboard',
    verb: 'raid',
    label: 'Whose pasta is this now? Yours.',
    residentsOnly: true,
    kinds: ['cupboard'],
    // Reaching in and taking it out. See INTERACTION_TIMING.
    durationMinutes: INTERACTION_TIMING.quickMinutes,
    needDeltas: { hunger: 12, social: -3, sanity: 2 },
    moneyDelta: 0,
    cleanlinessDelta: -2,
    anim: 'reach',
  },
  {
    id: 'kettle-check',
    tag: 'Reboil it',
    verb: 'check',
    label: 'It boiled. You forgot. Boil it again.',
    kinds: ['kettle'],
    // Flicking the switch. See INTERACTION_TIMING.
    durationMinutes: INTERACTION_TIMING.quickMinutes,
    needDeltas: { sanity: -1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'reach',
  },
  {
    id: 'table-spread-out',
    tag: 'Spread out',
    verb: 'work',
    label: 'Take the whole table. Nobody objects.',
    kinds: ['table'],
    durationMinutes: 75,
    needDeltas: { energy: -12, sanity: -4, social: -4 },
    moneyDelta: coins(90),
    cleanlinessDelta: -3,
    requires: [{ need: 'energy', min: 18, refusal: 'The table is lovely. Horizontal, though.' }],
    anim: 'sit',
  },
  {
    id: 'table-clear',
    tag: 'Clear table',
    verb: 'tidy',
    label: 'Clear the table. Eat like people.',
    kinds: ['table'],
    durationMinutes: 8,
    needDeltas: { energy: -3, sanity: 3, social: 1 },
    moneyDelta: 0,
    cleanlinessDelta: 9,
    anim: 'stand-use',
    chore: true,
  },
  {
    id: 'stool-lean',
    tag: 'Lean on stool',
    verb: 'lean',
    label: 'Lean. Survey the kitchen. Do nothing.',
    kinds: ['stool'],
    durationMinutes: 10,
    needDeltas: { energy: 4, sanity: 3 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'lean',
  },
  {
    id: 'sofa-sprawl',
    tag: 'Sprawl',
    verb: 'watch',
    label: 'Lie across the whole sofa. Dare them.',
    kinds: ['sofa'],
    durationMinutes: 40,
    needDeltas: { energy: 11, sanity: 8, social: -3, hygiene: -2 },
    moneyDelta: 0,
    cleanlinessDelta: -2,
    anim: 'lie',
  },
  {
    id: 'sofa-cushions',
    tag: 'Dig in cushions',
    verb: 'tidy',
    label: 'Coins. Crumbs. One sock. Worth it.',
    kinds: ['sofa'],
    durationMinutes: 6,
    needDeltas: { sanity: 5, hygiene: -3 },
    /* The flat's one bit of free money, and small enough to stay a joke
       rather than a strategy: rent is 1,200 and this is 15. */
    moneyDelta: coins(15),
    cleanlinessDelta: 5,
    anim: 'reach',
  },
  {
    id: 'tv-flick',
    tag: 'Flick channels',
    verb: 'check',
    label: 'Flick through everything. Watch nothing.',
    kinds: ['tv'],
    durationMinutes: 12,
    needDeltas: { sanity: -2, energy: 2 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'stand-use',
  },
  {
    id: 'dust-shelves',
    tag: 'Dust shelves',
    verb: 'tidy',
    label: 'Dust it. Watch it land somewhere else.',
    kinds: ['tv-stand', 'shelf', 'books'],
    durationMinutes: 11,
    needDeltas: { energy: -4, hygiene: -2, sanity: 3 },
    moneyDelta: 0,
    cleanlinessDelta: 9,
    anim: 'reach',
    chore: true,
  },
  {
    id: 'coffee-table-magazines',
    tag: 'Old magazines',
    verb: 'read',
    label: 'Read a magazine from two years ago.',
    kinds: ['coffee-table'],
    durationMinutes: 16,
    needDeltas: { sanity: 7, energy: -2 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'sit',
  },
  {
    id: 'rug-shake',
    tag: 'Shake the rug',
    verb: 'tidy',
    label: 'Shake it out. Regret opening your eyes.',
    kinds: ['rug'],
    durationMinutes: 10,
    needDeltas: { energy: -6, hygiene: -4, sanity: 2 },
    moneyDelta: 0,
    cleanlinessDelta: 12,
    anim: 'stand-use',
    chore: true,
  },
  {
    id: 'plant-pep-talk',
    tag: 'Talk to plant',
    verb: 'check',
    label: 'Tell the plant about your week.',
    kinds: ['plant'],
    durationMinutes: 7,
    needDeltas: { sanity: 8, social: 5 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'stand-use',
  },
  {
    id: 'lamp-read',
    tag: 'Read by lamp',
    verb: 'read',
    label: 'The good lamp. The good chapter.',
    kinds: ['lamp'],
    durationMinutes: 22,
    needDeltas: { sanity: 11, energy: -3 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'sit',
  },
  {
    id: 'lamp-fiddle',
    tag: 'Fix the lamp',
    verb: 'check',
    label: 'Wiggle the switch. It works now. Somehow.',
    kinds: ['lamp'],
    durationMinutes: 5,
    needDeltas: { sanity: 3 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'reach',
  },
  {
    id: 'bed-nap',
    tag: 'Quick lie down',
    verb: 'nap',
    label: 'Twenty minutes. That is the deal.',
    kinds: ['bed'],
    durationMinutes: 25,
    needDeltas: { energy: 19, sanity: 4 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    requires: [{ need: 'energy', max: 75, refusal: 'Wide awake. The bed knows it too.' }],
    anim: 'lie',
  },
  {
    id: 'bed-make',
    tag: 'Make the bed',
    verb: 'fold',
    label: 'Make the bed. Feel briefly capable.',
    kinds: ['bed'],
    durationMinutes: 7,
    needDeltas: { energy: -3, sanity: 6 },
    moneyDelta: 0,
    cleanlinessDelta: 7,
    anim: 'stand-use',
    chore: true,
  },
  {
    id: 'wardrobe-sort',
    tag: 'Sort clothes',
    verb: 'tidy',
    label: 'Sort the pile into two smaller piles.',
    kinds: ['wardrobe'],
    durationMinutes: 18,
    needDeltas: { energy: -6, sanity: 5 },
    moneyDelta: 0,
    cleanlinessDelta: 8,
    anim: 'stand-use',
    chore: true,
  },
  {
    id: 'desk-clear',
    tag: 'Clear the desk',
    verb: 'tidy',
    label: 'Clear it. Work happens here, allegedly.',
    kinds: ['desk'],
    durationMinutes: 12,
    needDeltas: { energy: -4, sanity: 6 },
    moneyDelta: 0,
    cleanlinessDelta: 8,
    anim: 'stand-use',
    chore: true,
  },
  {
    id: 'desk-read',
    tag: 'Read at desk',
    verb: 'read',
    label: 'Read properly. Upright. Like an adult.',
    kinds: ['desk'],
    durationMinutes: 20,
    needDeltas: { sanity: 9, energy: -4 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'sit',
  },
  {
    id: 'toilet-scrub',
    tag: 'Scrub the loo',
    verb: 'wash',
    label: 'Somebody has to. It is you.',
    kinds: ['toilet'],
    durationMinutes: 13,
    needDeltas: { hygiene: -8, sanity: -2, energy: -5 },
    moneyDelta: 0,
    cleanlinessDelta: 15,
    anim: 'scrub',
    chore: true,
  },
  {
    id: 'shower-rinse',
    tag: 'Quick rinse',
    verb: 'wash',
    label: 'Ninety seconds. Counts as a shower.',
    kinds: ['shower'],
    durationMinutes: 6,
    needDeltas: { hygiene: 16, energy: 3 },
    moneyDelta: 0,
    cleanlinessDelta: -1,
    anim: 'scrub',
  },
  {
    id: 'basin-splash',
    tag: 'Splash face',
    verb: 'wash',
    label: 'Cold water. New raccoon. Briefly.',
    kinds: ['basin'],
    durationMinutes: 4,
    needDeltas: { hygiene: 8, energy: 6, sanity: 3 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'scrub',
  },
  {
    id: 'mirror-pep',
    tag: 'Pep talk',
    verb: 'check',
    label: 'Look yourself in the eye. Say something kind.',
    kinds: ['mirror'],
    durationMinutes: 5,
    needDeltas: { sanity: 9, social: 2 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'stand-use',
  },
  {
    id: 'washer-unload',
    tag: 'Unload washer',
    verb: 'open',
    label: 'It finished four hours ago. Sorry.',
    kinds: ['washer'],
    durationMinutes: 8,
    needDeltas: { energy: -3, sanity: 3 },
    moneyDelta: 0,
    cleanlinessDelta: 6,
    anim: 'reach',
    chore: true,
  },
  {
    id: 'washer-check',
    tag: 'Is it done',
    verb: 'check',
    label: 'Stare at the drum. Learn nothing.',
    kinds: ['washer'],
    durationMinutes: 3,
    needDeltas: { sanity: 1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'reach',
  },
  {
    id: 'rack-fold',
    tag: 'Fold off rack',
    verb: 'fold',
    label: 'Fold it straight off the rack. Efficient.',
    kinds: ['drying-rack'],
    durationMinutes: 10,
    needDeltas: { energy: -4, sanity: 4 },
    moneyDelta: 0,
    cleanlinessDelta: 7,
    anim: 'stand-use',
    chore: true,
  },
  {
    id: 'picture-straighten',
    tag: 'Straighten it',
    verb: 'tidy',
    label: 'Straighten the picture. Step back. Again.',
    kinds: ['picture'],
    durationMinutes: 4,
    needDeltas: { sanity: 4 },
    moneyDelta: 0,
    cleanlinessDelta: 2,
    anim: 'reach',
  },
  {
    id: 'clock-check',
    tag: 'Check the time',
    verb: 'check',
    label: 'Later than that. Always later than that.',
    kinds: ['clock'],
    durationMinutes: 2,
    needDeltas: { sanity: -1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'stand-use',
  },
  {
    id: 'pinboard-read',
    tag: 'Read the notes',
    verb: 'check',
    label: 'Three notes. Two are about the bins.',
    kinds: ['pinboard'],
    durationMinutes: 5,
    needDeltas: { sanity: 2, social: 3 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'stand-use',
  },
  {
    id: 'pinboard-tidy',
    tag: 'Clear the board',
    verb: 'tidy',
    label: 'Take down the note about the bins.',
    kinds: ['pinboard'],
    durationMinutes: 5,
    needDeltas: { sanity: 4, social: -2 },
    moneyDelta: 0,
    cleanlinessDelta: 3,
    anim: 'reach',
  },
  {
    id: 'window-open',
    tag: 'Let air in',
    verb: 'open',
    label: 'Open a window. The flat exhales.',
    kinds: ['window', 'glazing'],
    durationMinutes: 4,
    needDeltas: { sanity: 6, energy: 3 },
    moneyDelta: 0,
    cleanlinessDelta: 6,
    anim: 'reach',
  },
  {
    id: 'window-watch',
    tag: 'Watch the street',
    verb: 'lean',
    label: 'Lean on the sill. Watch nothing happen.',
    kinds: ['window', 'glazing'],
    durationMinutes: 14,
    needDeltas: { sanity: 9, social: 2, energy: 2 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'lean',
  },
  {
    id: 'door-peek',
    tag: 'Open the door',
    verb: 'open',
    label: 'Open it. Nobody. Close it. Again.',
    kinds: ['door'],
    /*
     * Four minutes, not three: the beat is the handle, the swing, the look
     * at an empty landing and the shove to close it again. At three the
     * clip was cut off before the door had finished opening.
     */
    durationMinutes: 4,
    needDeltas: { social: 2, sanity: -1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    /*
     * `stand-use` is the clip pulled from the library's door-opening
     * animation: planted feet, one arm working at waist height. `reach`
     * is an overhead grab, which is what it was doing to a door handle.
     */
    anim: 'stand-use',
  },
  {
    id: 'collect-crockery',
    tag: 'Collect mugs',
    verb: 'tidy',
    label: 'Carry six mugs in two hands. Expert.',
    kinds: ['mug', 'bowl', 'bottle'],
    durationMinutes: 7,
    needDeltas: { energy: -3, sanity: 4 },
    moneyDelta: 0,
    cleanlinessDelta: 8,
    anim: 'reach',
    chore: true,
  },
  {
    id: 'bowl-wash',
    tag: 'Rinse it',
    verb: 'wash',
    label: 'Rinse it now, not in four days.',
    kinds: ['bowl'],
    durationMinutes: 5,
    needDeltas: { energy: -2, sanity: 3 },
    moneyDelta: 0,
    cleanlinessDelta: 5,
    anim: 'scrub',
    chore: true,
  },
  {
    id: 'bowl-cereal',
    tag: 'Cereal',
    verb: 'eat',
    label: 'Cereal. It is 11pm. Cereal.',
    kinds: ['bowl'],
    durationMinutes: 9,
    needDeltas: { hunger: 13, sanity: 4 },
    moneyDelta: 0,
    cleanlinessDelta: -2,
    anim: 'eat',
  },
  {
    id: 'laptop-watch',
    tag: 'One episode',
    verb: 'watch',
    label: 'One episode. One. You have been warned.',
    kinds: ['laptop'],
    durationMinutes: 45,
    needDeltas: { sanity: 10, energy: -4, social: -3 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'sit',
  },
  {
    id: 'slippers-on',
    tag: 'Slippers on',
    feet: {
      offerWhen: ['none', 'socks', 'sandals', 'shoes'],
      tagWhen: { sandals: 'Swap sandals', shoes: 'Swap shoes' },
    },
    verb: 'change',
    label: 'Slippers on. The day is over now.',
    kinds: ['slippers'],
    durationMinutes: 3,
    needDeltas: { sanity: 6, energy: 3, hygiene: 2 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    /* Bent over to the pair on the floor, not stood at it (`FOOTWEAR_SWAP`). */
    anim: 'reach',
  },
  {
    id: 'basket-sort',
    tag: 'Sort the basket',
    verb: 'tidy',
    label: 'Sort darks from lights. Mostly guessing.',
    kinds: ['basket'],
    durationMinutes: 9,
    needDeltas: { energy: -4, sanity: 3 },
    moneyDelta: 0,
    cleanlinessDelta: 6,
    anim: 'stand-use',
    chore: true,
  },
] as const;

/** Verb names as the player reads them on a button. One word where possible. */
export const VERB_LABEL: Readonly<Record<InteractionVerb, string>> = {
  open: 'Open',
  watch: 'Watch',
  play: 'Play',
  sit: 'Sit',
  nap: 'Nap',
  cook: 'Cook',
  eat: 'Eat',
  raid: 'Raid',
  drink: 'Drink',
  wash: 'Wash up',
  brew: 'Brew',
  sleep: 'Sleep',
  change: 'Change',
  shower: 'Shower',
  toilet: 'Use',
  brush: 'Brush',
  chill: 'Chill',
  lean: 'Lean',
  dry: 'Dry',
  fold: 'Fold',
  check: 'Check',
  tidy: 'Tidy',
  read: 'Read',
  work: 'Work',
  water: 'Water',
  sweep: 'Sweep',
  'switch-on': 'On',
  'switch-off': 'Off',
  prepare: 'Cook',
};

/**
 * What each thing in the flat is called on screen.
 *
 * Player-facing copy is written here and nowhere else. No label is ever
 * derived from an object id: `door-front` is "the front door", not
 * "door front". A kind with no entry shows its verb alone rather than
 * inventing a name.
 */
export const OBJECT_LABEL: Partial<Record<ObjectKind, string>> = {
  fridge: 'the fridge',
  cooker: 'the cooker',
  sink: 'the sink',
  counter: 'the worktop',
  cupboard: 'the cupboard',
  kettle: 'the kettle',
  table: 'the table',
  chair: 'the chair',
  stool: 'the stool',
  sofa: 'the sofa',
  tv: 'the telly',
  laptop: 'the laptop',
  'coffee-table': 'the coffee table',
  plant: 'the plant',
  sideboard: 'the sideboard',
  bed: 'your bed',
  wardrobe: 'the wardrobe',
  desk: 'the desk',
  toilet: 'the loo',
  shower: 'the shower',
  basin: 'the basin',
  mirror: 'the mirror',
  washer: 'the washing machine',
  'drying-rack': 'the drying rack',
  basket: 'the laundry basket',
  shelf: 'the shelves',
  books: 'the books',
  door: 'the front door',
  /*
   * Added with the depth pass. Every kind that offers a verb now has a
   * written name, because the action sheet groups what is in reach by
   * object and a group with no name reads as a list that lost its heading.
   */
  rug: 'the rug',
  lamp: 'the lamp',
  socket: 'the socket',
  'standing-fan': 'the fan',
  'air-con': 'the air-con',
  'ac-split': 'the air-con',
  window: 'the window',
  glazing: 'the window',
  'floor-lamp': 'the lamp',
  pinboard: 'the noticeboard',
  picture: 'the picture',
  clock: 'the clock',
  'tv-stand': 'the telly stand',
  mug: 'the mugs',
  bowl: 'the bowl',
  bottle: 'the bottles',
  slippers: 'your slippers',
  rail: 'the balcony rail',
  'bin-bag': 'the bins',
};

/** The name to show for a kind, or undefined when it has none written yet. */
export function objectLabel(kind: ObjectKind): string | undefined {
  return OBJECT_LABEL[kind];
}

/** The same name at the head of a list: `the cooker` as `The cooker`. */
export function objectHeading(kind: ObjectKind): string | undefined {
  const name = OBJECT_LABEL[kind];
  return name === undefined ? undefined : name.charAt(0).toUpperCase() + name.slice(1);
}

/** How close the raccoon has to be, in metres, for a verb to be offered. */
export const INTERACT = {
  reachMetres: 1.3,
  /** A tick finer than the reach, so a prompt does not flicker on the edge. */
  releaseMetres: 1.6,
  /**
   * How close counts as having said hello to a roommate.
   *
   * Wider than the reach: you greet someone by walking up to them, not by
   * standing on their feet, and a raccoon who is busy at the sink should
   * still count when you come over to him.
   *
   * Three metres, not two. At two, a roommate crossing the room put the
   * Say Hello button on screen for about a second before walking out of
   * range again, which measured as a quest a player could not reliably
   * finish. Across a small flat, calling hello from three metres is what a
   * person would actually do.
   */
  greetMetres: 3.0,
} as const;

/**
 * Where a sitting job finds its seat (`packages/sim/src/interact/seating.ts`),
 * in metres and degrees.
 */
export const SEATING = {
  /** Things that are what you sit or lie on: with no place on one, the verb is not offered. */
  itself: ['sofa', 'chair', 'stool', 'bed', 'toilet'] as readonly ObjectKind[],
  /** What a job at something else may be done in. Never a toilet, a ward's bed or a wheelchair. */
  borrowed: [
    'sofa',
    'armchair',
    'chair',
    'stool',
    'bar-stool',
    'office-chair',
    'pouf',
    'ottoman',
    'waiting-bench',
  ] as readonly ObjectKind[],
  /** The comfortable ones, looked at first. */
  lounge: ['sofa', 'armchair'] as readonly ObjectKind[],
  /**
   * Kinds lain on where `KIND_POINTS` says, when a place writes no anchor of
   * its own. Any kind with a seat in that table is sat on there.
   */
  lainOn: ['sofa', 'bed'] as readonly string[],
  /** Cushions of pieces drawn from a model whose seat is not at its kind's height, metres. */
  cushionOfKit: {
    'kit/luxe/lounge-chair-velvet': 0.54,
    'kit/luxe/rattan-armchair': 0.42,
  } as Readonly<Record<string, number>>,
  /** How high the pillow is drawn over what he lies on, a share of the piece's height. */
  pillowShare: { sofa: 0.24, 'sofa/open': 0, bed: 0.17 } as Readonly<Record<string, number>>,
  /** The least a piece runs for a body to lie along it. */
  lieFitsM: 1.8,
  /** How close the bottom of a thing is to the top it stands on. */
  standsWithinM: 0.06,
  /** Handicaps: a chair at the table beats a sofa, and a sofa any other chair, unless far nearer. */
  loungeM: 10,
  otherM: 20,
  /**
   * Things with a screen on their front, how far to the side of straight ahead
   * of it a seat may be, and how far before it a job is done on his feet.
   */
  screens: ['laptop', 'tv'] as readonly ObjectKind[],
  screenWithinDeg: 65,
  standBeforeM: 0.7,
  /** What is looked at from a seat, and how far off square it may be. */
  watched: ['tv'] as readonly ObjectKind[],
  watchWithinDeg: 60,
  /** Metres further he would go for a seat a radian squarer to it. */
  watchTurnM: 4,
} as const;

/** Lines the resolver gives back when a verb cannot run. Real copy, not codes. */
export const REFUSAL = {
  outOfRange: 'Too far away. Walk right up to it.',
  unknownObject: 'Nothing there to use.',
  noSuchVerb: 'That is not something you can do here.',
  busy: 'One thing at a time.',
  seatTaken: 'Taken. Somebody got there first.',
  broke: 'Not enough coins in the jar.',
  brokePocket: 'Not enough coins on you.',
  guest: 'Not yours to touch. You are a guest here.',
  alreadyWearing: 'Already on your feet.',
  alreadySet: 'Already done. Look at it.',
  /* The TV on its socket, pulled out: the thing to do is in reach. */
  unplugged: 'Not plugged in. The socket is right there.',
} as const;

/** What a verb reads when every seat for it has somebody in it. */
export const SEAT_COPY = {
  taken: 'Seat taken',
  /** Added to a job he can also do on his feet. */
  standing: ', standing',
} as const;

/** Finding the way round a flat. */
export const NAVIGATION = {
  /**
   * The cell, in metres, of the grid that is tried when the flat's own finds
   * no way: fine enough for the narrowest gap a raccoon fits through.
   */
  fineCellMetres: 0.05,
  /** How far to look for floor round a thing that is not floor itself. */
  nearestFloorMetres: 1.5,
} as const;

/**
 * Walking to the thing before using it.
 *
 * An action is a whole beat — approach, turn, do, finish — and these are the
 * numbers that beat is cut to. Metres, degrees, sim minutes and stick tilt.
 */
export const APPROACH = {
  /**
   * Degrees of slack before the raccoon counts as facing what he is about
   * to use. He turns at 720 degrees a second, so this is about a frame and
   * a half of turn: tight enough to read as deliberate, loose enough that
   * he never hunts for the last half-degree.
   */
  faceToleranceDeg: 16,
  /**
   * The tilt the walk-and-turn sends the mover while it is only turning.
   * Just over the mover's own 0.05 dead band — below it nothing turns at
   * all — and far under a walk, so turning on the spot creeps a centimetre
   * rather than overshooting the spot it just reached.
   */
  turnTilt: 0.08,
  /** How close to the spot itself the walk ends, in metres. */
  arriveMetres: 0.2,
  /** How far off the spot he may drift while he turns before he has to walk back to it. */
  leaveMetres: 0.35,
  /**
   * Room kept off furniture, in metres over his own radius, when he picks the
   * straightest way on. Without it he shaves corners he then catches on.
   */
  cornerRoomMetres: 0.06,
  /** How close to a corner of the route is round it, when nothing past it is in a straight line. */
  cornerReachMetres: 0.12,
  /** How hard he leans off a thing he is brushing past, against the pull of the way on. */
  cornerLean: 0.8,
  /** The least of his pace he keeps while he turns towards the way on. */
  cornerFloor: 0.3,
  /** Further than this and the raccoon jogs rather than strolls over. */
  runBeyondMetres: 3.6,
  /**
   * The last stretch, in metres, over which he eases off. Without it he
   * arrives at the sink at a full jog and stops dead on the spot, which
   * reads as a skid rather than as walking up to something.
   */
  easeMetres: 1.1,
  /** The slowest the ease is allowed to go, as a share of full tilt. */
  easeFloor: 0.35,
  /** Less gain than this, in metres, is not progress worth counting. */
  progressMetres: 0.06,
  /** Sim minutes of getting nowhere before he takes small steps, and how small. */
  creepAfterMinutes: 0.15,
  creepTilt: 0.15,
  /**
   * Sim minutes of getting nowhere before the raccoon steps towards open
   * floor instead of into whatever it is standing against.
   *
   * Collision slides one axis at a time, so the inside corner of a chair is
   * a pocket where both axes are shut and the steering can do nothing. Well
   * under `giveUpMinutes`: one try at getting out, then give up honestly.
   */
  unwedgeMinutes: 0.7,
  /**
   * Sim minutes of no progress before the walk gives up, counted in the time
   * the mover was stepped by: a slow machine steps him less than the clock
   * moves, and must not run out of patience with a walk it is slowing down.
   * The day runs at two thirds of a sim minute a real second, so this is about three real
   * seconds of getting nowhere — a raccoon wedged behind the sofa, not one
   * taking the long way round the table.
   */
  giveUpMinutes: 2,
  /**
   * The whole walk's budget, in sim minutes, however well it is going.
   *
   * A raccoon wedged in a corner slides along the wall rather than standing
   * still, so he covers ground for ever and the no-progress test never
   * fires. Nothing in a twelve-by-nine flat is a thirty-second walk, so a
   * walk that long has failed whatever it looks like.
   */
  maxWalkMinutes: 20,
  /** How hard the player has to push the stick to take the wheel back. */
  cancelTilt: 0.22,
  /**
   * Sim minutes an action is allowed to settle before movement cancels it.
   * Arriving at the sink at walking pace and stopping takes about a tenth
   * of a real second, and without this grace the action the walk was for
   * cancelled itself on the frame it started.
   */
  settleMinutes: 0.5,
} as const;

/**
 * Kinds that are never what the player meant.
 *
 * The prompt points at the nearest thing in reach, and distance is measured
 * to an object's middle — so a rug three metres across, with the raccoon
 * standing in the middle of it, measured as the closest thing in the flat
 * and took the action button hostage in every room. These sort last: still
 * offered, never offered first.
 */
export const INCIDENTAL_KINDS: readonly ObjectKind[] = ['rug', 'picture', 'clock', 'sign'];

/** Copy for the action cards. Short, plain, and never an instruction. */
export const ACTION_COPY = {
  /** Over the ring while a timed action runs. */
  doingKicker: 'Doing now',
  /** Over the ring while the raccoon is still walking over. */
  goingKicker: 'On the way',
  walkingTo: 'Walking to',
  turningTo: 'Getting into position',
  /** Under the Stop button, and the sheet's own subtitle. */
  stopAnyTime: 'Stop any time',
  /** When an automatic walk cannot get there. */
  cannotReach: 'Cannot get to it from here.',
  /** When the player takes the stick back mid-walk. */
  walkCancelled: 'Changed your mind. Fair enough.',
  /**
   * The button when nothing is within arm's reach. A greyed-out verb and
   * silence is what the founder met: the fridge was across the room and the
   * game neither said so nor offered to go. Tapping this walks him there
   * and does the thing when he arrives, so it is one tap and not a refusal.
   */
  goToKicker: 'Walk over to',
  goToHint: 'Tap to go. The mark shows where to stand.',
  /** The sheet's own title once it holds more than one thing. */
  aroundYou: 'Around you',
  /** Heads the half of the list he would have to walk to. */
} as const;

/**
 * Copy for the contextual interaction panel.
 *
 * `docs/INTERACTION-CONTRACT.md` §5. Every line here is the panel's own
 * voice: what it is, what is behind More, and the one line it says when
 * there is genuinely nothing near the player. Not one of them explains the
 * simulation — a reason a verb cannot be taken is written on the
 * simulation's side and arrives with the verb.
 */
export const PANEL_COPY = {
  /** The panel's heading, and its own name to a screen reader. */
  title: 'Around you',
  aria: 'What you can do here',
  /** Standing in the middle of a room with nothing in arm's reach. */
  empty: 'Nothing within reach. Have a wander.',
  /** The way to the rest of the list, and the sheet it opens. */
  more: 'More',
  moreTitle: 'Everything around you',
  /** Over a row the raccoon would walk to first. */
  walk: 'A few steps away',
  /** Under the rows, once there is something behind More to find. */
  moreHint: 'Everything else is behind More.',
} as const;

/**
 * The object name to show under an action's own name, or undefined when it
 * would only repeat it.
 *
 * The action button stacks the verb's tag over the thing it acts on, which
 * reads well for `Wash Dishes` over `the sink` and badly for `Slippers On`
 * over `your slippers` — one broken sentence rather than two lines. A tag
 * that already names the object says it once, so the second line is dropped.
 */
export function objectSubtitle(tag: string, kind: ObjectKind): string | undefined {
  const label = objectLabel(kind);
  if (label === undefined) return undefined;
  // `your slippers` and `the sink` both reduce to the noun they are about.
  const noun = label.replace(/^(the|your|a|an)\s+/i, '').toLowerCase();
  return tag.toLowerCase().includes(noun) ? undefined : label;
}

/**
 * Talking to a roommate: the chips that appear beside the pair.
 *
 * Lesson 8 of the experience references (reference 17): the choices are a
 * short stack of small pills floating next to the two characters, and the
 * world stays visible behind them. On a 390 pixel-tall screen that is the
 * only interaction menu shape there is — a sheet would take the room with it.
 *
 * What a chip *does* is not new work. `ApproachKind` in `temperament.ts` has
 * had four approaches, four personalities' worth of answers, a tone ladder,
 * a mark, a gesture and a price in warmth and trust since the temperament
 * pass, and **nothing in the game ever called it**: the one thing a player
 * could do to a roommate was say hello once. These chips are the hand on
 * that system. Everything below is the tuning and the copy; the rules are
 * `packages/sim/src/interact/pair.ts`.
 *
 * The icon ids name drawn shapes in the client's chip icon set, from the
 * interaction-chip sheet. They are never a letter, never an emoji and never
 * a photograph of a hand: the cast is raccoons, so a paw is a mitten.
 */
export type PairApproachId = 'greet' | 'favour' | 'gift' | 'prank';

/** The drawn marks a chip may carry. One per chip, from the chip sheet. */
export type ChipIconId = 'paw-wave' | 'paw-lend' | 'gift-box' | 'swirl';

export interface PairChipDef {
  readonly id: PairApproachId;
  /** What the player reads on the chip. Two words where possible. */
  readonly label: string;
  /** The drawn mark on it. */
  readonly icon: ChipIconId;
  /** What a screen reader hears, with the roommate's name appended. */
  readonly spoken: string;
}

/**
 * The four, in the order they stack beside the pair: warmest first, so the
 * thumb lands on kindness and has to travel for mischief.
 */
export const PAIR_CHIPS: readonly PairChipDef[] = [
  { id: 'greet', label: 'Hello', icon: 'paw-wave', spoken: 'Say hello to' },
  { id: 'favour', label: 'Lend a paw', icon: 'paw-lend', spoken: 'Offer a hand to' },
  { id: 'gift', label: 'Share food', icon: 'gift-box', spoken: 'Share your food with' },
  { id: 'prank', label: 'Wind up', icon: 'swirl', spoken: 'Wind up' },
];

/** Chip tuning: reach, cooldowns and how many may stack. Metres and minutes. */
export const PAIR = {
  /**
   * How close the player stands before the chips appear, in metres.
   *
   * The same reach as `INTERACT.greetMetres`, deliberately: a roommate you
   * are close enough to say hello to is a roommate you are close enough to
   * do anything else to, and two different distances for one pair would
   * read as the game changing its mind about whether you are together.
   */
  reachMetres: 3.0,
  /**
   * How much further the roommate who already has the stack may drift before
   * it is taken off them, in metres. Stops two raccoons standing together
   * passing the chips back and forth as they shift their weight.
   */
  holdMetres: 0.9,
  /**
   * How long the stack is held after they have walked out of reach, in real
   * milliseconds. A tap already on its way down lands on the chip it was
   * aimed at; the offer is re-tested when it does.
   */
  lingerMs: 1_400,
  /** Sim minutes before the same approach may be aimed at the same raccoon. */
  cooldownMinutes: 45,
  /** The most chips drawn at once. Four fits a 390 px screen; five does not. */
  maxChips: 4,
  /** A raccoon this tired is asleep on his feet and answers nothing. */
  asleepEnergyUnder: 8,
} as const;

/**
 * Why a row is locked: plainly, what is in the way or what to do first.
 *
 * Every one of these is a condition the simulation already holds, so none of
 * them is a guess: he was greeted a moment ago, he is asleep, there is
 * nothing of his to tidy, your paws are empty.
 */
export const PAIR_REFUSAL = {
  justDid: 'Done. Try again later.',
  asleep: 'Asleep. Wait until morning.',
  nothingOfTheirs: 'They have nothing to tidy.',
  emptyPaws: 'Pick up some food first.',
  tooSour: 'Be kind to them first.',
} as const;

/**
 * The roster's own numbers: when a roommate reads as asleep, and how much
 * banked warmth counts as a bond without a single fond memory behind it.
 *
 * Separate from `PAIR` on purpose. The chips ask *can I do this to them now*;
 * the roster asks *how do we stand*, and the two answers are allowed to be
 * read off different thresholds without one dragging the other with it.
 */
export const CAST = {
  asleepEnergyUnder: 8,
  warmEnough: 55,
} as const;

/**
 * What the player's own raccoon says as they do it.
 *
 * The roommate's answer is `RESPONSES`, four personalities deep. This is the
 * other half of the exchange, which the flat has never had: the player's
 * line. Three each, picked off the seed and the minute, so a hello is not
 * the same six words every time and two machines still hear one flat.
 *
 * Twelve words or fewer, no emoji, no names: any of the four raccoons may be
 * the one saying it.
 */
export const PAIR_OPENERS: Readonly<Record<PairApproachId, readonly [string, string, string]>> = {
  greet: ['There you are.', 'Alright? You look busy.', 'Hello, you.'],
  favour: ['Leave that. I will sort it.', 'I have got this one.', 'Go on, I will do it.'],
  gift: ['Here. You looked hungry.', 'Take this before I eat it.', 'Saved you some.'],
  prank: ['Look behind you. No reason.', 'That was me. Obviously.', 'You walked right into it.'],
};

/**
 * Changing into slippers as a thing the body does, 14 December. The
 * founder: bend, take the shoes off, put the slippers on, stand, and the
 * model changes. Shares of the action's own length, in order: the shoes
 * come off once he is bent to the floor, the slippers go on once he has
 * picked them up, and he stands in them for the rest of it.
 */
export const FOOTWEAR_SWAP = {
  interactionId: 'slippers-on',
  /** The pairs that count as slippers, in the order one is reached for. */
  slippers: ['house-slippers', 'fur-slippers'],
  shoesOff: 0.3,
  slippersOn: 0.6,
} as const;
