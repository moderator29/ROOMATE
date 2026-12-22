/**
 * How a car you drive yourself feels in the thumb, and what it does when it
 * meets something.
 *
 * `DRIVING` is the car: how hard it pulls, brakes and turns. This is the
 * driver's half: how one stick becomes a throttle and a wheel, how the body
 * leans, what a kerb costs, and how gently a bump is taken. Every number is
 * read by `packages/sim/src/transit/handling.ts` and `driveAmong.ts`.
 */
export const DRIVE_FEEL = {
  /** A stick pushed less than this far asks for nothing. */
  stickDeadzone: 0.18,
  /**
   * Point where you want to go. The stick's angle off the nose, in radians,
   * at which the wheel is hard over; less than that steers in proportion,
   * so the car settles onto the heading the thumb holds.
   */
  fullLockRad: 0.9,
  /** Further off the nose than this, the stick means "back": brake, then reverse. */
  reverseConeRad: 2.2,
  /**
   * Once reversing, the stick keeps meaning "back" until it comes this far
   * round to the front, so a backing car does not flick between gears as
   * it swings.
   */
  reverseHoldRad: 1.75,
  /**
   * How a frame is cut up. The rule is stepped no coarser than `stepSeconds`,
   * as often as the frame needs, so a phone at ten frames a second drives at
   * the same pace as one at sixty. Past `frameMaxSeconds` the rest is let
   * go: a tab that was hidden must not throw a car down the street.
   */
  stepSeconds: 1 / 30,
  frameMaxSeconds: 0.25,
  /** Off the carriageway: pavements and squares are taken at a crawl. */
  kerb: {
    /** The fastest a car goes with its middle off the road, metres a second. */
    crawlMps: 3.2,
    /** How hard the kerb scrubs the speed down to that. */
    dragMps2: 11,
    /** Mounting a kerb faster than this is a thump. */
    bumpAboveMps: 4,
  },
  /** Meeting a wall or another vehicle. Nobody and nothing is ever hurt. */
  bump: {
    /** Slower than this it is a stop, not a bump. */
    minMps: 1.5,
    /** The share of the speed it rolls back off with, and the most that is. */
    bounce: 0.22,
    bounceMaxMps: 1.2,
    /** Other vehicles further than this from the car are not looked at. */
    nearM: 14,
  },
  /** The body on its springs: roll out of a turn, nose down on the brake. */
  lean: {
    rollPerMps2: 0.009,
    rollMaxRad: 0.09,
    pitchPerMps2: 0.0062,
    pitchMaxRad: 0.055,
    /** Two wheels lean the other way, into the turn, and further. */
    twoWheelRollPerMps2: 0.03,
    twoWheelRollMaxRad: 0.2,
  },
  /**
   * The springs the body rides on. Slacker than critical, so it dips on the
   * brake, comes back past level once and is still: that one overshoot is
   * what reads as weight. A two-wheeler is balanced rather than sprung and
   * does not overshoot.
   */
  springs: {
    /** How quickly it swings, radians a second. */
    stiffness: 11,
    /** 1 is no overshoot at all. */
    damping: 0.42,
    twoWheelDamping: 1,
    /** Mounting a kerb throws the body up at this share of the pace it met it, up to a limit. */
    kerbKick: 0.07,
    /** Meeting a wall or a bumper nods the nose, radians a second for each metre a second. */
    bumpNod: 0.1,
    kickMax: 0.6,
    /** The most the body rises or drops on them, metres. */
    heaveMaxM: 0.05,
    /** The road under it: a small shiver that grows with speed, metres, and its two wavelengths. */
    roadM: 0.0035,
    roadWaveM: [3.1, 1.27] as const,
  },
  /**
   * What the car leaves in the air. Exhaust shows in the cold only, thick
   * while it idles and in one good puff as it pulls away; a wet road throws
   * spray off the back tyres. All one pool of soft points.
   */
  air: {
    pool: 48,
    exhaust: {
      /** Puffs a second standing still, and flat out. */
      idleHz: 5,
      runHz: 8,
      lifeS: 1,
      startM: 0.06,
      endM: 0.45,
      opacity: 0.32,
      /** Ticking over, a thread of it: this share of the puff he pulls away with. */
      idleShare: 0.35,
      /** From the tail: how far across, as a share of the width, and how high, metres. */
      acrossShare: 0.32,
      heightM: 0.24,
      driftMps: 1.1,
      riseMps: 0.32,
      /** By this speed the wind has torn all but the rest of it away: left whole, it was a row of balls behind him. */
      thinned: 0.9,
      thinnedMps: 7,
    },
    spray: {
      /** Only on a road this wet, 0 to 1, and faster than this. */
      fromWet: 0.3,
      fromMps: 3.5,
      hz: 22,
      lifeS: 0.45,
      startM: 0.08,
      endM: 0.5,
      opacity: 0.2,
      riseMps: 0.9,
    },
  },
  /**
   * What the traffic sees of a driven car: points along its body no further
   * apart than this, so a van behind stops at the bumper, not at the middle.
   */
  bodySpotEveryM: 0.9,
  /** Traffic keeps this much further back from a car a player drives: his view stands there. */
  roomBehindM: 6,
  /** The read-out: at or under this many metres a second it shows zero. */
  readoutZeroMps: 0.25,
} as const;

/**
 * The car anybody may take from the kerb outside home.
 *
 * A player who owns nothing still finds one car they are allowed into, so
 * the first walk down the stairs can end at a steering wheel. It is lent,
 * never owned: it is not in the garage, cannot be sold, and stands at its
 * own kerb again the next day (`stillThere` in the client's `state/driving.ts`).
 */
export const COURTESY_CAR = {
  id: 'courtesy-1',
  kindId: 'hatchback',
  colour: '#3f6f8c',
} as const;

/** What the driver does at the wheel (`driverLife.ts`): radians, metres a second, seconds. */
export const DRIVER_LIFE = {
  /** How far his head goes round into a corner at full lock. */
  lookYaw: 0.8,
  /** How far he leans with it, flat out. */
  leanRad: 0.11,
  /**
   * With his window down he hangs out of it: shifted this far along the seat
   * to the door, metres, and over by this much, so an ear and a cheek are past
   * the pillar. Standing still he watches the street go by, this far round.
   */
  outM: 0.24,
  outRad: 0.28,
  outYaw: 0.7,
  /** Pulling up from more than this he looks in the mirror, up and to his right. */
  mirrorAfterMps: 3,
  stoppedMps: 0.3,
  mirrorSeconds: 1.1,
  mirrorYaw: 0.6,
  mirrorPitch: 0.18,
  /**
   * His arm over the sill of the open window, whenever the wheel is near
   * enough straight to be left to the other paw. Where the paw lies, in the
   * car's own metres, and how long it takes to get there and back.
   */
  armOutSteer: 0.35,
  armOutMs: 420,
  sill: [1.22, 1.02, 0.05] as const,
  /**
   * With an open roof over him he sits up instead of hanging out: this much
   * higher once the engine runs, and this far in from the door, so both ears
   * stand in the wind. His arm stays over the sill.
   */
  roof: { liftM: 0.34, inM: 0.07 },
  /** The window goes down this long after the key. */
  windowMs: 900,
  /** Still held up this long after his horn, he sounds it again. */
  hornAgainSeconds: 5,
  /** Pushing on and going nowhere for this long, he is told what is in the way. */
  heldAfterSeconds: 0.6,
} as const;

/**
 * One small thing goes wrong, or right, every time he gets in. The first is
 * always the horn: he climbs in elbow first and the whole street hears it.
 * After that they take turns. `at` is seconds after he is in the seat.
 */
export const GET_IN_GAGS = [
  { line: 'drive.gag.horn', sound: 'hornCar', face: 'embarrassed', at: 0.25 },
  { line: 'drive.gag.seat', sound: null, face: 'side-eye', at: 0.8 },
  { line: 'drive.gag.mirror', sound: null, face: 'smug', at: 0.8 },
  { line: 'drive.gag.belt', sound: null, face: 'happy', at: 0.8 },
] as const;

/** How long the line hangs and the face holds, milliseconds. */
export const GET_IN_GAG_MS = 2600;
