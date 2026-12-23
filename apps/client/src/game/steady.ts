/**
 * The game's drifting numbers, heard only when somebody could see them move.
 *
 * The game publishes eight times a second, and each time the clock, the needs
 * and the flat's dirt have moved a hundredth. The HUD shows whole minutes and
 * whole points, so everything that listened to them drew itself again eight
 * times a second to look the same: a missed frame each time on a slow phone.
 *
 * What is handed out is a real value of the moment it last changed, so it is
 * never more than one minute or one point behind.
 */

import { useState } from 'react';
import { type SimClock, wholeMinute } from '@roomate/sim';
import { useGameStore, type GameState } from './store.ts';

function looksSame(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a === 'number' && typeof b === 'number')
    return Math.floor(a) === Math.floor(b) && Math.round(a) === Math.round(b);
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  const before = Object.entries(a);
  const next = new Map(Object.entries(b));
  return (
    before.length === next.size &&
    before.every(([key, value]) => next.has(key) && looksSame(value, next.get(key)))
  );
}

/** Hands back the last one it was given for as long as the next would look the same. */
export function steadily<T extends object>(): (next: T) => T {
  let held: T | null = null;
  return (next) => {
    if (held === null || !looksSame(held, next)) held = next;
    return held;
  };
}

function useSteadily<T extends object>(read: (state: GameState) => T): T {
  const [keep] = useState(() => steadily<T>());
  return useGameStore((state) => keep(read(state)));
}

/** The time to the minute. */
export const useMinute = (): SimClock => useSteadily((s) => wholeMinute(s.clock));
export const useSteadyNeeds = (): GameState['needs'] => useSteadily((s) => s.needs);
export const useSteadyMeters = (): GameState['meters'] => useSteadily((s) => s.meters);
export const useSteadyHousehold = (): GameState['household'] => useSteadily((s) => s.household);
