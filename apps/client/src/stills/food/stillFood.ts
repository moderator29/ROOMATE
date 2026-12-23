import type { BuiltKind, GoodsId } from '@roomate/content';

/** One food or thing placed in a still: on the floor, or held by a raccoon. */
export interface StillFood {
  /** A key of `FOOD_PROPS`, or the website's own cereal `bowl`. */
  readonly id: string;
  /** Any of the game's own things in place of a food: a suitcase, a crate stack. */
  readonly prop?: {
    readonly kind: BuiltKind;
    readonly width: number;
    readonly depth: number;
    readonly height: number;
  };
  /** A thing from the shops in place of a food, at its own size: a duffel bag, a watering can. */
  readonly good?: GoodsId;
  /** The version for hands across the room. */
  readonly far?: boolean;
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly turn?: number;
  /** On its back, face up, its back at `y`: a phone on a table. */
  readonly lie?: boolean;
  readonly size?: number;
  /** The raccoon who holds it in both paws, in place of a spot on the floor. */
  readonly held?: string;
  /** Held in one paw rather than between the two. */
  readonly paw?: 'right' | 'left';
}
