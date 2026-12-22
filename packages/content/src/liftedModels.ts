/**
 * Garments lifted off the cast's own approved models (`tools/garments`), by
 * item id: real fitted cloth, copied from one raccoon and worn by any other.
 *
 * Each row is in the shape of a `WORN_MODELS` row (`wornModels.ts`) and is
 * drawn on a raccoon the moment the item is in his outfit. It is kept apart
 * from that registry on purpose: a row there puts the item on sale
 * (`hasArt`), and nothing lifted goes on sale until the coordinator has seen
 * it on the cast. Releasing one is moving its row across, or spreading this
 * record into that one.
 */

/** One lifted garment: the file the game draws it from, and who it came off. */
export interface LiftedModel {
  /** Path of the model under the client's public assets. */
  readonly model: string;
  /** The cast member whose approved model the cloth was copied from. */
  readonly liftedFrom: string;
}

export const LIFTED_MODELS: Readonly<Record<string, LiftedModel>> = {
  /* The Banker's three-piece: jacket, waistcoat, shirt, tie and trousers. */
  'full-suit': { model: '/assets/garments/full-suit.glb', liftedFrom: 'banker' },
};
