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
   * in it, and narrower on a phone held sideways. `down` is how far below
   * level he looks at rest: a touch over it, so the horizon is a little under
   * half way down, as in the founder's picture, and the dash has the bottom.
   * `pillar`, `mirrorOut` and `mirrorUp` are where the pillar's foot and the
   * mirror stand from straight ahead, in degrees, out to their own sides,
   * and `roof` how far up the slim edge the mirror hangs from is.
   */
  tall: {
    shape: 0.46,
    fov: 76,
    down: -1.5,
    pillar: 16.5,
    mirrorOut: 1,
    mirrorUp: 32.5,
    roof: 38.6,
  },
  wide: { shape: 2.16, fov: 62, down: -3, pillar: 41, mirrorOut: 16, mirrorUp: 25.5, roof: 32 },
  /**
   * From the seat the front of the car is not drawn over this height, ahead
   * of here and inside of here (cabin frame): the roof, the visors and the
   * posts, but not the door mirrors (`hero/seatView.ts`).
   */
  open: { above: 1.115, behind: -0.3, within: 0.86 },
  /** The roof drawn instead: how far ahead of him its edge is, metres, and its size. */
  roof: { aheadM: 0.44, size: [1.3, 0.03, 1] as const, lining: '#cfc6b8' },
  /** The pillar drawn instead: how far out it leans, degrees, how far off, and half its width. */
  pillar: { lean: 13, far: 0.86, thickM: 0.019 },
  mirror: { far: 0.6, wideM: 0.12 },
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
  /**
   * How far a paw goes round with the rim before the rim slides through it,
   * radians, up over the top and down: an arm reaching across hid the dials.
   */
  slips: { up: 0.42, down: 0.85 },
  /**
   * Seen from outside. His arms are not half as long as the way to the wheel,
   * so it comes back to him on its column, metres, in this long, and he holds
   * it low, where his short arms are. His paws go this far round with it, up
   * or down, his wrists stay this far behind the rim, and his arms give no
   * more than this: any longer and they read as rubber.
   */
  outside: {
    pawAt: 2.2,
    backM: 0.27,
    easeMs: 260,
    slips: { up: 0.25, down: 0.25 },
    wristM: 0.045,
    stretch: 1.2,
  },
} as const;

/** The light in the cabin after dark (`hero/cabinGlow.ts`). */
export const DRIVER_NIGHT = {
  /** The dials' glow, from just in front of their face, in the face's own frame, metres. */
  dials: { colour: '#ffb26b', strength: 1.5, at: [0, 0.03, 0.12] as const },
  /** What comes in from the street, from above. */
  street: { colour: '#9fb4e0', strength: 0.35 },
  /** Half as bright this far from the dials, metres. */
  reachM: 0.32,
  /** The least any surface gives back, so that black trim has an edge. */
  leastPaint: 0.012,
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
  /** And no broader than this from its middle, metres. */
  halfWideM: 0.043,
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
  /** How much is left of the model's own thumb and fingertips, under the made ones. */
  tucked: { thumb: 0.3, finger: 0.4 },
  /**
   * His fingers and thumb round the rim: how thick, how long a claw, where
   * along the rim each starts, and from where round it to where, radians, with
   * nought at the back of the paw and half a turn on the far side.
   */
  digits: {
    thickM: 0.0082,
    clawM: 0.0055,
    onRimM: 0.0235,
    archM: 0.016,
    along: [0.025, 0.0085, -0.008, -0.024],
    from: -0.75,
    to: [3.5, 3.7, 3.6, 3.3],
    thumb: { from: -0.5, to: -0.75, alongFrom: 0.012, alongTo: 0.056 },
  },
  /** Where each forearm comes from, in the cabin frame, out from the wheel's middle line: below the picture. */
  elbow: [0.5, 0.7, -0.06] as const,
  /** His fur: how long over the arm, metres, how much of that over the paw, and in how many layers. */
  fur: { longM: 0.006, pawShare: 0.3, layers: 5 },
  /** Who wears a sleeve to the wrist: cloth has no fur, and is drawn as it is. */
  sleeved: [
    ...['nightowl', 'landlord', 'cook', 'bosslady', 'cryptodegen', 'rider', 'shopkeeper'],
    ...['server', 'student', 'influencer', 'techbro', 'banker', 'nurse'],
  ] as readonly string[],
  /** They come up onto the wheel as the engine starts, from this far below, in this long. */
  riseM: 0.3,
  riseMs: 520,
} as const;
