/**
 * What each cast model wears as part of its one mesh. One row a raccoon;
 * `mark.ts` turns the rows into the triangle lists in
 * `packages/content/src/meshParts.ts`.
 */

import type { LiftPart } from './lib/segment.ts';

/** Where every raccoon's eyes are, in the cast's two-unit bind space. */
const EYES = [0.4, 0.7] as const;

/**
 * What a cast model wears as part of its one mesh, that the game may need to
 * stop drawing: shoes in bed, glasses asleep. One row a raccoon; `mark.ts`
 * turns the rows into the triangle lists in `packages/content/src/meshParts.ts`.
 * A raccoon with no row for a part does not wear it.
 */
export interface MarkSpec {
  /**
   * `'auto'`: everything his foot joints move is shoe, and so is whatever on
   * his shins, below the ankle band, is nearer a shoe colour than a shin colour.
   */
  readonly shoes?: readonly LiftPart[] | 'auto';
  /**
   * Glasses are pieces of their own standing on the face (`loosePieces`):
   * the heights, in the mesh's own space, that hold the whole of them and
   * nothing else loose on the head (a tuft of hair is higher, a nose lower).
   */
  readonly eyewear?: readonly [number, number];
}

export const MARK_SPECS: Readonly<Record<string, MarkSpec>> = {
  student: { shoes: 'auto', eyewear: EYES },
  billpayer: { shoes: 'auto', eyewear: EYES },
  freeloader: { shoes: 'auto', eyewear: EYES },
  bosslady: { shoes: 'auto', eyewear: EYES },
  cryptodegen: { shoes: 'auto' },
  nightowl: { shoes: 'auto' },
  gymbro: { shoes: 'auto', eyewear: EYES },
  landlord: { shoes: 'auto', eyewear: EYES },
  /* The Boss is barefoot. */
  boss: { eyewear: EYES },
};
