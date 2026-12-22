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
    rollPerMps2: 0.0075,
    rollMaxRad: 0.05,
    pitchPerMps2: 0.0045,
    pitchMaxRad: 0.032,
    easeMs: 160,
    /** Two wheels lean the other way, into the turn, and further. */
    twoWheelRollPerMps2: 0.03,
    twoWheelRollMaxRad: 0.2,
  },
  /**
   * What the traffic sees of a driven car: points along its body no further
   * apart than this, so a van behind stops at the bumper, not at the middle.
   */
  bodySpotEveryM: 0.9,
  /** The read-out: at or under this many metres a second it shows zero. */
  readoutZeroMps: 0.25,
  /** Times a second the read-out is refreshed. A number, not a needle. */
  readoutHz: 6,
} as const;

/**
 * The car anybody may take from the kerb outside home.
 *
 * A player who owns nothing still finds one car they are allowed into, so
 * the first walk down the stairs can end at a steering wheel. It is lent,
 * never owned: it is not in the garage, cannot be sold, and stands at its
 * own kerb again the next day.
 */
export const COURTESY_CAR = {
  id: 'courtesy-1',
  kindId: 'hatchback',
  colour: '#3f6f8c',
} as const;
