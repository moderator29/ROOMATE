/**
 * How much of the tail's swing each bit of fur takes.
 *
 * What is tail and what is body changes over a few hundredths of his height,
 * and a triangle there is as wide as that: one of them took the whole bend
 * and folded over, a torn wedge at the root of a swinging tail. Here the
 * swing grows no faster along the fur than it can bend, whatever size the
 * triangles are. Points that share a place share the answer, so a seam in
 * the texture never opens.
 */

import type { BufferGeometry } from 'three';

/** Passes over the triangles at most; it settles in far fewer. */
const PASSES = 24;

/**
 * `held` is how much of each vertex is tail, 0 to 1. Answers the same with no
 * two neighbours further apart than their distance over `full`, the length
 * of fur it takes to go from none to all.
 */
export function easeAlongFur(
  geometry: BufferGeometry,
  held: ArrayLike<number>,
  full: number,
): Float32Array {
  const position = geometry.getAttribute('position');
  const index = geometry.index;
  const count = index === null ? position.count : index.count;
  const at = (k: number): number => (index === null ? k : index.getX(k));
  /* One slot for each place, however many vertices are on it. */
  const slots = new Map<string, number>();
  const slotOf = new Int32Array(position.count);
  const eased: number[] = [];
  const grain = 1e5 / full;
  for (let i = 0; i < position.count; i += 1) {
    const key = `${String(Math.round(position.getX(i) * grain))},${String(Math.round(position.getY(i) * grain))},${String(Math.round(position.getZ(i) * grain))}`;
    const slot = slots.get(key) ?? eased.length;
    slots.set(key, slot);
    slotOf[i] = slot;
    eased[slot] = Math.max(eased[slot] ?? 0, held[i] ?? 0);
  }
  /* Only sides with some tail at one end can need easing. */
  const sides: [number, number, number][] = [];
  for (let k = 0; k + 2 < count; k += 3) {
    for (const [a, b] of [
      [at(k), at(k + 1)],
      [at(k + 1), at(k + 2)],
      [at(k + 2), at(k)],
    ] as const) {
      if ((held[a] ?? 0) + (held[b] ?? 0) <= 0) continue;
      const apart = Math.hypot(
        position.getX(a) - position.getX(b),
        position.getY(a) - position.getY(b),
        position.getZ(a) - position.getZ(b),
      );
      sides.push([slotOf[a] ?? 0, slotOf[b] ?? 0, apart / full]);
    }
  }
  for (let pass = 0; pass < PASSES; pass += 1) {
    let moved = false;
    for (const [a, b, most] of sides) {
      const [one, two] = [eased[a] ?? 0, eased[b] ?? 0];
      if (one > two + most + 1e-4) {
        eased[a] = two + most;
        moved = true;
      } else if (two > one + most + 1e-4) {
        eased[b] = one + most;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return Float32Array.from(slotOf, (slot) => eased[slot] ?? 0);
}
