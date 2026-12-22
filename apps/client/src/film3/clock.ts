/**
 * The film's clock: one frame number, which everything on screen is worked
 * out from. A set reads it in `useFrame` (`filmSeconds()`); the interface
 * over the picture subscribes to it (`useFilmFrame`).
 *
 * Stepped (`?step`), only the render tool moves it, one frame at a time
 * (`tools/film3/render.ts`). Otherwise the page plays it in real time, for
 * looking at in a browser.
 */

import { useSyncExternalStore } from 'react';
import { TAKE_OFF_FPS } from '@roomate/content';

let frame = 0;
const listeners = new Set<() => void>();

export function filmFrame(): number {
  return frame;
}

/** Seconds into the film. */
export function filmSeconds(): number {
  return frame / TAKE_OFF_FPS;
}

export function setFilmFrame(next: number): void {
  if (next === frame) return;
  frame = next;
  for (const listener of listeners) listener();
}

/** Runs something with the film stood at another second, and puts the film back. */
export function atFilmSeconds<T>(seconds: number, run: () => T): T {
  const now = frame;
  frame = seconds * TAKE_OFF_FPS;
  try {
    return run();
  } finally {
    frame = now;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The frame, for the interface: re-renders on every step. */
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
