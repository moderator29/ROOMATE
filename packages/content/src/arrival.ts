/**
 * How a model that turns up after its scene comes in.
 *
 * A file that arrives late used to pop into a room the player was already
 * looking at. It fades in instead, as a speckle that fills up: long enough
 * not to read as a cut, short enough that the speckle is not read as noise.
 */
export const MODEL_ARRIVAL = {
  fadeMs: 160,
  /** The most of the fade one frame may use up: his first is a long one, and used to be all of it. */
  fadeStepMs: 50,
} as const;

/**
 * What the door of a place does not wait for (`perf/AfterDoor.tsx`): most of
 * its people, and what stands far off. It comes in once he is there, one
 * after another, the nearest first.
 */
export const AFTER_DOOR = {
  /** Seconds after the door has opened that the first of it is asked for. */
  firstSeconds: 0.15,
  /** And how long after that each of the others is: a raccoon at a time is a crowd in a few seconds. */
  everySeconds: 0.12,
  /** People who are there when it opens: this many at most, and only this near to where he comes in. */
  peopleBeside: 2,
  besideMetres: 7,
  /** Where everybody comes after the door: this many of the nearest are not kept waiting for the rest. */
  nearestFirst: 4,
} as const;
