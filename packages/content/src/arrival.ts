/**
 * How a model that turns up after its scene comes in.
 *
 * A file that arrives late used to pop into a room the player was already
 * looking at. It fades in over a quarter of a second instead: long enough
 * not to read as a cut, short enough not to read as a ghost.
 */
export const MODEL_ARRIVAL = {
  fadeMs: 250,
  /** The most of the fade one frame may use up: his first is a long one, and used to be all of it. */
  fadeStepMs: 50,
} as const;
