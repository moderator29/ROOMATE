/**
 * Driving from the driver's own seat (the founder, 23 December, with
 * `docs/refs/founder-2026-12-23/inside-the-car.jpg`): the windscreen and its
 * pillars, the bonnet's edge, the dash, the wheel in his own paws, the street.
 *
 * Places are in the hero car's cabin frame (`HERO_CAR.fit` turns it to
 * metres): nose +Z, the driver's side +X, the road at nought.
 */

/** Where a player drives from. Kept with his settings. */
export const DRIVE_VIEWS = ['seat', 'behind'] as const;
export type DriveView = (typeof DRIVE_VIEWS)[number];

/** His picture is the seat, so a first drive opens there. One tap is behind the car. */
export const DEFAULT_DRIVE_VIEW: DriveView = 'seat';

export const DRIVER_EYE = {
  /** One place for every raccoon: over the dash and under the roof, whoever sits there. */
  at: [0.38, 1.33, -0.16] as const,
  /**
   * The view up and down, in degrees, by the screen's shape (width over
   * height): wide on an upright phone, so the pillar and the whole wheel are
   * in it, and narrow on a phone held sideways. `down` is how far below level
   * he looks at rest: the road in the middle of the glass, the wheel under it.
   */
  tall: { shape: 0.46, fov: 76, down: 13.5 },
  wide: { shape: 2.16, fov: 50, down: 7 },
  /** The nearest thing drawn, metres: nearer than his paws and the pillar. */
  nearM: 0.1,
  /** The way into the seat and out of it, milliseconds. */
  blendMs: 850,
  /** From behind the car, the lens starts in when he has a leg in, seconds. */
  inAfterS: 1.5,
  /** Nearer the seat than this share, a car without its own cabin gets the shared one. */
  cabinFrom: 0.9,
  /** How far he may look round, degrees: over the shoulder, up at a sign, down at his knees. */
  lookAside: 125,
  lookUp: 24,
  lookDown: 34,
  /** Degrees of look up or down for a degree of the camera's own tilt. */
  tiltScale: 1.8,
  /** Driving on, and his hand off the glass this long, his eyes ease back to the road, and how slowly. */
  backAfterMs: 700,
  backMs: 420,
  /** He looks a little into a bend, this far at full lock, degrees, and how slowly. */
  intoBend: 7,
  bendMs: 380,
  /** How much of the body's dip and lean is left to see from inside: none of it is in the lens. */
  bodySway: 0.3,
} as const;

/** The steering wheel and the dials, as he sees them. */
export const DRIVER_WHEEL = {
  /** How far the wheel is turned at full lock, radians: his paws stay on it, so no more than arms can. */
  lock: 1.2,
  /** Where his paws hold it, radians round the rim from the top: ten to two. */
  pawAt: 1.02,
} as const;

export const DRIVER_DIALS = {
  /** The top of the speed dial, kph: over every car's own top speed. */
  kphMost: 80,
  /** The needles' sweep, radians, from the bottom left round to the bottom right. */
  sweep: Math.PI * 1.5,
  /** The rev needle's rest and reach, as shares of its dial: idling, and flat out. */
  revs: { idle: 0.11, most: 0.72 },
  /** How slowly a needle follows, milliseconds. */
  needleMs: 140,
} as const;

/** His own two paws on the rim, cut from his own body at one size for every raccoon. */
export const DRIVER_PAWS = {
  /** From the wrist to the fingertips, open, metres in the cabin frame. */
  longM: 0.105,
  /** His arms are short and the lens is far back: the sleeve is drawn this much longer, down out of the picture. */
  sleeve: 2.5,
  /** How the paw lies on the rim, in its own frame: how far the rim is off the palm, and how far up the paw. */
  offPalmM: 0.026,
  alongShare: 0.6,
  /** The paw rolled over the rim, radians: the back of it faces him, the fingers go over and round. */
  roll: -0.95,
  /** And turned up along the rim, radians, so that his knuckles are seen and not only his wrist. */
  climb: 0.6,
  /** The fingers closed round it, radians. */
  close: { knuckle: 1.0, finger: 1.25, fold: 0.6, swing: 0.1 },
  /** Where each forearm comes from, in the cabin frame, out from the wheel's middle line: below the picture. */
  elbow: [0.27, 0.72, -0.02] as const,
  /** They come up onto the wheel as the engine starts, from this far below, in this long. */
  riseM: 0.3,
  riseMs: 520,
} as const;
