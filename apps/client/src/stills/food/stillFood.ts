import type { ObjectKind } from '@roomate/content';

/** One food or thing placed in a still: on the floor, or held by a raccoon. */
export interface StillFood {
  /** A key of `FOOD_PROPS`, the website's own cereal `bowl`, or what became of it: `cereal-spill`, `bowl-dropped`, `paw-prints`. */
  readonly id: string;
  /** Any of the game's own things in place of a food: a suitcase, a crate stack. */
  readonly prop?: {
    readonly kind: ObjectKind;
    readonly width: number;
    readonly depth: number;
    readonly height: number;
  };
  /** A spill or a line of prints: how far it runs from its spot, metres across and along. */
  readonly to?: readonly [number, number];
  /** The version for hands across the room. */
  readonly far?: boolean;
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly turn?: number;
  readonly size?: number;
  /** The raccoon who holds it in both paws, in place of a spot on the floor. */
  readonly held?: string;
  /** Held in one paw rather than between the two. */
  readonly paw?: 'right' | 'left';
}
