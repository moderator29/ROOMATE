/**
 * The seeded random number generator the whole simulation shares.
 *
 * `Math.random` is banned in `packages/sim` because the client predicts and
 * the server decides: the two have to roll the same numbers from the same
 * seed or they disagree about what happened. So the generator is a value, not
 * a global — every call takes a state and hands back the next one.
 *
 * The algorithm is mulberry32: 32-bit, one multiply-xorshift round, a period
 * of 2^32 and a good spread for the handful of rolls a house-day needs.
 */

export interface RngState {
  /** 32-bit unsigned counter. Treat as opaque; it is part of the save. */
  readonly seed: number;
}

/** Builds a generator from any integer, including a negative or a huge one. */
export function createRng(seed: number): RngState {
  return { seed: Math.trunc(seed) >>> 0 };
}

/** Turns a room code or a house id into a seed, so a flat replays the same. */
export function seedFromString(text: string): number {
  // FNV-1a, 32-bit. Cheap, stable across engines, and good enough to spread
  // room codes that differ by one character.
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

export interface RngRoll {
  readonly state: RngState;
  /** 0 inclusive to 1 exclusive. */
  readonly value: number;
}

/** One roll. Always use the returned state for the next one. */
export function nextRandom(state: RngState): RngRoll {
  let t = (state.seed + 0x6d2b79f5) >>> 0;
  let x = Math.imul(t ^ (t >>> 15), 1 | t);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  const value = ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  t = t >>> 0;
  return { state: { seed: t }, value };
}

/** An integer in [0, bound). Returns 0 when the bound is not positive. */
export function nextInt(state: RngState, bound: number): { state: RngState; value: number } {
  if (bound <= 0) return { state, value: 0 };
  const roll = nextRandom(state);
  return { state: roll.state, value: Math.floor(roll.value * bound) };
}

/** Picks one item, or undefined when there is nothing to pick from. */
export function pick<T>(
  state: RngState,
  items: readonly T[],
): { state: RngState; value: T | undefined } {
  const roll = nextInt(state, items.length);
  return { state: roll.state, value: items[roll.value] };
}

/**
 * Picks by weight. Items with a weight of zero or less never come up, and an
 * empty or all-zero list gives back undefined rather than guessing.
 */
export function pickWeighted<T>(
  state: RngState,
  items: readonly T[],
  weightOf: (item: T) => number,
): { state: RngState; value: T | undefined } {
  let total = 0;
  for (const item of items) total += Math.max(0, weightOf(item));
  if (total <= 0) return { state, value: undefined };

  const roll = nextRandom(state);
  let cursor = roll.value * total;
  for (const item of items) {
    cursor -= Math.max(0, weightOf(item));
    if (cursor < 0) return { state: roll.state, value: item };
  }
  return { state: roll.state, value: items[items.length - 1] };
}

/** True with the given probability, 0 to 1. */
export function chance(state: RngState, probability: number): { state: RngState; value: boolean } {
  const roll = nextRandom(state);
  return { state: roll.state, value: roll.value < probability };
}
