/**
 * Fitted models for things that are worn, by item id.
 *
 * A row here is a real model file that has been seen on every raccoon and
 * sits right: on the skull, clear of the ears, moving with the body. It is
 * empty on purpose (22 December). Every worn thing in the game was a few
 * boxes and spheres built in code, and none passed that look; they stay in
 * the data, stay owned and stay worn where a player already has them, and
 * are not sold. `docs/team/garment-inventory.md` lists each one and the
 * files that would fill this registry.
 */

/** One row of a model registry: the file the game draws the thing from. */
export interface ModelEntry {
  /** Path of the model under the client's public assets. */
  readonly model: string;
}

export type ModelRegistry = Readonly<Record<string, ModelEntry>>;

export const WORN_MODELS: ModelRegistry = {};
