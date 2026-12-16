/**
 * The spots a shop, a supermarket, a restaurant or a mall declares so its
 * flows run in it (16 December 2026): where people pay, where the goods sit,
 * where the queue forms, where the staff fetch stock from, and its lifts.
 *
 * Every place builds its own rooms and fixtures; what it hands the flows is
 * this list, in its own frame (metres, y up, facing in radians with 0 = +z).
 * The flows (`packages/sim/src/shopflow`) read nothing else, so any place
 * that declares its spots gets the till, the restocking, the pick-up and
 * put-back and the lift rides, with no code of its own.
 */

/** A place a person stands, facing the way they work or look. */
export interface FlowSpot {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  /** Which floor of the place, 0 at the street; the lifts join them. */
  readonly level?: number;
}

/** A shelf, rail or chiller: what it holds, how many, and where a person stands at it. */
export interface ShelfSpot extends FlowSpot {
  readonly id: string;
  /** Catalogue item ids on it, as the place's brand sells them. */
  readonly holds: readonly string[];
  /** How many it shows full. */
  readonly capacity: number;
  /**
   * Where its goods sit, when the place wants each item drawn (so a pick-up
   * leaves a gap and a restock fills it): the middle of the row, metres, the
   * row running across the way the spot faces. Left out, the fixture's own
   * goods stand in and only the people show the flow.
   */
  readonly row?: { readonly x: number; readonly y: number; readonly z: number };
}

/** A till: where the customer stands to pay, and the cashier behind it. */
export interface TillSpot extends FlowSpot {
  readonly id: string;
  readonly cashier: FlowSpot;
  /** The line back from the till, nearest first: where the next ones wait. */
  readonly queue: readonly FlowSpot[];
}

/** A lift: its stops bottom first, and where a rider waits for it on each. */
export interface LiftSpot {
  readonly id: string;
  /** Each stop's landing: where a rider stands, facing the doors. */
  readonly landings: readonly FlowSpot[];
  /** Floor heights of the stops above the lowest, metres, bottom first. */
  readonly heights: readonly number[];
  /** Where a rider stands inside, from the landing: metres in through the doors. */
  readonly insideM: number;
}

/** What stands on the floor and is walked round: a counter, a shelf run, a table. */
export interface FloorBlock {
  readonly x: number;
  readonly z: number;
  /** Half its size along x and along z, metres. */
  readonly halfX: number;
  readonly halfZ: number;
}

export interface PlaceFlowSpots {
  readonly placeId: string;
  /** The brand whose stock and prices the place sells. */
  readonly brandId: string;
  /** Where people come in and go out. */
  readonly door: FlowSpot;
  /** Where the staff fetch stock from: the stockroom door. */
  readonly stockroom: FlowSpot;
  readonly tills: readonly TillSpot[];
  readonly shelves: readonly ShelfSpot[];
  readonly lifts?: readonly LiftSpot[];
  /**
   * Footprints of what stands on its floor, on the floor the spots are on.
   * Walks go round them; left out, every walk is a straight line.
   */
  readonly blocked?: readonly FloorBlock[];
}
