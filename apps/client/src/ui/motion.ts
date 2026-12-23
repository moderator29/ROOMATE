/**
 * The motion language, read from CSS.
 *
 * `styles/identity.css` names every duration, on the kit's values. Code that has
 * to wait for an animation (to unmount a leaving panel, to swap a screen
 * under a veil) asks for the token here instead of copying the number, so a
 * timing change is one edit and a reduced-motion player gets 0 everywhere.
 */

export type MotionToken =
  | '--motion-press'
  | '--motion-state'
  | '--motion-enter'
  | '--motion-exit'
  | '--motion-flow'
  | '--motion-reveal'
  | '--motion-smooth'
  | '--motion-chaos';

/** Parses a CSS time (`260ms`, `0.26s`) into milliseconds; NaN if it is not one. */
export function parseCssTime(value: string): number {
  const text = value.trim();
  if (text.endsWith('ms')) return Number.parseFloat(text);
  if (text.endsWith('s')) return Number.parseFloat(text) * 1000;
  return Number.NaN;
}

/** The token's current value in milliseconds, or 0 where there is no document. */
export function motionMs(token: MotionToken): number {
  if (typeof document === 'undefined') return 0;
  const ms = parseCssTime(getComputedStyle(document.documentElement).getPropertyValue(token));
  return Number.isFinite(ms) && ms > 0 ? ms : 0;
}
