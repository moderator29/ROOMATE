/**
 * The nearest few lit lights to a point, nearest first, into an array kept
 * by the caller. Run every frame over every lamp, sign and signal in a
 * district, so it allocates nothing: a sorted copy of the list each frame
 * was litter for the collector in the middle of a walk.
 */

/** This dim or dimmer and a light is off. */
const UNLIT = 0.001;

interface Placed {
  readonly x: number;
  readonly z: number;
  readonly intensity: number;
}

/** Fills `out` with the indices of up to `max` lit lights and returns how many. */
export function nearestLights(
  lights: readonly Placed[],
  x: number,
  z: number,
  max: number,
  out: number[],
): number {
  const gap = (index: number | undefined): number => {
    const light = index === undefined ? undefined : lights[index];
    return light === undefined ? Infinity : (light.x - x) ** 2 + (light.z - z) ** 2;
  };
  let count = 0;
  for (let i = 0; i < lights.length; i += 1) {
    if ((lights[i]?.intensity ?? 0) <= UNLIT) continue;
    const d = gap(i);
    if (count === max && d >= gap(out[count - 1])) continue;
    let slot = count === max ? count - 1 : count;
    while (slot > 0 && d < gap(out[slot - 1])) {
      out[slot] = out[slot - 1] ?? 0;
      slot -= 1;
    }
    out[slot] = i;
    if (count < max) count += 1;
  }
  return count;
}
