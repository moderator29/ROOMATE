/**
 * Film 1's clock: one frame number, which everything on screen is worked
 * out from. A set reads it in `useFrame` (`filmSeconds()`); the overlays
 * subscribe to it (`useFilmFrame`). Stepped (`?step`), only the render tool
 * moves it (`tools/film1/render.ts`); otherwise the page plays in real time.
 */

import { useSyncExternalStore } from 'react';
import { MEET_FPS } from '@roomate/content';

let frame = 0;
const listeners = new Set<() => void>();

export function filmFrame(): number {
  return frame;
}

/** Seconds into the film. */
export function filmSeconds(): number {
  return frame / MEET_FPS;
}

export function setFilmFrame(next: number): void {
  if (next === frame) return;
  frame = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useFilmFrame(): number {
  return useSyncExternalStore(subscribe, filmFrame, filmFrame);
}

/** A number eased from 0 to 1 between two moments, smooth at both ends. */
export function smooth(t: number, from: number, to: number): number {
  const u = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return u * u * (3 - 2 * u);
}

/** 0 to 1 and back: in over `fade`, held, out over `fade`. */
export function window01(t: number, from: number, to: number, fade: number): number {
  return Math.min(smooth(t, from, from + fade), 1 - smooth(t, to - fade, to));
}
