import type { GameState } from './store.ts';

/**
 * What the game works out afresh on every push, whether or not it moved.
 *
 * Only these. An event (`actionEvent`, `emote`, a bubble) is news each time
 * it is a new object, even one that reads the same as the last.
 */
const WORKED_OUT = [
  'climate',
  'nearby',
  'within',
  'greetable',
  'action',
  'approach',
  'roommates',
  'gesture',
] as const satisfies readonly (keyof GameState)[];

/** `next`, or `before` itself wherever the two say the same thing. */
export function keepSame<T>(before: T, next: T): T {
  if (Object.is(before, next)) return before;
  if (typeof before !== 'object' || typeof next !== 'object' || before === null || next === null)
    return next;
  if (Array.isArray(before) !== Array.isArray(next)) return next;
  const keys = Object.keys(next) as (keyof T)[];
  const kept = (Array.isArray(next) ? [] : {}) as T;
  let same = keys.length === Object.keys(before).length;
  for (const key of keys) {
    kept[key] = keepSame(before[key], next[key]);
    if (!(key in before) || !Object.is(kept[key], before[key])) same = false;
  }
  return same ? before : kept;
}

/**
 * A push with everything unchanged handed back as it was.
 *
 * The game publishes eight times a second and React compares by identity, so
 * a list of the same three things within reach drew the HUD again each time,
 * and the raccoon's idle scratch drew the whole flat.
 */
export function keepUnchanged(
  before: Readonly<GameState>,
  next: Partial<GameState>,
): Partial<GameState> {
  const kept: Partial<GameState> = { ...next };
  const settle = <K extends (typeof WORKED_OUT)[number]>(key: K): void => {
    const value = next[key];
    if (value !== undefined) kept[key] = keepSame<GameState[K]>(before[key], value);
  };
  WORKED_OUT.forEach(settle);
  return kept;
}
