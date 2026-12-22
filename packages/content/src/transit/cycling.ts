/**
 * Raccoons on bicycles: how many ride, how fast, how they sit.
 *
 * The bikes run the same traffic rules as the cars (`packages/sim`'s
 * `stepTraffic`), on lanes of their own down the middle of the painted
 * cycle bands, and stop at the same painted lines on the same lights.
 */

/** The fleet: a share of the hour's traffic curve, at a bicycle's pace. */
export const CYCLING = {
  /** Bikes out at the busiest hour, across the district's own streets. */
  maxBikes: 12,
  /** A raccoon's cruising pace on a city bike. */
  speedKph: 15,
  /**
   * A raccoon is 1.19 m tall, so a bike built for one is a child's size:
   * the whole bike is drawn at this share of a grown-up's.
   */
  scale: 0.72,
  /**
   * A bike and its rider are drawn while a ball of this radius, metres, is in
   * view: wider than the pair, so the camera's turn never outruns them.
   */
  seenMarginM: 3,
  /** Under this, metres a second, a stopped rider puts a foot down. */
  footDownMps: 0.25,
  /** How long the foot takes to go down or come back up, seconds. */
  footEaseSeconds: 0.35,
  /** The bell: who it rings at, and how often a rider may ring it, seconds. */
  bellEverySeconds: 4,
  /** Lean into the ride, radians at full pace, and the bars' gentle wander. */
  leanForward: 0.05,
  wobble: { radians: 0.035, hz: 0.6 },
  /** Pedal-cycle frames baked into the far crowd's flipbook. */
  rideFrames: 8,
} as const;

/**
 * Where a rider's hips, hands and feet go, as shares of their own leg
 * length (hip to ankle). Measured against the bike's own geometry in
 * `bicycles.ts`, so the hands meet the bars and the feet stay on the pedals.
 */
export const RIDE_POSE = {
  /** The bottom bracket, from the hip: forward, and down. */
  crankForward: 0.3,
  crankDown: 0.74,
  /** The bottom bracket's height off the road: how far a stopped foot has to reach. */
  bbHeight: 0.34,
  /** The crank arm, from the bottom bracket to the pedal. */
  crankRadius: 0.2,
  /** The grips, from the hip: forward, and up. */
  gripForward: 0.78,
  gripUp: 0.62,
  /** How far apart the grips are, either side of the middle. */
  gripSide: 0.36,
  /** A rider leans the back forward towards the bars, radians. */
  spine: 0.32,
  /** Stopped: the near foot reaches for the road, this far out to the side. */
  footDownSide: 0.42,
} as const;

/** The player on two wheels: his own machine, at the size of him. */
export const RIDER = {
  /** The leg his bicycle is built round, hip to ankle, metres. */
  bicycleLegM: 0.5,
  /** His ankle over whatever the foot is on. */
  ankleM: 0.07,
  /** Stopped: how far out the foot goes down, and how far the machine tips on to it. */
  footOutM: 0.26,
  stopLeanRad: 0.1,
  /** Parked, a bicycle leans on its stand. */
  kickstandRad: 0.12,
  /** The left pedal where a stopped rider leaves it, and the gear from wheel to crank. */
  readyCrankRad: Math.PI * 1.2,
  gear: 2.4,
} as const;

/** The three bikes on the street. Colours are the frames'. */
export type BikeStyleId = 'city' | 'road' | 'cargo';

export interface BikeStyle {
  readonly id: BikeStyleId;
  /** Share of the bikes on the street that are this one. */
  readonly weight: number;
  readonly colours: readonly string[];
}

export const BIKE_STYLES: readonly BikeStyle[] = [
  { id: 'city', weight: 6, colours: ['#2f6b5a', '#b8352c', '#e2e0da', '#d9b44a', '#6f8fb3'] },
  { id: 'road', weight: 3, colours: ['#1f3f66', '#22252a', '#c4472f', '#e8e6e0'] },
  { id: 'cargo', weight: 2, colours: ['#3d5a3f', '#8a5a2b', '#2b4f6b'] },
];
