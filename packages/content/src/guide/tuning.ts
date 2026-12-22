/**
 * The guide's numbers: how a route is chosen, when it is left, when it is
 * reached, and where a car may be stood at the end of one.
 *
 * The rules are `packages/sim/src/guide`; the mini map that draws them is
 * `apps/client/src/nav`. Metres, seconds and radians unless a name says so.
 */

export const GUIDE_WALK = {
  /** The side of one square of the walking grid. */
  cellM: 0.5,
  /**
   * What a metre costs on each kind of ground, against a metre of pavement.
   * Walking in the road is dear enough that a crossing one block on is always
   * the better answer, and cheap enough that a raccoon who starts out in the
   * middle of the road still gets a way off it.
   */
  cost: { pavement: 1, crossing: 1.75, carriageway: 9 },
  /**
   * Added within this of the road's edge: the middle of the pavement is where
   * a person walks, and in winter the kerb is where the snow is banked.
   */
  kerbM: 0.9,
  kerbCost: 0.6,
  /** Ground this close to something solid costs a little more: nobody hugs a wall. */
  elbowRoomM: 1.1,
  elbowCost: 0.5,
  /** How far off the walkable ground an end of a route may be and still be joined to it. */
  joinM: 7,
  /** How far each side of its middle line a painted crossing may be walked. */
  crossingHalfM: 1.6,
} as const;

export const GUIDE_DRIVE = {
  /** Metres a manoeuvre is worth, added to the distance when routes are compared. */
  turnCostM: { left: 14, right: 7, straight: 0, back: 55 },
  signalCostM: 8,
  /** Setting off against the way the car points: it has to turn round first. */
  wrongWayCostM: 70,
  /** Metres of the way over which turning round is still the thing to say. */
  turnRoundM: 7,
  /** A metre walked from the car counts as this many driven. */
  walkWorth: 3,
  /** The road is given up this far short of the edge of the walkable world. */
  edgeInsetM: 5,
  /** The circle the route is proved clear with: half a van, and a little. */
  bodyRadiusM: 1.05,
  /** How far off the road a car may be and still be given a road route. */
  joinM: 24,
  /** Points along the curve of one turn. */
  turnSteps: 8,
} as const;

/** Where a car may be left at the kerb. */
export const GUIDE_PARKING = {
  /** Kept clear of a junction mouth, of the road's own end, and of a crossing: the road kit's rules for the bays it paints. */
  clearOfMouthM: 5,
  clearOfEndM: 10,
  clearOfCrossingM: 6,
  /** No car across a doorway or a driveway: half its length, and this far over the pavement. */
  clearOfDoorM: 2.3,
  doorAcrossM: 7,
  /** The car itself, nose to tail and flank to flank. */
  carM: { long: 4.4, wide: 1.85 },
  /** Its flank stands this far inside the bay's line on the road side, so as much snow as can be is left at the kerb. */
  insideLineM: 0.1,
  /** Bumper to bumper, with room to pull out. */
  bayM: 6.5,
  /** Pulling in takes this many metres of road. */
  pullInM: 5,
  /** Slower than this is stopped: a car going by its bay has not parked in it. */
  stoppedMps: 0.5,
  /** Metres between the places tried along a kerb. */
  stepM: 1,
} as const;

/** How a route is followed, on foot and at the wheel. */
export const GUIDE_FOLLOW = {
  foot: { offM: 5, offSeconds: 1.2, arriveM: 1.2, aheadM: 14, turnSoonM: 9 },
  drive: { offM: 10, offSeconds: 1.1, arriveM: 4, aheadM: 60, turnSoonM: 32 },
  /** A new route is not worked out more often than this. */
  rerouteEverySeconds: 2,
  /** How far back along the route a player may be found before it counts as leaving it. */
  behindM: 8,
} as const;

/** At a crossing: how near its kerb the guide starts to talk about it. */
export const GUIDE_CROSSING = { sayWithinM: 3.5 } as const;

/**
 * When a turn is said to a driver. It is told in time, not metres: the same
 * seconds to act at any speed, and never later than `leastM`.
 */
export const GUIDE_CALL = {
  soon: { seconds: 8, leastM: 60, mostM: 120 },
  here: { seconds: 1.6, leastM: 7, mostM: 18 },
} as const;

/** What counts as a turn worth saying. */
export const GUIDE_TURN = {
  /** Bends gentler than this are the way going on. */
  leastRad: 0.7,
  /** A bend this sharp is going back the way you came. */
  backRad: 2.6,
  /** On foot, no turn is said in the last of the way. */
  lastM: 6,
  /** Bends closer together than this are one bend. */
  mergeM: 5,
  /** A place this near a turn can be named in it. */
  landmarkM: 15,
} as const;
