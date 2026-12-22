/** One food placed in a still: on the floor, or held by a raccoon. */
export interface StillFood {
  /** A key of `FOOD_PROPS`, or the website's own cereal `bowl`. */
  readonly id: string;
  /** The version for hands across the room. */
  readonly far?: boolean;
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly turn?: number;
  readonly size?: number;
  /** The raccoon who holds it in both paws, in place of a spot on the floor. */
  readonly held?: string;
}
